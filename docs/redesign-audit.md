# Redesign audit — branch `redesign/apollo-inspired`

Backup: git tag `backup/pre-redesign-2026-12-18` (main at 88e0f4c). Live site and main untouched; nothing pushed or deployed.

## 1. Reference analysis — what could and could not be verified

**Direct browser access: blocked.** Apollo Hospitals Lucknow (`/lucknow`, `/lucknow/centres-of-excellence/ent`) returned HTTP 403
to Playwright on 2026-12-18. Per the client's instruction it was not retried. **No visual or interaction detail of the Apollo
site (header height, mega-menu behaviour, font sizes, colours, spacing, carousel/hover states, assistant behaviour, responsive
behaviour) was observed, and none is claimed here.** The viewport and interaction audit in the brief is therefore *not done*.

**Public indexed pages (text search results only, not rendered pages).** What is publicly indexed tells us about information
architecture, not visual design:

| Observed (indexed text) | How it informed the redesign |
|---|---|
| ENT centre page lists sub-specialties: otology, rhinology & endoscopic sinus surgery, laryngology, head & neck, paediatric ENT, snoring & sleep apnoea | Centres of ENT expertise, each with conditions, services, specialist and actions |
| Mentions endoscopic/microscopic equipment, on-site hearing tests, 24/7 emergency route | Technology section and emergency wording (Pankaj's own confirmed facts only) |
| Doctor listing page per city; individual profiles with qualifications, languages, experience | Doctor cards/profile with qualifications and OPD; no invented experience figures |
| Procedure pages (e.g. a tonsillectomy technique) | Existing Pankaj treatment pages kept; template restyled |
| Locality-specific "Best ENT specialist in <area>" pages | **Not copied** — doorway pages are excluded by the brief |
| Self-reported figures (case volumes, success %) vary between pages | **Not copied** — no statistics on Pankaj pages unless confirmed |

Apollo's content, branding, text and assets were not copied. Sources: apollohospitals.com search results of 2026-12-18.

## 2. Baseline (Lighthouse 12, mobile profile, production build of main, localhost)

| Page | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 78 | 100 | 100 | 69* | 5.5 s | 0 | 90 ms |
| Doctors | 84 | 100 | 100 | 69* | 4.5 s | 0 | 60 ms |
| Specialities | 80 | 100 | 100 | 69* | 5.4 s | 0 | 60 ms |
| Contact | 82 | 100 | 100 | 69* | 4.6 s | 0 | 70 ms |

\* SEO 69 is the intentional `noindex` when `APP_ENV` is not `production` (staging protection). Home LCP element = the old
baked-text hero banner image.

**After (redesign branch, same method, 2026-12-18).** Runs on this machine vary a lot (home TBT 170–580 ms between identical
runs), so LCP is the stable signal.

| Page | Perf | A11y | Best practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Home | 79–80 | 100 | 100 | 69* | 4.9 s | 0 |
| Home (Hindi) | 66–82 | 100 | 100 | 69* | 4.6–5.0 s | 0 |
| Doctors | 85 | 100 | 100 | 69* | 4.2 s | 0 |
| Specialities | 80 | 100 | 100 | 69* | 5.0 s | 0 |
| Contact | 84 | 100 | 100 | 69* | 4.2 s | 0 |
| Sinus surgery (treatment) | 84 | 100 | 100 | 69* | 4.2 s | 0 |

Targets (Perf 90+, LCP ≤ 2.5 s) are **not met yet**. On home the LCP element is now the hero poster (69 KB at 720 px; the
observed LCP subparts total about 0.4 s locally), but the simulated mobile CPU is dominated by 198 KB of JavaScript in 13
scripts (main-thread work 2.8 s). Next step: load the assistant and search code on first use, then audit the reviews widget
and the client-effects bundle.

## 3. Existing project (from the repo)

Next.js 16.4.6, React 19.3.1, Tailwind 4.3.5, OpenNext on Cloudflare Workers, D1, R2, Durable Object `RENDERER`. `[lang]` en/hi.
Public routes, admin, APIs, booking, payments, portal, assistant backend: unchanged by this redesign (no backend, schema or
migration changes). One new read-only API route, `GET /api/public/search`.

## 4. Comparison table

Status: **Built** = implemented and exercised in a real browser on this branch; **Partial** = built, with limits stated; **Pending**.

| Reference feature (indexed-page level) | Previous Pankaj implementation | Redesign | Status |
|---|---|---|---|
| Utility header: phone, location, OPD info, language, support, login | None (single card header) | Utility bar + sticky main bar | Built |
| Multi-level nav with grouped mega menus | Single-level dropdowns | 10-item nav (brief's labels), mega menus for Specialties, Conditions, Treatments, Diagnostics, Patients; dropdowns for About, Library | Built |
| Independent mobile menu | Same links in a drawer | Drawer with search, expandable groups, Book, Call, login, language | Built |
| Hero media | Baked-text banner images | Full-width muted video loop from approved footage; headline and actions below the video, none on it | Built |
| Quick patient services | Partial | 7 cards: book, find doctor, treatments, callback, ENT Assistant, search, contact | Built |
| Specialty centres | Carousel/explorer | Tabbed centres (7) with image, intro, conditions, services, specialist, explore, book | Built |
| Disease/condition directory | Symptom finder | Searchable, A–Z filterable directory over the 19 published concerns | Partial: entries link to department + services, but there are **no individual disease pages** yet (needs reviewed medical content) |
| Doctor cards/profiles | Existing | Home cards restyled; profile pages restyled via shared tokens | Partial |
| Technology / hearing / patient services / FAQ / contact | Existing sections | Rebuilt sections | Built |
| Patient experiences | Google reviews component | Same component, new section | Built (restyle of the reviews widget itself not done) |
| Hospital updates | Announcement bar | Section shown only when an announcement is published | Built |
| Global search with autocomplete | None | Header panel + `/search/` page; categories, keyboard navigation, empty state | Built |
| Patient assistant, page-aware | ENT AI, generic chips | **ENT Assistant**: route-aware suggestions, appointment/callback/call/WhatsApp actions, session history, full-screen phone sheet; backend unchanged | Built (rule-based; see §5) |
| Mobile action bar | Home/Call/Book/WhatsApp/Map/AI | Home / Call / Book / Search / Assistant | Built |
| Footer | Navy card footer | 5-column footer, appointment band, legal, verified social | Built |
| Inner-page banner | Tinted gradient + artwork | Soft band, breadcrumb, H1, one primary action, approved photo only | Built (all 25 banner pages inherit it) |
| Health articles / disease / procedure templates | Existing | Inherit tokens; section-by-section template redesign | **Pending** |
| SEO / schema / sitemap | Existing | Unchanged so far; `/search/` is `noindex` | Pending review |
| Performance targets | — | Hero poster is a plain LCP image; video deferred and skipped for reduced-motion/data-saver | Measured, **not met** (§2) |

## 5. Decisions, content verification and limits

- **ENT Assistant** is the name (client decision). Backend (`/api/assistant`, retrieval over published FAQs/services, optional LLM
  mode) is untouched. It is rule-based retrieval; it does not diagnose, prescribe, or claim to be AI.
- **Pediatric ENT, Hearing Rehabilitation, Vertigo & Balance** verified against published content: Paediatric ENT page; Vertigo &
  Balance Clinic page; Hearing Aids & Hearing Care + Speech Therapy & AVT + cochlear-implant rehabilitation.
- **Not featured as available services** (on `UNCONFIRMED_SERVICES`): `rhinoplasty-in-lucknow`, `neck-cancer-surgery-in-lucknow`. Pages
  and URLs are unchanged; the new menus, footer, home page and assistant do not list them.
- **Hero video:** the 87 s / 20 MB intro video was reviewed. Genuine Pankaj footage; unsuitable as a hero (size, burned-in captions,
  audio). A 12.6 s silent loop was cut from caption-free shots (entrance, consultation, ear examination, operating microscope),
  1.3 MB (1280 px) and 0.5 MB (720 px). The original intro video is unchanged. **Client to approve the loop.**
- Standing decisions kept: client-supplied images only, original loader logo, NABH shown as current, H1 "Welcome to Pankaj ENT
  Hospital, Lucknow". `web-*` (old-website) photos are not used.
- Pediatric centre uses the existing supplied *illustration* (no child photograph exists); its alt text says so.

## 6. Verification on this branch (2026-12-18)

- Typecheck clean; ESLint: no errors (1 warning that already exists on main); unit tests 166/166.
- Sweep of all 96 sitemap URLs + 3 search URLs at 320, 390, 768 and 1440 px (396 page loads): every page 200, no horizontal
  overflow, exactly one H1, no console errors, no HTTP errors.
- E2E `public.spec.ts`: all pass except "structured data … no 24x7 hours", which **also fails on main**: the 24×7 opening hours in
  JSON-LD were added deliberately in 96058c7 after the hospital confirmed 24×7, so the test is outdated (left for the client to decide).
  `booking`, `portal` and `admin` e2e specs were not re-run (those pages share only the restyled header, footer and tokens).
- Old hero banners removed from the code and assets (`home-hero`, `hero-carousel`, `hero-banners.json`, `scripts/hero-banners`,
  `public/media/w*/banner-*`).
