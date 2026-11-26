# Existing feature inventory (pankajent.com) and what happened to each

Confirmed from the crawl unless marked [P] (PDF only). "Retained" = present in the new platform; "Improved" = retained with safer/better behaviour; "Removed" = deliberately not carried over (reason given).

| # | Existing feature | Evidence | Outcome in new platform |
|---|---|---|---|
| 1 | Top call bar + header with logo, NABH logo, phone, hamburger (mobile) | home, [P] #9 | **Improved** — IMCH-style top info bar + header card; NABH logo hidden until certificate renewed; Book + Call + sticky mobile action bar |
| 2 | Main menu: Home, About Us, Services, Case Details, Contact Us | home | **Improved** — grouped navigation (About, Specialities mega-menu, Doctors, Diagnostics, Patient Care, Gallery, Resources, Contact) |
| 3 | Hero "Best ENT Hospital in Lucknow" + NABH badge + chips (Emergency, Cashless, Ambulance, Ayushman line) | home | **Improved** — factual 4-slide hero with real photographs; superlative/24×7/Ayushman over-claims removed; truthful highlight tiles |
| 4 | "Welcome" intro listing Audiology, Speech Therapy, Medical Store, Endoscopy, Allergy clinic, Vertigo clinic, Hearing aid shop, Facial cosmetic unit | home | **Retained** (About section + clinics pages) |
| 5 | Services grid (8 treatments + Vertigo, Voice, Digital Hearing Aids, Mobile Hearing Aids, Speech Therapy, Oral Cavity, Wireless Cochlear Implant, Facial Cosmetic) | home | **Retained** as 14 service/clinic pages. Oral Cavity & Facial Cosmetic: listed on home but no source page → **not given pages** (PDF-A p.3); wireless cochlear details folded into Cochlear Implant page |
| 6 | 8 service pages (Ear, Nose, Throat, Laser, Neck Cancer, Sialendoscopy, Audiometry, Cochlear Implant) with FAQs & Dr. block | crawl | **Retained & preserved URLs**; rewritten structure (introduction, conditions, symptoms, evaluation, approaches, facilities, specialist, guidance, FAQs, CTA); claims neutralised |
| 7 | "Insurance & TPA Panel" with 12 unnamed logos | home | **Improved** — searchable directory (names, type, cashless), steps, document checklist, enquiry form; entries stay draft until written confirmation |
| 8 | Doctor section (single doctor card) + About profile | home, about | **Retained & expanded** — doctor listing + full profile page, OPD timetable, structured `Physician` data; registration no. placeholder |
| 9 | "Why Choose" counters 1,000+/30+/5,000+/10K+, "150+ 5-star reviews" | home | **Removed** — unverifiable outcome/review claims (NMC; PDF-A #4) |
| 10 | 6 patient testimonials carousel | home | **Removed** — consent/NMC review pending; replaced by consent-gated testimonial module (off) |
| 11 | Case Details: diagnostics + OT equipment list + insurance text | case-details | **Retained** → Facilities & Diagnostics with per-equipment detail (confirmation status shown) |
| 12 | Contact page: address, phone, email, Elementor form | contact | **Improved** — consent, honeypot/Turnstile, rate limit, optional email, map embed, WhatsApp, enquiry types |
| 13 | Click-to-Chat WhatsApp bubble | home [P] | **Retained** as Level-1 `wa.me` link + prefilled messages; floating button moved clear of content |
| 14 | GTranslate "EN" language widget | home [P] | **Replaced** — reviewed Hindi UI + `/hi/` routes; no machine translation of clinical text |
| 15 | Google Maps link | footer | **Retained** + embedded map on Contact |
| 16 | Facebook / Instagram links | footer | **Retained**; X/LinkedIn root-domain links **removed** |
| 17 | Six embedded MP4 clips (vertigo, speech, hearing aids, endoscopy, CSOM, intro) | home/service | **Retained** as click-to-load video (poster first); intro/OPD clip in gallery |
| 18 | Hand-coded Hospital JSON-LD | home | **Rewritten** — no rating/keywords/24×7; Hospital+MedicalClinic, Physician, MedicalWebPage, FAQPage, BreadcrumbList, Article |
| 19 | Elementor popup "Book Appointment" | home | **Replaced** by real booking engine |
| 20 | Blog (blank) + 2 posts (blank) | sitemap | **Replaced** by Health Education (CMS, review workflow) |
| 21 | Privacy Policy (WP default) | privacy-policy | **Replaced** by draft hospital-specific notice, consent, cancellation, terms |
| 22 | Footer credit "CODEWEBER" | footer | **Removed** pending agreement with hospital (PDF-A #14) |
| 23 | Ambulance / Emergency / Cashless icons | home | **Improved** — shown as truthful guidance tiles |
