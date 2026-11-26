# Current website audit — pankajent.com

Audit date: 25 Nov 2026. Method: Playwright (Chromium) with full-page screenshots at 1440 px and 375 px, DOM/computed-style extraction, `robots.txt`, WordPress core sitemaps, per-page text/metadata/JSON-LD/link/image extraction, plus the findings recorded in PDF-A. **No authentication was attempted and no protected area was accessed.** Raw captures: `research/pankajent/` (pages as text, `pages.json`, sitemaps, screenshots).

Legend: **[C]** confirmed by direct observation · **[P]** confirmed only in PDF-A · **[A]** assumption / inference.

## 1. Platform & technical evidence
| Item | Finding |
|---|---|
| CMS | **WordPress** — `<meta generator>` = "WordPress 7.1.5" (7.1.4 on /about-us/) **[C]**; core sitemap `wp-sitemap.xml` and `/wp-sitemap-*.xml` **[C]** |
| Theme / builder | Twenty Twenty-Five + Elementor (header/footer templates), Elementor Pro **[P]**; Elementor 4.4.1 **[P]** |
| Plugins | Elementor, Elementor Pro, Breeze (cache), GTranslate, Click-to-Chat (WhatsApp) **[P]**; Google Fonts Lato + Sora referenced in page CSS/JS **[C]** |
| Forms | Elementor Pro form on /contact-us/: First name, Last name, Phone, Email, Message, Submit; no captcha/honeypot/consent **[C/P]** |
| Appointment system | **None** — "Book Appointment" is an Elementor popup trigger / phone link **[C]** |
| Analytics | No GA4/GTM detected **[P]**; none found in scripts **[C]** |
| Bot protection | Edge challenge ("Checking your browser…", HTTP 403) served to unattended HTTP clients; passes in a real browser after ~5 s **[C]** — consistent with a CDN/WAF in front (Cloudflare-style) **[A]** |
| Hosting | Breeze usually indicates Cloudways **[A/P]**; DNS/hosting not inspected |
| Languages | English; Hindi via GTranslate machine translation **[P]**; `lang="en"` only |
| Headers | `robots.txt` disallows `/wp-admin/` (allows `admin-ajax.php`), sitemap declared **[C]**; page `robots` meta `max-image-preview:large` **[C]** |
| Duplicated markup | 12 `<nav>` elements per page (desktop+mobile+popup duplicates) **[C]** |
| Images | 54 images on home, **51 without alt** **[C]**; service pages 27–34 images, ~90 % without alt **[C]** |

## 2. Page inventory (20 sitemap URLs — see `existing-url-inventory.csv`)
Working, content-bearing: Home, About Us, Contact Us, Case Details, Privacy Policy, and 8 service pages (Ear, Nose, Throat, Laser, Neck Cancer, Sialendoscopy, Audiometry, Cochlear Implant). **Blank (HTTP 200, empty body, no title/H1/canonical):** `/blog/`, `/tympanoplasty-in-lucknow/`, `/thyroidectomy-in-lucknow/`, `/can-ear-wax-cause-pain/`, `/is-sinus-curable-without-surgery/` **[C]**. Utility URLs: `/category/uncategorized/`, `/author/pankaj-ent/` (also blank).

## 3. Metadata & SEO state
* Titles are templated "`<Page> – pankajent.com`"; the **home title is just "pankajent.com"** **[C]**.
* **No meta description and no Open Graph/Twitter tags on any page** **[C]**.
* Canonical present on content pages (self-referencing) **[C]**.
* One H1 per service page; descriptive H1s ("Ear Surgery in Lucknow for Hearing Restoration and Infection Control") **[C]**; the home H1 is "Best ENT Hospital in Lucknow" **[C]**.
* JSON-LD (hand-coded): `Hospital` + `Organization`. Contains **self-served `aggregateRating` 3.9 / 386 reviews, keywords incl. "Best ENT Hospital in Lucknow", 24×7 opening hours, 20 areaServed entries incl. incorrect "City" types**, landline 0522-4010637, street "Manak Nagar Station Rd" **[C]** → to be replaced (misleading/unsupported markup; NMC 8.1(xii) risk).
* Sitemap lists the blank URLs (crawl-budget/soft-404 risk) **[C]**.

## 4. Content, compliance and consistency findings (all confirmed)
1. Superlatives & outcome claims: "Best ENT Hospital in Lucknow", "best … in Lucknow" (5 service pages), "best percentage of results of surgical procedures", "150+ 5 Star Reviews", counters (1,000+ happy patients, 30+ years, 5,000+ successful surgeries, 10K+). **[C/P]**
2. Six patient testimonials with names (Saumya Maurya, Shyam K Pandey, Medicus Conventus, Arbaz Khan, Jeet Lal, Kavita Sahi) — consent/NMC status unknown **[C]**.
3. Experience conflict: "over 30 years" (home) vs "over 25 years" (all service pages) **[C]**.
4. Address conflict: footer/contact "56-C, SETH Ghannumal Road, Singar Nagar, near 200 m from Puran Nagar chauraha Alambagh" vs home/JSON-LD "56-C, Manak Nagar Station Rd, Puran Nagar, Singar Nagar, Alambagh" **[C]**; typo "Luckow" in footer **[C]**.
5. Phone: home +91-8604832357; service pages add 0522-4010637 **[C]**.
6. "NABH Accredited" badge shown while certificate validity ended 31 May 2026 **[P]**.
7. Hindi line claims Ayushman covers "all kinds of illnesses" **[C]** (over-broad).
8. 12 insurer logos with no names; "View All Empanelments" → `#` **[C]**.
9. Throat Surgery page embeds unrelated blocks (oral cavity cancer, CBCT, HBOT, "Audio Logical Assessment" with hearing-aid text) **[C]**.
10. Privacy Policy = WordPress default sample text (comments/cookies/embeds) **[C]**.
11. Footer credit "Marketed & Designed by CODEWEBER"; X and LinkedIn links go to `x.com/` and `linkedin.com/` roots **[C]**.
12. Service pages state "24×7 Emergency ENT Care in Lucknow" and "Transparent and Clearly Explained Pricing" (no fee displayed) **[C]**.
13. Home hero Hindi line: "हमारे यहाँ आयुष्मान योजना के अंतर्गत सभी प्रकार की बीमारियों का इलाज किया जाता है।" **[C]**.

## 5. UX findings
* Desktop: text-led hero (no real hospital photograph in the first screen), orange/teal "Lato" styling inconsistent with the logo's blue-teal; large empty regions.
* Mobile (375 px): logo + NABH logo + call icon + hamburger; no Book action; GTranslate "EN" widget and WhatsApp bubble overlap content **[C/P]**.
* Videos: 6 MP4s embedded from `/wp-content/uploads/2026/…` (vertigo, speech, 123.mp4 …) loaded as plain video blocks **[C]**.
* Contact page: address, phone, email, form; no embedded map (Maps link only) **[C]**.

## 6. Security/privacy observations (public evidence only)
* Contact form collects name/phone/email/message without consent notice **[C]**.
* `wp-sitemap-users-1.xml` exposes the author slug `pankaj-ent` (user enumeration surface) **[C]**.
* No security headers/CSP assessment was performed on the live host.

## 7. What was *not* assessed
No admin, hosting, DNS, Search Console, analytics or server-log access. Elementor Pro licence status unknown. Backups/uptime unknown. Indexed-URL count in Google not queried (no Search Console); the sitemap is treated as the index proxy.
