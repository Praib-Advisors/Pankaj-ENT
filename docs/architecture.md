# Architecture

> **Updated:** data moved from Cloudflare D1 to **MongoDB Atlas** (`src/lib/server/mongo.ts`, `db.ts`) and uploads from R2 to **Cloudinary** (`src/lib/server/cloudinary.ts`). Where this document mentions D1 or R2, read it as the earlier design. See `deployment-guide.md`.

## Decision record
**Existing workspace:** the client asset folder contained only client assets and two PDFs — **no application code, no repository**. The live site is WordPress/Elementor (not ours to modify). The brief asks for a custom platform, so a new application was built; nothing was deployed over the live site.

**Stack (versions verified against the npm registry on 25 Nov 2026; compatibility checked via peer dependencies):**
| Concern | Choice | Version | Why |
|---|---|---|---|
| Framework | Next.js App Router, React Server Components | 16.4.6 / React 19.3.1 | brief; `@opennextjs/cloudflare@1.20.18` peer range `>=15.5.29 <16 \|\| >=16.4.5` ✔ |
| Language | TypeScript strict (+`noUncheckedIndexedAccess`) | 5.9.3 | TypeScript 7.x is published but was not evaluated against this toolchain → pinned to 5.9.3 (the line verified here) |
| Styling | Tailwind CSS v4 (`@theme` tokens) | 4.3.5 | design tokens map 1:1 |
| Validation | Zod | 4.6.7 | shared client/server schemas |
| Carousel | Embla (+autoplay) | 8.6.0 | light, accessible, no jQuery |
| Icons | lucide-react (+ 3 inline brand SVGs; v1 dropped brand icons) | 1.80.0 | |
| Motion | CSS keyframes + IntersectionObserver reveal; `motion` installed for future use | — | avoids shipping animation JS on first paint |
| Database | Cloudflare **D1** (SQLite) | wrangler 4.168.0 | brief |
| Object storage | Cloudflare **R2** (`MEDIA`, `PRIVATE_FILES`) | — | uploads; private bucket reserved for reports workflow |
| Runtime | Cloudflare Workers via **OpenNext** adapter | 1.20.18 | brief |
| Tests | Vitest 5 (unit/integration on `node:sqlite` D1 adapter) + Playwright 1.65 (E2E) | | |
| Not used | NextAuth/Auth.js, ORMs, UI kits, Swiper, moment/dayjs, axios | | fewer dependencies; D1 + WebCrypto are sufficient |

## Runtime topology
```
Browser ── HTTPS ──▶ Cloudflare Worker (OpenNext) ──▶ D1 (DB)         — all state
   │                       │  ├─ Next.js RSC pages  (/, /hi, treatment pages …)
   │                       │  ├─ Route handlers     (/api/public/*, /api/portal/*, /api/webhooks/*, /api/assistant, /api/payments/*)
   │                       │  ├─ Server Actions     (/admin/*, /portal)
   │                       │  └─ R2 (MEDIA) via /media/uploads/*
   └── static assets (/media/w{480,828,1200,1920}/*.webp, videos, insurer SVGs) served by Workers Assets
Outbound (only when configured): Resend (email) · MSG91 (SMS/OTP) · Meta WhatsApp Cloud API · Razorpay · Cloudflare Turnstile · Anthropic (optional assistant LLM)
```

## URL & i18n strategy
Public pages live in `app/[lang]/…`. `next.config.ts` rewrites unprefixed paths to `/en/…` (so English URLs match the existing site), redirects direct `/en/…` to the unprefixed URL, and `/hi/…` serves Hindi. Static segments (`/admin`, `/portal`, `/api`, `/media`, `/offline`, `sitemap.xml`, `robots.txt`, `manifest.webmanifest`) are siblings of `[lang]`, each with its own root layout where HTML is rendered. All routes use a trailing slash (`trailingSlash: true`) — **webhook URLs must include the trailing slash** (providers that do not follow redirects would otherwise fail).

## Code map
```
src/app/[lang]/…          public site (RSC) · page.tsx = homepage (19 sections) · [...slug] = treatments, clinics, legal, redirects
src/app/admin/…           staff app (RSC + server actions) · r/[resource] = generic CMS
src/app/portal/…          patient portal (OTP)
src/app/api/…             route handlers (public, portal, payments, webhooks, assistant, internal)
src/components/site|features|admin|ui   UI building blocks
src/lib/server/           booking engine, auth, crypto, rate-limit, notify, payments, assistant, retention, content queries, admin resources
src/lib/                  validation (zod), rbac, i18n helpers, seo, time (IST), utils
src/content/              verified seed content (treatments, site facts, symptoms, anatomy, legal)
migrations/               0001_init.sql (schema) · 0002_seed_content.sql (generated, verified content only)
seed/dev-seed.sql         DEV-ONLY synthetic OPD schedules + fee
scripts/                  build-seed.ts · create-admin.ts · copy-assets.mjs · screenshots.mjs
tests/                    unit · integration · e2e
```

## Key design decisions
1. **Atomic booking without a counter.** Capacity is enforced by a *single conditional INSERT* that counts active appointments for the slot and compares with the slot capacity (SQLite serialises writes, D1 batch is transactional). No `booked_count` column exists that could drift; cancelling immediately frees capacity. Verified by a 6-way concurrent test.
2. **Idempotency.** `appointments.idempotency_key UNIQUE`; replays return the original reference (HTTP 200 vs 201).
3. **Duplicate protection.** Partial unique index on `(patient_phone, doctor_id, appointment_date)` for active statuses.
4. **Honest booking model.** Default mode is **session request** (morning/evening pool with capacity) because PDF-B explicitly avoids unconfirmed slot availability; timed slots (`slot_minutes`) are supported by the same engine. All times IST.
5. **Sessions:** opaque 256-bit random token in an `HttpOnly; Secure; SameSite=Strict` cookie (`__Host-` prefix in production); only the SHA-256 is stored; 12 h absolute / 2 h idle; revocable; password change revokes others.
6. **Authorization everywhere on the server:** every page/action calls `requireStaff(permission…)`; list queries are scoped (doctors → own appointments); object access re-checks ownership (404, not 403, for cross-doctor IDs).
7. **Generic CMS driven by config** (`admin-resources.ts`): SQL identifiers come only from config (whitelist), values are bound; publish requires `content.publish`; hooks enforce domain rules (clinical reviewer for articles, consent for testimonials).
8. **Truthful integrations:** `notify()` returns/logs `sent | failed | not_configured | disabled`; OTP/payments/WhatsApp refuse to run (HTTP 503) when unconfigured; feature flags cannot be enabled without credentials.
9. **No raw PII in logs:** IPs are HMAC-hashed; recipients masked; audit metadata is sanitised for credential-like keys.
10. **Static first:** images pre-generated in four WebP widths (custom `next/image` loader), videos click-to-load, no third-party scripts on first paint.

## Environments
`development` (local D1/R2 via miniflare), `staging`, `production` — separate D1 databases and R2 buckets declared in `wrangler.jsonc` (`env.staging`, `env.production`). `APP_ENV` controls indexing, `SESSION_SECRET` enforcement and OTP dev-echo. IDs in `wrangler.jsonc` are **placeholders** — no cloud resources were created.
