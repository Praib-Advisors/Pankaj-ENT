# Client requirements & approvals pending

Nothing below can be invented by the developer. Each item states **what is blocked**, **who provides it**, and **where it goes**. Status of every item: ⏳ open.

**Update 11 Dec 2026:** the client confirmed the pending requirements (except Google Reviews API activation). Done: A4 (24×7 emergency + ambulance), B2 for the Privacy Notice and Terms, the dental treatments, and the five medical facilities. **Values still needed** for A1 (one street address), A2 (OPD timings), A5 (renewed NABH certificate), the patient count, the dental specialist and equipment, and the Google review content: see `docs/website-update-dec-2026.md` §10.3.

## A. Facts to confirm in writing (blocks publishing the related content)
| # | Item | Why it matters | Where it goes |
|---|---|---|---|
| A1 | **One official address** (Manak Nagar Station Rd vs Seth Ghannumal Road) + exact Google Business Profile listing | two conflicting addresses published today; NAP consistency for SEO | Admin → Settings → `hospital` |
| A2 | **OPD days/timings** (per doctor, sessions, Sundays/holidays) and whether session-request or timed slots | public pages show "to be confirmed"; drives booking availability | Admin → Doctor schedules + Settings `opd_hours` (mark verified) |
| A3 | **Consultation fee** (₹800 appears only in the brief), follow-up fee, who may change it | no source on site/PDFs | Settings `consultation_fee_paise` / doctor fee |
| A4 | **Emergency wording**: is 24×7 emergency ENT care approved? ambulance hours? | site/JSON-LD claim 24×7 but PDF-A lists it as an open decision | Settings `emergency` |
| A5 | **Renewed NABH certificate** (number, validity, scope) + permission to show the badge/logo | current certificate expired 31 May 2026 | Settings `accreditation` → `display=true` |
| A6 | **Doctor list** with SMC/NMR registration numbers, qualifications, languages, experience (one figure), approved photographs; status of **Dr. Ayush Agrawal** (photos supplied, no details) | NMC 3.2 Expl. IV; PDF-B profile fields | Admin → Doctors |
| A7 | **Insurer/TPA empanelment list** (names, type, cashless Y/N) and **PM-JAY** status/packages | 12 logos supplied without names (identified from artwork, unconfirmed) | Admin → Insurers & TPAs (publish) |
| A8 | **Equipment make/model confirmation** (8 items transcribed from Case Details incl. likely typos) | accuracy of equipment pages | Admin → Equipment (`Confirmed`) |
| A9 | Whether **thyroidectomy**, **facial cosmetic**, **oral cavity**, **rhinoplasty** are offered and should have pages | blank/listed-only on live site | new treatment pages |
| A10 | **Founding year / hospital history**, bed count, number of OTs, awards | none documented → "Our Journey" shows only documented milestones | About content |
| A11 | **Director's message**, **Vision statement**, values wording | not supplied | Settings `director_message`; About |
| A12 | **Hospital ownership of Elementor Pro/WordPress, hosting, DNS/Cloudflare access** | needed for cut-over and redirects | deployment |

## B. Approvals
| # | Item |
|---|---|
| B1 | **Clinical review** of all treatment/clinic pages, symptom-finder rules, anatomy text, hearing questionnaire, articles (named reviewer + date recorded in CMS). Pages display "review pending" until then |
| B2 | **Legal review** of Privacy Notice, Terms, Cancellation Policy, Patient Consent Information (currently marked *Draft*); DPDP/NMC gap analysis; notice version string |
| B3 | **Hindi review** of UI strings and the patient pages (reviewer name/date); decide scope of Hindi clinical text |
| B4 | **Testimonials**: consent forms + NMC 8.1(xi)/3.2 Expl. V decision (module is off) |
| B5 | **Photographs**: confirm rights/consent for all supplied images (incl. surgical-team photo and patients visible in videos/photos); decide on the stock/representative images inherited from the old site (they are captioned "Representative image") |
| B6 | **Logo**: only a 239×62 px raster logo was supplied → provide **SVG/high-resolution** logo (PWA icons are upscaled from a 73×62 mark) |
| B7 | Footer credit (CODEWEBER) removal / new credit |
| B8 | Staff list, roles, who receives reception emails/alerts |

## C. Third-party accounts & credentials (blocks the related feature; features are OFF and say "unavailable" until then)
| # | Provider | Needed |
|---|---|---|
| C1 | Cloudflare (Workers, D1, R2) — hospital-owned account, billing approval | staging + production resources |
| C2 | **MSG91 or approved SMS provider** — DLT entity/sender/templates | SMS notifications + patient OTP |
| C3 | **Resend** (or SMTP) — verified domain | email |
| C4 | **Meta WhatsApp Business** — verified business, phone number, approved templates, opt-in policy | WhatsApp automation |
| C5 | **Razorpay** — live/test keys, **approved payment + refund policy**, GST handling | online consultation payment |
| C6 | **Cloudflare Turnstile** site/secret | spam protection |
| C7 | **Google**: hospital-owned account for Search Console, GA4 (consent mechanism first), Business Profile, Maps API key (optional) | |
| C8 | **AI provider** + privacy framework/DPA | LLM assistant (offline assistant works without it) |
| C9 | **HIS/HMIS** vendor/API details (if any), ABHA/ABDM scope | not implemented (outside PDF-B scope) |
| C10 | Approved **report-management workflow** (HIS integration or secure file process) | patient report access — **not built** |

## D. Decisions
D1 Booking mode (session request vs timed slots) · D2 advance-booking window (default 30 days) and same-day notice (120 min) · D3 cancellation cut-off (120 min) · D4 whether OPD tokens are used daily · D5 data-retention periods (default 180 days) · D6 who gets admin vs manager vs reception roles · D7 staff 2FA approach (Cloudflare Access recommended) · D8 keep `/hi/` clinical pages English-with-notice or commission reviewed translations · D9 GTranslate decision (removed in this build) · D10 staging domain.

## E. Content to be written by clinicians (placeholders exist as drafts)
Articles: "Can ear wax cause pain?", "Is sinus curable without surgery?", "What is tympanoplasty / recovery", "Everyday voice care"; plus any hearing-care, post-operative and insurance FAQs they want published.
