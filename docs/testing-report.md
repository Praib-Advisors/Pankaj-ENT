# Testing report

## MongoDB migration (branch `mongodb-migration`)
Measured on a Windows 11 development PC unless stated. Deployed on 26 Nov 2026 to the `pankaj-ent` preview Worker (Cloudflare account on the Free plan, database `pankaj_ent_staging`). On the live site MongoDB reads, writes and a transaction worked (a test enquiry was stored, then removed) and the AI assistant answered 3 of 3 questions, but requests intermittently failed with `exceededCpu` (503/500): logged CPU time p90 435 ms against the Free plan's 10 ms limit. One smoke run passed 47 of 56 checks, the 9 failures coming during that condition. Pages that loaded took about 0.7 to 4 seconds.

| Check | Result | Notes |
|---|---|---|
| `tsc --noEmit` / `eslint .` | Pass | 1 existing lint warning |
| Vitest unit + integration | 100 / 100 pass | throw-away replica set, MongoDB 7.0.24 |
| `scripts/cf-build.mjs` | Pass | first attempt was rejected by its secret check until `.env` copies were removed from the output |
| `wrangler deploy --dry-run` | 2051 KiB gzip | |
| Smoke test, Workers runtime + MongoDB Atlas | 56 / 56 pass | |
| Playwright E2E, Workers runtime + MongoDB Atlas | 52 / 52 pass | dedicated database `pankaj_ent_e2e` |

Seen once in the Workers-runtime log during E2E: `Uncaught TypeError: Unable to enqueue` while writing a response after an admin action; the requests and tests succeeded and the cause has not been established. It was not present in the earlier D1 runs.

Not tested: the live site on a Workers Paid plan, admin sign-in on the live site, a real Cloudinary upload, GitHub Actions runs, backup and restore.

To repeat the E2E run: seed a database whose name contains `e2e` (`MONGODB_DB=pankaj_ent_e2e npm run db:seed:dev`), start the Worker with `MONGODB_DB` pointing at it, then `E2E_BASE_URL=… E2E_MONGODB_DB=pankaj_ent_e2e npm run test:e2e`.

---

# Earlier results (D1 version, before the migration)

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
