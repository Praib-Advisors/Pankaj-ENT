# Redesign audit — branch `redesign/apollo-inspired`

Backup: git tag `backup/pre-redesign-2026-12-18` (main at 88e0f4c). Live site and main untouched.

## 1. Reference analysis status — BLOCKED

Apollo Hospitals Lucknow (`/lucknow`, `/lucknow/centres-of-excellence/ent`) returned **HTTP 403 Forbidden** to Playwright
(headless Chromium, 1440×900) on 2026-12-18. A retry with a changed user agent was not attempted further. **No Apollo
observations are recorded here, and none are invented.** The viewport/interaction audit in the brief (header, mega menu,
assistant, doctor/disease/procedure pages, etc.) is pending until access is available (for example screenshots or a
saved copy supplied by the client, or a manually opened browser session).

The earlier IMCH Patna audit (`docs/reference-ui-audit.md`) describes the *current* design and is not an Apollo source.

## 2. Existing project (verified from the repo)

| Area | Current implementation |
|---|---|
| Stack | Next.js 16.4.6, React 19.3.1, Tailwind 4.3.5, OpenNext on Cloudflare Workers, D1 (DB), R2 (MEDIA, PRIVATE_FILES), Durable Object `RENDERER` |
| Languages | `[lang]` segment (English / Hindi) |
| Public routes | home, about-us, doctors (+`[slug]`), specialities (+`[slug]`), health-education (+`[slug]`), ent-anatomy, symptom-guide, hearing-check, facilities-diagnostics, ent-diagnostic-services, dental-care, patient-information, insurance-tpa, ayushman-bharat, patient-testimonials, gallery, faqs, contact-us, book-appointment, appointment-status, opd-queue, portal/* (accounts), sitemap, `[...slug]` catch-all |
| Admin | `/admin/*` (appointments, availability, booking settings, media, patients, payments, users, audit, notifications, settings) |
| APIs | assistant, public appointments/availability/enquiries/google-reviews/opd-queue, portal auth/OTP/profile, Razorpay order/verify + webhook, WhatsApp webhook, retention |
| Assistant | `api/assistant` → `lib/server/assistant` (`answer`), UI `components/features/assistant.tsx` (102 lines); chat text not stored |
| Header/Footer/Hero | `components/site/header.tsx`, `footer.tsx`, `home-hero.tsx`, `page-banner.tsx`, `banner-art.tsx`, `banner-presets.tsx`, `mobile-bar.tsx` |
| Old banners (to retire) | `public/media/w*/banner-*`, `src/content/hero-banners.json` |
| SEO | `lib/seo.ts`, `app/sitemap.ts`, `robots.ts`, staging `APP_ENV` noindex |
| Content | `src/content/*` (site, pages, treatments EN/HI, symptoms, anatomy, testimonials, dental, boards) |
| Approved photography | `photo-*`, `ot-*`, `hospital-*`, doctor portraits, equipment frames, `public/media/video/*` (intro video 2026-12-15 and clinic clips) |
| Not photographs | `illus-*` (illustrations), `lic-*` (licensed stock) — excluded from new banners |

## 3. Comparison table (Apollo column pending — see §1)

| Apollo reference feature | Current Pankaj ENT | Required redesign | Status |
|---|---|---|---|
| Utility header, sticky nav, mega menu | header.tsx, 282 lines, single-level | Rebuild: utility bar + grouped mega menu + independent mobile menu | Not started (needs reference) |
| Hero media | Baked-text banner images | New hero from approved photos / intro video + poster, text outside image | Not started |
| Quick services strip | Partial (booking links) | New quick-access section | Not started |
| Specialty centres | `specialities/[slug]` | New specialty template | Not started |
| Disease A–Z directory | symptom-guide, health-education | Searchable A–Z conditions | Not started |
| Doctors listing/profile | doctors, doctors/[slug] | New cards and profile | Not started |
| Global search | none found | New search with autocomplete | Not started |
| Assistant (page-aware) | `/api/assistant`, generic UI | "Pankaj Assistant" with route-aware suggestions; backend audited first | Not started |
| Mobile action bar | mobile-bar.tsx | Rebuild | Not started |
| Footer | footer.tsx | Rebuild | Not started |
| Performance baseline | not measured | Lighthouse before/after | Not started |

## 4. Decisions to confirm

- Standing decisions kept: client-supplied images only, original loader logo, NABH shown as current, hero H1 "Welcome to Pankaj ENT Hospital, Lucknow".
- The brief names the assistant "Pankaj Assistant"; the site currently calls it "ENT AI" (kept on the phone bottom bar). Rename needs confirmation.
- Brief lists "Vertigo and Balance Care", "Hearing Rehabilitation", "Pediatric ENT" — each must be confirmed against the verified service list before it appears.
