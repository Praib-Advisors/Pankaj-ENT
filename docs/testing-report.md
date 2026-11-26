# Testing report

## Final version: Cloudflare D1 (decided 26 Nov 2026)
Current `main` code, deployed to the `pankaj-ent` preview Worker (D1 database `pankaj-ent-staging`, Free plan).

| Check | Result |
|---|---|
| `tsc --noEmit` / `eslint .` | Pass (1 existing lint warning) |
| Vitest | 92 / 92 pass |
| `scripts/cf-build.mjs` secret check | Pass |
| Smoke / Playwright E2E, local Workers runtime | 56 / 56 and 52 / 52 pass |
| Live, first round right after deploy | 20 / 20 paced pages; AI 2 / 3; fast smoke 42 / 56 (`exceededCpu`) |
| Live, second round a few minutes later | 20 / 20 paced pages; AI 3 / 3; fast smoke 56 / 56 |

The Free plan CPU limit still causes intermittent 503/500 errors under rapid requests. Not tested on the live site: admin sign-in, booking submission, image upload (no R2 bound).

Results measured on 26 Nov 2026 on a Windows 11 development PC. **Nothing was tested on a deployed Cloudflare environment.** "Workers runtime" below means the built Worker running locally in `workerd` (`wrangler dev`) with local D1/R2.

## Results

| Check | Result | Notes |
|---|---|---|
| `tsc --noEmit` | Pass | |
| `eslint .` | Pass: 0 errors, 1 warning | anonymous default export in `postcss.config.mjs` |
| Vitest unit + integration | 92 / 92 pass | |
| `next build` | Pass | |
| `opennextjs-cloudflare build` | Pass | native Windows; the tool warns that Windows is not fully supported |
| `wrangler deploy --dry-run` | Pass | 7304 KiB upload, 1480 KiB gzip; nothing uploaded |
| Fresh-database migrations (local D1) | Pass | no users, appointments or OPD schedules after migrations |
| Smoke test, Workers runtime | 56 / 56 pass | `scripts/smoke-test.mjs` |
| Playwright E2E, Workers runtime | 52 / 52 pass | fresh isolated database with the development seed, `APP_ENV=staging` |
| Turnstile, Workers runtime (Cloudflare always-pass test keys) | 5 / 5 pass | missing token rejected; enquiry and booking succeed through the widget; no CSP violation |

## Not tested

- Real Cloudflare deployment: remote D1/R2, custom domain, CPU limits under the chosen plan.
- GitHub Actions: no `ci.yml` run result has been checked; `deploy.yml` has not been run. Check the repository's Actions tab.
- Live provider calls: Resend, MSG91, Meta WhatsApp, Razorpay, AI provider. A real Turnstile widget with production keys.
- A successful image upload to R2 end to end (E2E covers only the rejection of invalid files).
- Lighthouse performance, accessibility and SEO scores.
- Final visual comparison with the design reference.
- Backup and restore.

## Defects found by this round and fixed

| Defect | Effect | Fix |
|---|---|---|
| Booking and enquiry forms had no Turnstile widget although the server enforced it when the secret was set | Setting the documented secret would have rejected every booking and enquiry | Widget added; enforced only when both keys are set |
| Patient OTP request looked up the number before checking the SMS provider | Unregistered numbers got a false "code sent" reply; the differing replies revealed which numbers had records | Provider checked first; regression test added |
| `/en/...` redirect lost the trailing slash on the Worker | Two redirects instead of one | Explicit trailing slash in `next.config.ts` |
| Admin forms were cleared after a validation error | Staff lost typed input | Input is kept |

Test-setup fixes (no change to application behaviour): the sign-in helper now recognises the forced password-change page; admin tests reset the **local** rate-limit counters (the application's limits are unchanged); E2E can use a throw-away database (`E2E_PERSIST_TO`).

## Dependencies

`npm audit --omit=dev` reports 3 moderate advisories (transitive `glob` / `minimatch` through `@opennextjs/cloudflare` 1.20.18). npm now offers `@opennextjs/cloudflare` 1.20.19 as the fix. It has **not** been applied: upgrade it separately, then repeat the build, smoke and E2E checks.

## Repeat the Workers-runtime run

```bash
npx opennextjs-cloudflare build
DB_DIR=/tmp/pent-e2e-db
npx wrangler d1 migrations apply DB --local --persist-to "$DB_DIR"
npx wrangler d1 execute DB --local --persist-to "$DB_DIR" --file=seed/dev-seed.sql
npx wrangler dev --port 3000 --persist-to "$DB_DIR" --var APP_ENV:staging --var SITE_URL:http://localhost:3000 --var SESSION_SECRET:local-test-only-secret-change-me-0123456789
# in a second terminal
npm run smoke -- http://localhost:3000
E2E_BASE_URL=http://localhost:3000 E2E_PERSIST_TO="$DB_DIR" npm run test:e2e
```

Do not edit source or config files while the run is in progress: `wrangler dev` reloads and in-flight requests fail. Before starting, check that no earlier `wrangler dev` is still listening on the port.
