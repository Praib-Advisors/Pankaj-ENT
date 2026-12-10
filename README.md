# Pankaj ENT Hospital — website & appointment platform

Custom Next.js 16 / React 19 / TypeScript application for **Pankaj ENT Hospital, Alambagh, Lucknow**, designed for Cloudflare Workers + D1 + R2. Visual language follows the IMCH Patna reference (colours, type, header, hero, sections); **all content, branding and photographs are Pankaj ENT's own** and every fact is traced to the hospital's website or the two supplied PDFs.

> **Status: complete build, not yet production-ready.** The public site, booking engine, admin/CMS, RBAC, audit log, PWA, symptom finder, anatomy explorer, hearing questionnaire, offline assistant, insurance directory, Hindi UI, patient portal, WhatsApp/Razorpay/AI integration code are implemented and tested locally. Several items are **disabled until the hospital supplies approvals/credentials** (see `docs/client-requirements-pending.md` and `docs/testing-report.md`). Nothing was deployed and the live WordPress site was not touched.

## Quick start (Windows, PowerShell)
```powershell
npm install
npm run assets            # one-time: optimise client media into public/media (source folder is read-only)
npm run db:migrate:local  # local D1 (SQLite via miniflare)
npm run db:seed:dev       # DEV ONLY sample OPD schedule + ₹800 fee (never on staging/production)
$env:ADMIN_PASSWORD="Use-A-Long-Passw0rd!"; npm run admin:create -- --email you@example.com --name "You" --role super_admin
npm run dev               # http://localhost:3000   admin: http://localhost:3000/admin/
```
`npm run assets` reads the client asset folder from `PANKAJ_ASSETS_DIR` (or the first script argument). The optimised output in `public/media` is already committed, so this step is only needed when the client assets change.

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js (dev uses local D1/R2 bindings) |
| `npm run typecheck` · `npm run lint` | strict TypeScript · ESLint (React compiler rules) |
| `npm test` | Vitest unit + integration (D1 semantics via `node:sqlite`) |
| `npm run test:e2e` | Playwright against the local dev server, or a local Worker via `E2E_BASE_URL` (creates **local-only** test accounts) |
| `npm run smoke -- <url>` | read-only smoke test of a running site (`--production` for production) |
| `npm run seed:sql` | regenerate `migrations/0002_seed_content.sql` and `seed/dev-seed.sql` from `src/content` |
| `npm run db:migrate:local` · `db:seed:dev` · `db:reset:local` | local database |
| `npm run admin:create` | create/reset a staff account (local or `--remote --env …`) |
| `npm run preview` · `deploy:staging` · `deploy:production` | OpenNext/Cloudflare; deploy scripts first check `wrangler.jsonc` (prefer Linux/CI) |

## Deploying to Cloudflare
Fill in **[docs/deployment-data-sheet.md](docs/deployment-data-sheet.md)** from top to bottom (Hinglish): accounts, `wrangler.jsonc` values, secrets, first admin account, the data to enter in the admin panel and provider settings. Technical steps: `docs/deployment-guide.md`.

## Documentation (`docs/`)
Research: `current-website-audit`, `existing-feature-inventory`, `existing-url-inventory.csv`, `seo-migration-plan`, `reference-ui-audit`, `design-tokens`, `reference-component-mapping`, `pdf-analysis`, `hospital-knowledge-base`, `content-verification`, `requirements-traceability`.
Build: `architecture`, `database-schema`, `api-documentation`, `sitemap`, `admin-guide`, `security-and-privacy`, `deployment-guide`, `deployment-data-sheet`.
Quality: `testing-report`, `client-requirements-pending`. Dec 2026 update (Dental Care, Google reviews, approved copy): `website-update-dec-2026`. Not yet written: visual QA report, production-readiness review.
Raw research captures (screenshots, extracted text/CSS) are in `research/` (screenshots git-ignored).

## Ground rules baked into the code
* No fabricated doctors, fees, timings, ratings, counters, testimonials, accreditation or insurers — unverified facts render as "to be confirmed".
* No fake integration success: unconfigured SMS/OTP/WhatsApp/payment features return "unavailable"; notification logs record the true outcome.
* Booking is a **request** confirmed by reception; capacity is enforced atomically; patients never see other patients' data.
* Staging/dev are `noindex`; secrets live only in Workers secrets/`.dev.vars`.
