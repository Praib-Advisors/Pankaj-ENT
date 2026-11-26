# Pankaj ENT Hospital — website & appointment platform

Custom Next.js 16 / React 19 / TypeScript application for **Pankaj ENT Hospital, Alambagh, Lucknow**, running on Cloudflare Workers with MongoDB Atlas (data) and Cloudinary (uploads). Visual language follows the IMCH Patna reference (colours, type, header, hero, sections); **all content, branding and photographs are Pankaj ENT's own** and every fact is traced to the hospital's website or the two supplied PDFs.

> **Status: complete build, not yet production-ready.** The public site, booking engine, admin/CMS, RBAC, audit log, PWA, symptom finder, anatomy explorer, hearing questionnaire, offline assistant, insurance directory, Hindi UI, patient portal, WhatsApp/Razorpay/AI integration code are implemented and tested locally. Several items are **disabled until the hospital supplies approvals/credentials** (see `docs/client-requirements-pending.md` and `docs/testing-report.md`). Nothing was deployed and the live WordPress site was not touched.

## Quick start (Windows, PowerShell)
1. Create `.env` in the project folder (git-ignored) with `MONGODB_URI`, `MONGODB_DB` (a development database such as `pankaj_ent_dev`) and `SESSION_SECRET`. Cloudinary values are needed only for uploads. See `.env.example` for all names.
```powershell
npm install
npm run db:seed:dev       # indexes + website content + DEV ONLY sample OPD schedule and fee
$env:ADMIN_PASSWORD="Use-A-Long-Passw0rd!"; npm run admin:create -- --email you@example.com --name "You" --role super_admin
npm run dev               # http://localhost:3000   admin: http://localhost:3000/admin/
```
MongoDB must be a replica set (Atlas clusters are), because bookings use transactions.
`npm run assets` re-creates `public/media` from the client asset folder (`PANKAJ_ASSETS_DIR`); the output is already committed.

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js (dev uses local D1/R2 bindings) |
| `npm run typecheck` · `npm run lint` | strict TypeScript · ESLint (React compiler rules) |
| `npm test` | Vitest unit + integration on a throw-away MongoDB replica set (`mongodb-memory-server`, or `MONGODB_TEST_URI`) |
| `npm run test:e2e` | Playwright against the local dev server, or a local Worker via `E2E_BASE_URL` (creates **local-only** test accounts) |
| `npm run smoke -- <url>` | read-only smoke test of a running site (`--production` for production) |
| `npm run db:seed` · `db:seed:dev` | create indexes and add missing content; the dev variant adds sample schedules |
| `npm run admin:create` | create/reset a staff account in the database named by `MONGODB_DB` |
| `npm run build:cf` | Cloudflare build that rejects any local secret in the bundle |
| `npm run preview` · `deploy:staging` · `deploy:production` | OpenNext/Cloudflare; deploy scripts first check `wrangler.jsonc` (prefer Linux/CI) |

## Deploying to Cloudflare
Fill in **[docs/deployment-data-sheet.md](docs/deployment-data-sheet.md)** from top to bottom (Hinglish): accounts, `wrangler.jsonc` values, secrets, first admin account, the data to enter in the admin panel and provider settings. Technical steps: `docs/deployment-guide.md`.

## Documentation (`docs/`)
Research: `current-website-audit`, `existing-feature-inventory`, `existing-url-inventory.csv`, `seo-migration-plan`, `reference-ui-audit`, `design-tokens`, `reference-component-mapping`, `pdf-analysis`, `hospital-knowledge-base`, `content-verification`, `requirements-traceability`.
Build: `architecture`, `database-schema`, `api-documentation`, `sitemap`, `admin-guide`, `security-and-privacy`, `deployment-guide`, `deployment-data-sheet`.
Quality: `testing-report`, `client-requirements-pending`. Not yet written: visual QA report, production-readiness review.
Raw research captures (screenshots, extracted text/CSS) are in `research/` (screenshots git-ignored).

## Ground rules baked into the code
* No fabricated doctors, fees, timings, ratings, counters, testimonials, accreditation or insurers — unverified facts render as "to be confirmed".
* No fake integration success: unconfigured SMS/OTP/WhatsApp/payment features return "unavailable"; notification logs record the true outcome.
* Booking is a **request** confirmed by reception; capacity is enforced atomically; patients never see other patients' data.
* Staging/dev are `noindex`; secrets live only in Workers secrets/`.dev.vars`.
