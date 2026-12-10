# Website update — December 2026 (branding, Dental Care, Google reviews, SEO)

Work is on `main` (no feature branches). A local backup tag, `backup/pre-dec-2026-update`, marks `main` before this work.
**Status:** the first pass is on `main` and on staging (https://pankaj-ent.officepraibadvisors.workers.dev/). The second pass (§9) is **uncommitted, awaiting approval**. No Google Cloud billing has been switched on.

## 1. Audit summary (Phase 1)
| Item | Finding |
|---|---|
| Live site (pankajent.com) | Still the old WordPress/Elementor site. This repository is its replacement and has not been launched yet. |
| This application | Next.js 16.4.6 (App Router, React 19), TypeScript, Tailwind 4. Runs on Cloudflare Workers through OpenNext, with D1 (SQLite) for data and R2 for uploads. Bilingual: `/` is English, `/hi/` is Hindi. |
| CMS | Built-in admin at `/admin/` (doctors, FAQs, treatments, settings, feature flags, SEO overrides). |
| Deployment | `npm run deploy:staging` / `deploy:production` (wrangler + OpenNext), D1 migrations via `npm run db:migrate:*`. See `docs/deployment-guide.md`. |
| Existing URLs | All existing routes and the legacy service URLs are kept (a test checks this). No routes were removed or renamed. |
| Google listing | The supplied link `https://share.google/hOSHEKhvrUMxDCtwH` resolves to a Google knowledge-graph entity `/g/11bytyn8yb` named **"Pankaj Ear.Nose.Throat Hospital No. 1"**. The exact Place ID can only be read with a Places API key (see §4). |

## 2. Completed changes
**Homepage**
- SEO title: "Pankaj ENT Hospital Lucknow | ENT Specialist & Hospital". Meta description as approved. Hindi equivalents added.
- Hero banner artwork (all four versions: desktop/mobile, English/Hindi) now shows the approved heading "Better Hearing. Easier Breathing. Healthier Living." / "बेहतर सुनना। आसान साँस। स्वस्थ जीवन।", and this heading is the page's single H1. The panel below has the tagline, "Welcome to Pankaj ENT Hospital, Lucknow", the approved intro, and the **Book an Appointment** and **Call Now** buttons.
- About section: "Your Trusted Destination for ENT Care in Lucknow" with the approved text.
- **Our Specialties:** the 9 approved areas plus Dental Care. Each one links to the existing page that covers it.
- **Medical Facilities:** 12 items that the hospital's own pages already document, each linked to its page. The items still awaiting confirmation are listed in §3.
- **Why Choose Us?:** the 6 approved points. Each point's one-line explanation states only what is documented.
- **Meet Our Doctors:** heading changed to "Experienced ENT Specialist". It switches to "Specialists" automatically once a second doctor is published. Dr. Pankaj Srivastava's profile is unchanged.
- **Patient Information** band: "Your Health. Our Priority." with the approved text.
- **Google reviews** section (see §4). It shows links to Google until the feature is switched on.
- Contact strip: "Visit Pankaj ENT Hospital, Lucknow" with Get Directions, Book an Appointment, Call Now, WhatsApp and Contact buttons.
- FAQs: the 4 approved FAQs (English and Hindi) are listed first, here and on `/faqs/`. They are added by migration `0018`.

**Dental Care (`/dental-care/`, `/hi/dental-care/`)**
- Includes: hero banner (coded tooth artwork, since there are no dental photographs), department introduction, treatments grid, specialist profile, facilities, appointment call-to-action (book / call / WhatsApp), FAQs, contact information and a medical disclaimer with a link to the full disclaimer.
- Uses the exact SEO title and meta description from the brief. Has Breadcrumb, MedicalWebPage and FAQPage structured data.
- **No unconfirmed claims are published.** All 12 candidate treatments are stored in `src/content/dental.ts` with `confirmed: false`. The treatments grid, specialist and facilities sections stay hidden until the hospital confirms items in writing, and each appears automatically once it does. Until then the page shows one short note and a 3-step "How to Arrange a Dental Consultation" guide (call → confirm day and time → bring records). The 4 dental FAQs cover only process questions (availability, booking, insurance, emergencies), with no clinical claims. A test fails if an item is marked confirmed without recording who confirmed it.
- Linked from: the main navigation (desktop and mobile), the homepage Specialties list, the footer (Our Services and Quick Links), the HTML sitemap and the XML sitemap.

**Footer and legal**
- Footer now shows: PANKAJ ENT HOSPITAL, the tagline "Advanced ENT Care. Trusted Expertise.", "Lucknow, Uttar Pradesh, India", and a services column renamed "Our Services" with Dental Care added. Quick Links has Dental Care added. About Us, Contact Us, Privacy Notice and Medical Disclaimer were already linked.
- A short disclaimer with a link to the full one appears on every page.
- `/medical-disclaimer/` now has the **exact approved text**. A test fails if the text changes. Because the wording is approved, the page is indexable and listed in the XML sitemap. The other legal pages are still drafts and stay noindex.

**Contact page:** H1 "Visit Pankaj ENT Hospital, Lucknow". The banner buttons are Book Appointment, Call Now, WhatsApp and Directions. The Google Map, address, phone, email and OPD-timings card are unchanged.

## 3. Pending client confirmations
| # | Item | Current handling |
|---|---|---|
| 1 | **Dental:** which treatments are offered; the dentist's name, qualifications, registration number and photo; the dental equipment and rooms | Nothing published. Set `confirmed: true` / fill `DENTAL_SPECIALIST` in `src/content/dental.ts`. |
| 2 | **Dental clinical FAQs** | Only process FAQs are published, until clinical review and client approval. |
| 3 | Facilities not yet documented: **Hearing Aid Trial**, **Ear and Nose Piercing**, **Sleep Lab** (the site documents a sleep study as part of snoring evaluation, but not an in-house lab), **Ear CT / testing** (unclear requirement) | Left out of the homepage facilities list. |
| 4 | **Google listing name "…Hospital No. 1"** differs from the website name. "No. 1" may read as a ranking claim under advertising rules, or may be a branch number. | Recommend the hospital confirms it and, if appropriate, corrects the name in Google Business Profile. This matters for consistent name/address/phone. |
| 5 | **One official address** (two street names exist: Manak Nagar Station Rd vs Seth Ghannumal Road) and **OPD hours** | Unchanged. Only the address parts common to both are shown, and OPD hours say "call to confirm" (existing items A1/A2 in `docs/client-requirements-pending.md`). |
| 6 | NABH (certificate expired 31 May 2026), insurance list, emergency/24×7 and ambulance wording | Unchanged and still behind the existing settings guards (items A4, A5, A7 in the same file). |
| 7 | Permission to show Google reviews on the site (NMC rules on patient testimonials) | The `google_reviews` flag is OFF (see §4). |
| 8 | Hindi review of all new Hindi text | Translations were written by the developer and need a native reviewer's approval. Terms were checked against the existing Hindi pages. |
| 9 | Privacy Notice and other legal pages (except the Medical Disclaimer) | Still drafts awaiting legal review, so they stay noindex. A factual "Google Maps and Google reviews" section was added to the draft. |
| 10 | Google API key and Place ID | ON HOLD as instructed. The integration and the Google Maps buttons are kept, and the flag stays OFF. |

## 4. Google reviews: options, choice, requirements and cost
**Options compared**
| Option | Reviews available | Cost | Fit |
|---|---|---|---|
| **Places API (New), Place Details** — chosen | Overall rating, total count, and **at most 5 reviews chosen by Google** | Billed per request under the "Place Details Enterprise + Atmosphere" SKU. Google gives each SKU a free monthly allowance, then charges per 1,000 requests. | Official, no owner login needed, lowest cost. |
| Business Profile API (owner OAuth) | All reviews of a listing the hospital owns, paginated | No API fee, but Google must approve access and the owner must sign in | Can be added later if all reviews are wanted. Needs the hospital's Google account and Google's approval. |
| Third-party widgets (Elfsight, Trustindex, etc.) | Varies | Monthly subscription | Not chosen: recurring cost, third-party script, and how they obtain reviews varies. |

**What was built**
- `GET /api/public/google-reviews/` calls Places API (New) on the server only. The API key never reaches the browser, and a test checks it is not put in the URL.
- On screen: reviewer name, profile photo, star rating, the reviewer's **original text unedited**, the date, a link to the author, a link to the review, the overall rating and total count, a "Reviews from Google Maps" attribution, and a note that this is Google's selection, not all reviews. There are **View All Google Reviews** and **Write a Review** buttons.
- The reviews appear on the homepage as a slider (prev/next buttons, no autoplay, respects reduced-motion) and on `/patient-testimonials/` as a grid.
- Updates happen automatically: results are kept in a short cache (6 hours, `CACHE_SECONDS` in `src/lib/server/google-reviews.ts`) and fetched fresh from Google after that. Nothing is saved to the database.
- Fallback: if the feature is off, not configured, or Google errors or times out, only the two link buttons are shown.
- No AggregateRating or review schema is added; a test checks this.

**To switch it on**
1. Approve billing on a hospital-owned Google Cloud project. Enable **Places API (New)**, create a key, and restrict it to that API.
2. Run `GOOGLE_PLACES_API_KEY=… node scripts/resolve-place-id.mjs` (one billable request). Check that the printed name and address match the listing. Set `GOOGLE_PLACE_ID` (a wrangler var) and `wrangler secret put GOOGLE_PLACES_API_KEY`.
3. Get the hospital's written sign-off on showing reviews. Then turn on **Admin → Settings → `google_reviews`**.

**Recurring cost:** about 8 requests per day per Cloudflare data centre serving visitors (2 languages × every 6 hours). For an India-focused audience that is roughly a few hundred requests a month, which should fit within Google's free monthly allowance for this SKU. **Check current prices on Google's pricing page before enabling;** set a budget alert and a daily quota cap in Google Cloud. To fetch less often, raise `CACHE_SECONDS`. Check Google's caching terms with whoever handles the Google Cloud agreement.

## 5. SEO changes
- Exact titles and descriptions from the brief for the homepage and the Dental page (`absolute` titles, so the brand name is not appended twice). Titles that already contain the hospital name no longer get " | Pankaj ENT Hospital" added again; for example, the Contact and About titles had it twice.
- Hospital structured data is now `Hospital + MedicalOrganization + MedicalClinic`, with the slogan, a description and `areaServed: Lucknow`. No ratings and no 24×7 claims.
- Dental page: BreadcrumbList, MedicalWebPage and FAQPage. Existing treatment pages already had Breadcrumb and MedicalWebPage markup.
- XML sitemap now includes `/dental-care/` and `/medical-disclaimer/` (English and Hindi). `robots.txt` is unchanged and still blocks admin, API and private pages, and blocks everything outside production.
- Exactly one H1 per page was checked on 11 key pages. Canonical URLs and hreflang come from `pageMetadata`.
- Target keywords appear in headings and text where they describe the page: ENT hospital/specialist/care in Lucknow, Alambagh, sinus, hearing loss, vertigo, ENT surgery, dental care. "Best ENT Hospital in Lucknow" is **not** used: the site's content rules ban superlatives, and searchers looking for that phrase are served by the factual pages and by Google reviews instead.

## 6. Testing results (10 Dec 2026, local development server, local D1)
| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass |
| ESLint | Pass. One existing warning in `postcss.config.mjs`. |
| Vitest unit + integration | **147/147 pass.** New tests: Google reviews mapping, flag/configuration fallback, key kept out of URL, caching and error fallback, exact disclaimer text, dental confirmation guard, migration 0018, no rating schema. |
| Playwright `public.spec.ts` | **35/37 pass.** The 3 tests that asserted the old headings were updated. The 2 failures are **pre-existing and unrelated**: (a) the hearing questionnaire test picks the header's "Language" switch as its first `group`, because the language switch added in commit cf03e63 broke the selector; (b) the portal test expects an OTP "Send code" button, but the portal moved to password login in commit 6b55cd8. |
| Responsive (320, 375, 390, 768, 1024, 1440, 1920 px) | Home (English and Hindi), Dental (English and Hindi), Medical Disclaimer, Contact and Testimonials: no horizontal overflow and no console errors at any width. One overflow at 768 px in the new Patient Information band was found and fixed. |
| Reviews slider | Tested with **intercepted sample data** (not real reviews) at 390 and 1440 px: 5 cards, next/previous scrolling works, no overflow, no errors. The live call to Google was **not** tested because no API key exists yet. |
| Internal links | 124 unique internal links on the changed pages: 0 broken. |
| Not run | Lighthouse performance/accessibility audits, an external-link check, and tests on staging. Run these on staging before launch. |

Screenshots are kept outside the repository and are not committed or deployed.

## 7. Files changed
New: `src/app/[lang]/dental-care/page.tsx`, `src/content/dental.ts`, `src/content/google-reviews.ts`, `src/lib/server/google-reviews.ts`, `src/app/api/public/google-reviews/route.ts`, `src/components/features/google-reviews.tsx`, `migrations/0018_faqs_and_google_reviews.sql`, `scripts/resolve-place-id.mjs`, `tests/unit/google-reviews.test.ts`, this document.
Changed: `src/app/[lang]/page.tsx` (homepage), `src/components/site/footer.tsx`, `src/components/site/home-hero.tsx`, `src/components/site/banner-art.tsx` (DentalArt), `src/components/site/banner-presets.tsx`, `src/components/ui/brand-icons.tsx` (ToothIcon), `src/lib/nav.ts`, `src/lib/seo.ts`, `src/content/legal.ts`, `src/content/site.ts` (FAQs, flag), `src/app/[lang]/[...slug]/{page,legal}.tsx`, `src/app/[lang]/contact-us/page.tsx`, `src/app/[lang]/patient-testimonials/page.tsx`, `src/app/[lang]/sitemap/page.tsx`, `src/app/sitemap.ts`, `src/i18n/dictionaries.ts`, `src/lib/server/content.ts`, `src/types/env-secrets.d.ts`, `next.config.ts` (CSP allows `*.googleusercontent.com` reviewer photos), `.env.example`, `tests/e2e/public.spec.ts`, `tests/integration/content-compliance.test.ts`.

Note: `npm run seed:sql` was re-run, so migrations 0002–0004 and `seed/dev-seed.sql` now match `src/content` again. Most of the differences are image paths that later migrations (0006–0014) already set. Databases that already have these migrations do not re-run them. On a fresh database, 0018 sets the order of the approved FAQs so they still appear first. All 147 Vitest tests pass on the regenerated set.

## 8. Deployment instructions (after approval)
1. Approve and commit the second-pass changes on `main`.
2. `npm run db:migrate:staging`, then `npm run deploy:staging`. Run `npm run smoke -- https://<staging-url>` and re-run the Playwright suite against staging (`E2E_BASE_URL`).
3. Client review on staging, including the Hindi text and the Dental page.
4. Only after final approval: `npm run db:migrate:production`, then `npm run deploy:production`. In Google Search Console, submit `https://pankajent.com/sitemap.xml`.
5. Google reviews (optional, separate approval): follow the steps in §4. There is no code change needed; it only needs the variables set and the flag turned on.

## 9. Second pass (10 Dec 2026): fixes on top of the version on staging
| Area | Done |
|---|---|
| Logo / branding | Verified: the new high-resolution logo and mark are used in the header, footer, loader, portal, admin, PDFs, emails, JSON-LD and all favicons/PWA icons. The old 239×62 logo files are no longer referenced. Added web-sized copies for the header, footer and loader (72 KB → 25 KB each). |
| Hero banner | Re-rendered all 4 banners with the approved heading (the designer's name pill, photo, colours and buttons are kept). Media cache bumped (image loader v7, service worker `pent-v6`) so phones load the new banner. |
| Dental Care | The three repeated "being confirmed" placeholders were replaced by one note and a 3-step visit guide. Confirmed content still appears automatically. |
| SEO | All 92 sitemap URLs checked: every page returns 200, has one H1, a correct canonical and a description, and every image has alt text. The 18 Hindi pages that repeated the English description now have Hindi descriptions. The doctor profile and articles use their Hindi titles on `/hi/`. Remaining advice: 25 titles are 71–88 characters long; Google shortens these in results, which is not an error. |
| Accessibility | Lighthouse accessibility is **100 on all 14 audited pages** (it was 90–97). Fixes: text teal darkened to #097068, muted grey to #5b6878, and WhatsApp green to #14803c, so all meet WCAG AA contrast; 24 px tap targets on the slider dots; correct roles on the OPD availability dots; the assistant button's spoken name now matches its visible text. |
| Performance | The video poster went from 181 to 87 KB and the logos from 72 to about 25 KB. On a local production build, Lighthouse mobile performance improved to: Dental 61 (was 55), Contact 51 (was 35), Ear Surgery 65 (was 39). Desktop scores are 78–87 and layout shift is 0 everywhere. The homepage on mobile is still slow (LCP about 3.5–4 s under throttling). The cause is hydrating the page's interactive JavaScript; the loader overlay accounts for only about 0.2–0.4 s. Recommendation: make more homepage sections server-only (a separate task). |
| External links | All 32 external links on all pages return 200. The "Get Directions" link and the client's Google link point to the same listing (`/g/11bytyn8yb`, same coordinates). Until the Place ID arrives, "View All Google Reviews" now opens the listing in Google Maps. |
| Contact details | Checked on all 46 English pages: one mobile number, one landline, one email; no conflicting street names; no 24×7, NABH, experience-year or patient-count claims. |
| Doctors / statistics | Only Dr. Pankaj Srivastava is published, with his sourced credentials. Dr. Ayush Agrawal stays draft. There are no counters or statistics on the site (none can show zero). |
| Browser tests | The 2 failing tests were fixed. The hearing questionnaire test is now scoped to the page content; the portal test now checks that the SMS-code login stays hidden while no SMS provider is configured. A walk-in booking test that depended on the calendar date was also fixed. |

**Test results (second pass):** TypeScript and ESLint are clean. Vitest: 147/147. Playwright: booking 10/10, portal and admin 19/19 (after the date fix), and the 5 previously failing public tests pass. A final full re-run of all 67 browser tests was stopped at the user's request; the changes made after the targeted runs were colours and labels only.
