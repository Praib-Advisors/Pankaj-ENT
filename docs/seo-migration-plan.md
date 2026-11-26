# SEO & migration plan

Goal: keep the domain's search equity while moving from WordPress to the new platform. **Nothing here has been executed against the live site** — the live domain is untouched; all rules are implemented and tested on the local/staging build.

## 1. Principles
1. **Preserve URLs.** All 8 indexed treatment URLs, About, Contact, Privacy keep the same path (trailing slash). English is unprefixed; Hindi is `/hi/…`.
2. **301 where a URL must change** (list below, also in `next.config.ts` and the `url_redirects` table which staff can extend).
3. **No thin/blank URLs in the sitemap.** The five empty URLs are redirected or kept `noindex` until content exists.
4. **Honest structured data** (no rating, no keywords, no 24×7).
5. **One NAP (name-address-phone)** across site, schema and Google Business Profile — requires the hospital to choose one street name.
6. **Staging/dev never indexable** (`robots.txt` Disallow + `noindex` meta + `X-Robots-Tag`). Admin/portal/API/appointment-status/OPD-queue always noindex.

## 2. Redirect map (implemented)
| From | To | Status | Reason |
|---|---|---|---|
| `/case-details/` | `/facilities-diagnostics/` | 301 (308 emitted by Next) | rename; content is diagnostics/OT |
| `/blog/` | `/health-education/` | 301 | rename |
| `/tympanoplasty-in-lucknow/` | `/ear-surgery-in-lucknow/` | 301 | blank page; topic covered |
| `/thyroidectomy-in-lucknow/` | `/neck-cancer-surgery-in-lucknow/` | 301 | blank page; *revisit if the hospital confirms thyroid surgery* |
| `/can-ear-wax-cause-pain/`, `/is-sinus-curable-without-surgery/` | `/health-education/` | 302/307 (temporary) | blank posts; draft articles prepared — switch to 301 → new article URLs once published |
| `/category/*`, `/author/*` | `/health-education/`, `/about-us/` | 301 | WP archives; removes author enumeration |
| `/en`, `/en/*` | `/`, `/*` | 301 | prevents duplicate English URLs |
| `/foo` (no trailing slash) | `/foo/` | 308 | canonical form |
Redirects built into config are always active; additional ones can be added in **Admin → URL redirects** (served for otherwise unknown paths).

## 3. Metadata
* Unique `<title>` + meta description for every page (service pages 150–170 chars), Open Graph + Twitter image (1200 px derivative of real photographs), canonical, `hreflang` en-IN / hi-IN / x-default, localized `og:locale`.
* Admin → SEO lets staff override title/description/canonical/OG image/noindex/extra JSON-LD per path (table `seo_metadata`). Title, description, canonical, OG image and noindex overrides are applied by `pageMetadata()`; the *extra JSON-LD* field is stored for future use but **not yet rendered**.
* All images have meaningful `alt`; decorative images `alt=""`; representative/stock images captioned "Representative image".
* Breadcrumb component + `BreadcrumbList` on inner pages; one H1 per page.

## 4. Structured data (verified-only)
`Hospital`+`MedicalClinic` (home/contact; name, address, phone, email, geo, logo, `sameAs` FB/IG, `medicalSpecialty: Otolaryngologic`), `Physician` (doctor profile), `MedicalWebPage` (+`MedicalProcedure`/`MedicalTest` `about`) for service pages, `FAQPage` (service, FAQ, patient-info pages), `BreadcrumbList`, `Article` (+`reviewedBy` only when a reviewer is recorded). **Deliberately omitted:** `aggregateRating`, `review`, `keywords`, `openingHoursSpecification` (not verified), `areaServed` city list.

## 5. Sitemap & robots
`/sitemap.xml` (dynamic from D1) lists English + Hindi URLs with `hreflang` alternates, only **published** treatments/doctors/articles. `/robots.txt`: production = allow all except `/admin/`, `/api/`, `/portal/`, `/appointment-status/`, `/opd-queue/`; non-production = `Disallow: /`. Submit the new sitemap in Search Console and request removal of `wp-sitemap*.xml` after cut-over.

## 4b. Launch checklist (SEO)
1. Hospital confirms ONE address → update `hospital` setting (drives UI, schema, footer).
2. Align Google Business Profile NAP.
3. Cut over DNS (see deployment guide), keep old URLs → verify every row of `existing-url-inventory.csv` returns the expected status (script: `curl -I`).
4. Verify Search Console property, submit sitemap, monitor coverage/404s for 4 weeks.
5. Restore the two posts (clinician-reviewed) and flip their redirects to 301 → article URLs.
6. Add GA4 *after* consent mechanism is approved (not included; see privacy notice).
7. Do not claim ranking outcomes; track impressions/clicks/Core Web Vitals instead.

## 6. Risks
* Domain change from `pankajent.com` WordPress to Cloudflare Workers requires DNS control (not available to the developer) — see `client-requirements-pending.md`.
* Removing superlatives ("best ENT hospital in Lucknow") may change some ranking signals; the replacement titles keep the natural-language keywords ("ENT Hospital … Lucknow", "Ear Surgery in Lucknow") which are descriptive rather than promotional.
* GTranslate-generated Hindi URLs (if any were indexed) are not known; new `/hi/` URLs are canonical.
