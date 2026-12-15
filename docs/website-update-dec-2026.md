# Website update — December 2026 (branding, Dental Care, Google reviews, SEO)

> Latest pass: **§11 (14 Dec 2026)** replaces earlier notes here about the address, landlines, 24×7 wording, thyroid surgery and testimonials.

Work is on `main` (no feature branches). A local backup tag, `backup/pre-dec-2026-update`, marks `main` before this work.
**Status:** the first and second passes (§2–§9) are committed on `main` (latest `4f908aa`). The third pass (§10, 11 Dec 2026) is **uncommitted and not deployed, awaiting approval**. Google Places API activation is still on hold and no Google Cloud billing has been switched on.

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

## 10. Third pass (11 Dec 2026): client confirmations and the Google reviews section
The client confirmed every previously pending requirement except Google Reviews API activation. Where the confirmed **value** exists in the project, it is now published. Where only the requirement was confirmed but the value itself was never supplied (for example the patient count), nothing was invented: see §10.3.

### 10.1 What was done
| Area | Change |
|---|---|
| **Medical facilities** | Five new facilities: **Hearing Aid Trial, Hearing Aid Programming, Sleep Lab for Snoring, Ear CT & Diagnostic Testing, Ear & Nose Piercing**, in English and Hindi. They appear on `/facilities-diagnostics/` (own cards and anchors), in the homepage Medical Facilities list (now 16 items, all linked), on `/ent-diagnostic-services/` (Ear CT, hearing aid trial, sleep lab), and as "Confirmed hospital facilities" on the related service pages: Hearing Aids (trial and programming, plus a "Hearing aid trial" step), Snoring & Sleep Apnea (sleep lab), Audiometry and Ear Surgery (Ear CT). Added through migration `0019` and `src/content`. |
| **24×7 and ambulance** | The `emergency` setting now reads "Emergency ENT care is available 24×7 at the hospital, with ambulance service…" (Hindi too). It is shown on the homepage highlights and contact strip, the Contact page, Patient Information (heading, ambulance card, "Call the hospital" button), the Ambulance facility card and the assistant. |
| **30+ years of experience** | Shown as Dr. Pankaj Srivastava's experience, which is how pankajent.com used the figure: the homepage About badge ("30+ Years of ENT experience"), a homepage highlight, a "30+ Years of Experience" badge in Meet Our Doctors, the Doctors page card, the About page and the doctor profile. It is stored once, in `HOSPITAL_FACTS` (`src/content/site.ts`). |
| **Dental Care** | All 12 treatments from the brief are published (`confirmed: true`, with `confirmedBy` recorded). There is a **dental appointment request form** on the page, tagged "Dental appointment request" for reception (it uses the existing call-back form, so no database change was needed). There are 7 dental FAQs in English and Hindi, MedicalProcedure structured data for each treatment, and the "will be listed once confirmed" placeholder has been removed. The specialist and equipment blocks are built and appear automatically once their values are filled in (§10.3). |
| **Logo and loader** | **No change.** The loader keeps the original logo and its existing animation, as the user asked on 11 Dec 2026. The new transparent PNG logo is not used anywhere. |
| **Privacy Notice and Terms** | Marked approved: indexable, listed in the XML sitemap, given their own meta descriptions, and the consent notice version is now `2026-12-approved-1`. No separate approved text was supplied, so **the existing wording is what is approved**. The Cancellation Policy and Patient Consent pages are still drafts (noindex). |
| **SEO / structured data** | Hospital JSON-LD now has `medicalSpecialty` Otolaryngologic + Dentistry and an `availableService` list of the confirmed facilities. The Dental page has MedicalProcedure items. The sitemap includes the two approved legal pages. Still no ratings and no opening hours (OPD timings not supplied). |
| **Google reviews (live API still on hold)** | See §10.2. |

### 10.2 Google patient reviews section
- **Heading:** "What Our Patients Say", with the supporting heading "Patient Reviews & Experiences" (English and Hindi), on the homepage and on `/patient-testimonials/`.
- **Cards:** the reviewer's name, Google photo or a coloured initials avatar, golden stars with the numeric rating, the original date, the original text with Read more / Read less (over 220 characters), the Google multicolour logo, "Posted on Google", and a link to the review on Google. The design is white with a soft shadow, rounded corners and a thin border, and every card is the same height.
- **Carousel:** 3 cards on desktop, 2 on tablet, 1 on mobile. It slides automatically every 5.5 s and has arrows, pagination dots, and touch swipe and mouse drag. It pauses on hover and keyboard focus and stops after any interaction. There is no autoplay when the visitor prefers reduced motion. Slides that are off screen are hidden from screen readers.
- **Summary bar:** the overall Google rating and total count, with "Checked on <date>" for the manual list or "Updated <date>" for live data. It is shown only when the values are recorded.
- **Buttons:** **View All Google Reviews** and **Write a Review** are always visible. They use the verified listing links (the Google Maps listing and the client's share link). With a Place ID set, they open Google's review list and review form directly.
- **Manual reviews:** these are kept in a separate editable file, `src/content/google-reviews-manual.ts`, which includes instructions. A review is shown only if it has the hospital's approval recorded, a 1–5 rating, an exact date and the original text. A test enforces this. The section says they are "Selected Google reviews… not a live feed".
- **Switching to live:** when `GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID` and the `google_reviews` flag are set, the same cards show the Places API reviews instead of the manual ones (never both), and no code change is needed. With the flag off, no request is made: 0 API calls were counted in the browser.
- **No loading state:** the server renders the buttons directly while the feature is inactive. When it is active, the buttons are visible during loading, and an unanswered request falls back after 8 s.
- **Current content (11 Dec 2026, later update):**
  - **Google rating snapshot:** 4.2 from 545 reviews, "Checked on 11 Dec 2026". These figures were supplied by the user, and the 4.2 was also seen on the listing that day. They are shown as a dated snapshot with a note to see the current figures on Google.
  - **Place ID:** `ChIJl50UvZj-mzkR9NWjqQUwKHw`, supplied by the user and checked against the listing's Maps feature id `0x399bfe98bd149d97:0x7c283005a9a3d5f4`. It is stored in `GOOGLE_LISTING.placeId`, so **View All Google Reviews** and **Write a Review** now open Google's review list and review form directly. The Places API is still **off**: it needs the key, the `GOOGLE_PLACE_ID` variable and the flag.
  - **Six testimonials from the previous website** (Saumya Maurya, Shyam K Pandey, Medicus Conventus, Arbaz Khan, Jeet Lal, Kavita Sahi), in `src/content/testimonials-website.ts`. Their text and titles are word for word from the old homepage, and a test compares them with the site crawl. Their 36 px photos are copied to `/media/testimonials/`. On the site they are labelled only "Patient testimonial", with no mention of the old website (the user asked for this on 11 Dec 2026), and with no Google logo, rating or date, because the old page showed none. A decorative 5-star graphic appeared next to two of them; it is not a rating and is not reproduced. The photos look like Google profile pictures, but the origin is not confirmed, so **they are not called Google reviews**.
  - **Individual Google reviews:** none yet. Opened in a browser, Google Maps shows automated browsers only a "limited view" (name, rating, address, hours) with no review list. The manual Google list is still empty and nothing was invented.
- **Publishing note:** the testimonials were migrated on the user's instruction, which is recorded as the approval. The Patient Testimonials page says testimonials are "published only with the patient's written consent", so **the hospital should confirm it holds that consent**. Two texts contain "best" ("…is the best place", "Best ENT hospital in lucknow"), which the earlier content audit removed under NMC advertising guidance. They are kept unedited as instructed, but the hospital may prefer to drop those two.

**Needed from the hospital to fill the section:** Google Maps screenshots (or copied text) of the 8–10 chosen reviews, showing the reviewer's name, photo, stars, exact date and full text, plus each review's share link. Also needed: the overall rating and total count with the date they were read, and written approval to publish each review (name and date of the approver). Paste them into `src/content/google-reviews-manual.ts`; no code change is needed.

### 10.3 Missing factual values (requirement confirmed, value not supplied)
Nothing below was invented. Each item is either hidden or keeps its current neutral wording, and goes live by filling in one value.
| # | Value needed | Where it goes | What the site shows now |
|---|---|---|---|
| 1 | **Happy Patients count** (the verified figure) | `HOSPITAL_FACTS.happyPatients` in `src/content/site.ts` | Not shown. The homepage badge adds it automatically once set. |
| 2 | **Official street address**: Manak Nagar Station Rd or Seth Ghannumal Road. Evidence: on 11 Dec 2026 the Google listing showed "56-C, Seth Ghannumal road Singar Nagar, 200meter from, Puran Nagar, churaha, Alambagh, Lucknow 226005", the same street as the old Contact page. The hospital still needs to confirm it. | Admin → Settings → `hospital` (and `HOSPITAL` in `src/content/site.ts`) | The parts common to both: 56-C, Singar Nagar, Alambagh, near Puran Nagar chauraha, Lucknow 226005 |
| 3 | **OPD days and timings** | Admin → Settings → `opd_hours` (set `verified`) and Admin → Doctor schedules | "Please call +91 86048 32357 for current OPD timings" |
| 4 | **Current NABH certificate**: number, validity dates, scope, and permission to show the logo | Admin → Settings → `accreditation` (`display=true`, new `valid_to`) | No NABH badge. The recorded certificate SHCO-2023-0826 expired on 31 May 2026, and the site hides any accreditation whose validity has passed. |
| 5 | **Dental specialist**: name, qualifications, registration number, photograph | `DENTAL_SPECIALIST` in `src/content/dental.ts` (the photo goes in `/public/media/`) | The specialist block is hidden. |
| 6 | **Dental equipment and rooms** (e.g. dental chair, dental X-ray) | `DENTAL_FACILITIES` in `src/content/dental.ts` | The facilities block is hidden. |
| 7 | **Individual Google reviews** (see §10.2) | `src/content/google-reviews-manual.ts` | The dated rating snapshot, the Google buttons and the six previous-website testimonials |
| 8 | **Insurer names**: one logo (green "V") is still unidentified, and the other 11 names were read from the logo artwork | Admin → Insurers & TPAs | The 12-logo panel, unchanged (published since migration 0009) |
| 9 | Ambulance **hours**, if different from 24×7 emergency care | `emergency` setting | "24×7 emergency ENT care… with ambulance service" |

Facts confirmed in the brief but worth a quick check by the hospital: the 30+ years figure is shown as Dr. Pankaj Srivastava's experience, the Ear CT card says the scan is done "when the ENT specialist advises" (it does not say the scanner is in-house), and the developer-written Hindi text still needs a native reviewer.

### 10.4 Comparison with the original requirements
| Requirement (this brief) | Status |
|---|---|
| 1. Facilities: Hearing Aid Trial, Hearing Aid Programming, Ear & Nose Piercing, Sleep Lab, Ear CT / Diagnostic Testing; service pages, homepage, Facilities section, SEO | ✅ Done |
| 1. "Any other previously pending client-approved facility" | ✅ 24×7 emergency care and ambulance added to the facilities list. No other pending facility was on record. |
| 2. Dental: treatments, booking, FAQs, placeholders removed | ✅ Done |
| 2. Dental: specialist profile, qualifications, photograph, equipment | ⚠️ Built; hidden until the values are supplied (§10.3 #5–6) |
| 3. 30+ years of experience | ✅ Done |
| 3. Happy Patients count, official address, OPD timings, NABH details | ⚠️ Values not supplied (§10.3 #1–4) |
| 3. Insurance and cashless information | ✅ Already published (12-logo panel, cashless steps, insurance desk). Names to be checked (§10.3 #8) |
| 3. 24×7 and ambulance availability | ✅ Done, and consistent across all pages |
| 4. Logo and loader | ✅ The original logo is kept everywhere, including the loader (at the user's request the new PNG was not used). The loader animation is unchanged. |
| 5. English and Hindi versions | ✅ All new text has a Hindi version (native review still recommended) |
| 5. SEO metadata, structured data, internal links | ✅ Done; all internal links on the changed pages resolve |
| 5. Approved Privacy Policy and Terms | ✅ Done (existing wording marked approved) |
| 5. Browser tests, responsive check, screenshots | ✅ See §10.5 |
| 6. Google reviews: keep the API integration, keep activation off, working Maps buttons, no stuck loading, no fake reviews or widgets | ✅ Done. **The only intentionally deferred feature is API activation.** |
| Reviews brief: section design, cards, carousel, buttons, manual file, live switch-over | ✅ Built and tested |
| Follow-up: rating snapshot, Place ID, old-website testimonials, section not empty, Google Maps attempt | ✅ 4.2 / 545 dated snapshot, Place ID links, 6 testimonials (labelled "Patient testimonial", not Google). ⚠️ Google Maps shows no reviews to automated browsers, so individual Google reviews still need screenshots (§10.2) |
| Earlier briefs (§2–§9) | ✅ Unchanged. Remaining earlier dependencies are external accounts only (`docs/client-requirements-pending.md` §C: SMS, WhatsApp, payments, Turnstile, Google accounts) |

### 10.5 Testing (11 Dec 2026, local development server, local D1)
| Check | Result |
|---|---|
| TypeScript, ESLint | Pass. ESLint has only the existing `postcss.config.mjs` warning. |
| Vitest | **152/152 pass** (including that the testimonials match the old site word for word and the dated rating snapshot). New tests cover: migration 0019 (facilities, 24×7 wording, OPD/NABH untouched, database treatment facilities match `src/content`), manual-review rules (only approved, complete entries), dental confirmations recorded, only approved legal pages indexable, and the updated settings guards. |
| Migration `0019` | Applied cleanly to the local D1 with wrangler. |
| Responsive (320–1920 px, 19 pages in English and Hindi) | 142 page/width combinations: all 200, no horizontal overflow, exactly one H1, no console errors, and no "being confirmed" or "Loading Google reviews" text left. |
| Reviews carousel (intercepted **sample** data, never published) | 3/2/1 cards at 1440/820/390 px. Autoplay advances; hover holds the slide; touch swipe and mouse drag both move it; reduced motion disables autoplay; Read more/less works; all cards are the same height (345 px desktop, 337 px mobile); no overflow; no errors. |
| Loader | Unchanged: the original logo with the same animation. |
| Reviews section, final (with testimonials) | 3/2/1 cards at 1440/820/390 px, all the same height (335 px desktop, 327 px mobile), no overflow, no errors, in English and Hindi. Responsive check of home and testimonials (EN/HI) at 6 widths: all clean. Browser tests for the section (snapshot text, 6 slides, "Patient testimonial" label, no "Posted on Google", read more, arrows) pass. |
| Playwright `public.spec.ts` | **41 pass, 1 skipped, 0 failing** before the testimonials were added. The 6 tests then re-run (homepage + this pass's describe block, including the carousel test that is no longer skipped): **6/6 pass**. The full run had 36 pass, 1 skipped and 5 failed; the 5 homepage tests (3 overflow, 2 hero) failed when the dev server process exited partway through the run, and **all 5 pass on re-run**. The skipped test is the review-carousel test: it runs only when the reviews flag is ON, which stays OFF until credentials exist (the carousel was checked separately, see above). New tests: reviews section never sticks on loading and has working Google buttons (EN/HI), the five facilities are listed and linked, the Dental page has treatments, form and no placeholders (EN/HI), 24×7 wording, and the approved legal pages are in the sitemap. |

Screenshots (outside the repository, not committed): the scratchpad `shots` folder of this session. It holds the reviews section with sample data (desktop, tablet, mobile, Read more, Hindi mobile, testimonials page), the reviews section as it is now (buttons only), the homepage facilities and highlights, the Dental page (English and Hindi), the Facilities page, and Patient Information.

### 10.6 Files
New: `migrations/0019_client_confirmations.sql`, `src/content/google-reviews-manual.ts`, `src/content/testimonials-website.ts`, `public/media/testimonials/*.webp` (6), `tests/unit/google-reviews.test.ts` updated.
Changed: `src/app/[lang]/page.tsx`, `src/app/[lang]/{dental-care,patient-testimonials,patient-information,about-us,ent-diagnostic-services}/page.tsx`, `src/app/[lang]/doctors/{page,[slug]/page}.tsx`, `src/app/[lang]/[...slug]/page.tsx`, `src/components/features/{google-reviews,enquiry-form}.tsx`, `src/components/site/card-pic.tsx`, `src/components/ui/icon.tsx`, `src/content/{dental,google-reviews,legal,site,treatments}.ts`, `src/lib/seo.ts`, `src/lib/server/{assistant,google-reviews}.ts`, `scripts/build-seed.ts` (also seeds `summary_hi` for facilities), `tests/e2e/public.spec.ts`, `tests/integration/content-compliance.test.ts`.

**Deployment after approval:** commit on `main`, then run `npm run db:migrate:staging` (applies `0019`) and `npm run deploy:staging`, check on staging, then do the same for production. Google API activation stays on hold (§4).

## 11. Fourth pass (14 Dec 2026): contact details, 24×7 wording, ENT content and patient privacy
**Status:** approved for staging on 14 Dec 2026; production waits for the hospital's approval. Needs migration `0020_contact_and_ent_content.sql` (content rows only; no patient, appointment, doctor or schedule data).

| Area | Change |
|---|---|
| Contact | Second landline `0522-4071220` (`landline2` in the `hospital` setting; editable in Admin → Booking settings). Address now includes "Seth Ghannumal Road". WhatsApp number and map coordinates unchanged. |
| 24×7 | "Open 24×7 – All Days" in the header, phone bottom bar, homepage, contact page, patient information and footer. It describes the hospital; OPD timings are stated separately. Shown only while `emergency.show_24x7` is true. |
| ENT content | Ear, nose, throat and head & neck topics added inside existing sections. No new pages, sections or URLs. 14 new FAQs in English and Hindi. Page bodies on `/hi/` stay in English, as before. |
| Patient privacy | Two testimonials that described the reviewer's own treatment or operation were removed, with their photos. |
| Sources | The Apollo Lucknow ENT page refuses automated access (HTTP 403) and was not read. Topics come from the client brief; the safety-critical facts (sudden hearing loss, cholesteatoma, mastoiditis, hoarseness, LPR, nosebleeds, fungal sinusitis) were checked against NHS, NIDCD and AAO-HNS patient information. The rest is general ENT knowledge and needs the hospital's clinical review. |

**Needs hospital confirmation**
| # | Item | What the site says now |
|---|---|---|
| 1 | Thyroid surgery | Assessment only; "ask the hospital about thyroid surgery" |
| 2 | Laser ear procedures | Educational FAQ only |
| 3 | Rhinoplasty and cosmetic ear surgery | Labelled as general information; "ask the hospital about availability" |
| 4 | Head & neck cancer surgery | Existing page kept with a general-information note; states that radiotherapy and chemotherapy are not listed services |
| 5 | Myringoplasty, adenoidectomy, turbinate reduction, fungal sinusitis surgery, nasal fracture care | Labelled as general information or "ask the hospital"; not itemised in the hospital's own documents |
| 6 | Clinical review of the new text, and native review of the new Hindi | Pending |
| 7 | Ear-discharge video | Hidden; every frame shows the old "Kanpur Road" address and NABH branding. File kept in `research/held-media/`, not deployed. To restore: supply a corrected video and set `video` again |

**ENT AI:** unconfirmed services are listed in `UNCONFIRMED_SERVICES` (`src/content/site.ts`), so the assistant neither offers nor denies them. Remove an entry when the hospital confirms it.

**Deployment note (14 Dec 2026):** a push to `main` was followed within three minutes by a new version of the **staging** worker `pankaj-ent`, although the GitHub workflow is manual-only. This points to a Cloudflare build connected to the repository (Cloudflare dashboard → Workers → `pankaj-ent` → Settings → Builds). It does not run database migrations, so apply them before pushing. No production worker exists yet.

## 12. Cochlear implant content (Dec 2026)
Migration `0021_cochlear_implant_content.sql` (website content only). Same page, sections and URL; no new pages.

* English page body expanded; new Hindi body (`sectionsHi`, shown on `/hi/`); 15 FAQs in both languages; card summary and meta description updated; Paediatric ENT added to related services.
* ENT AI: service names now match whole words only, Hindi vowel signs are kept when matching, and cochlear implant questions are answered from its FAQs.
* Sources: the hospital's old cochlear implant and About pages (crawl and live), NIDCD and FDA cochlear implant pages. No brands, prices, coverage, surgical counts or success figures are published.

**Needs hospital confirmation:** the programme wording ("introduced a cochlear implant programme in a private-sector setup in Uttar Pradesh", from the old About page); which implant systems are offered; typical activation timing (the page says about 3 to 6 weeks, per FDA); clinical review of the text and native review of the Hindi.

## 12. Old-site content added (15 Dec 2026)
Added inside existing pages only (migration `0023_old_site_content.sql`); no new URLs, images or videos.

| Topic | Page |
|---|---|
| Tympanoplasty (types, grafting, procedure, recovery, precautions, FAQs); ear wax, ear pain and removal | `/ear-surgery-in-lucknow/` |
| Thyroidectomy (indications, types, procedure, recovery, risks, FAQs); mouth care and oral cancer | `/neck-cancer-surgery-in-lucknow/` |
| Non-surgical sinus treatment and FAQs | `/sinus-surgery-in-lucknow/` |
| Facial cosmetic procedures | `/rhinoplasty-in-lucknow/` |
| Laser: what to expect, FAQs | `/laser-surgery-in-lucknow/` |
| Sialendoscopy: why chosen, risks, FAQs | `/sialendoscopy-in-lucknow/` |
| Extra FAQs | `/nose-surgery-in-lucknow/`, `/throat-surgery-in-lucknow/` |
| CPMT rank, national scholarship, live surgical demonstrations and related achievements | `/doctors/dr-pankaj-srivastava/` |

**Not carried over:** success-rate figures, "free of cost" promises, the NABH accreditation statement, "best" claims, patient reviews about treatment, and old address/phone text.

**Held until the hospital confirms (not published)**
| Item | Proposed wording once confirmed |
|---|---|
| Ward facilities | "Air-conditioned and standard ward rooms are available." / «वातानुकूलित (AC) और सामान्य, दोनों तरह के वार्ड कमरे उपलब्ध हैं।» |
| CBCT 3D imaging | "Cone beam CT (CBCT) gives 3D images that help plan ENT and dental surgery. It is available at the hospital." / «कोन बीम सीटी (CBCT) से 3D तस्वीरें बनती हैं, जिनसे कान, नाक, गले और दाँतों के ऑपरेशन की योजना बनाने में मदद मिलती है। यह सुविधा अस्पताल में उपलब्ध है।» |
| Dr. Ayush Agrawal | Profile (MS Hind Institute Sitapur, UP Medical Council, ALS/BLS) is filled in on the DRAFT record. Confirm the current association, role, registration number and OPD timings, then set the status to active. This adds one new URL. |
| "Uttar Pradesh's first hearing and vertigo clinic" | A priority claim; needs evidence before publishing. |
| Facial cosmetic unit, thyroid surgery, oral cancer surgery, allergy immunotherapy | Pages give general information and ask patients to confirm availability. |
| Clinical review | A doctor should review the new medical text (English and Hindi) before production. |
