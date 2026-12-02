# Hospital knowledge base

Every claim is tagged with its source. **Priority used:** (1) client-approved documents — *none supplied beyond the PDFs*; (2) local PDFs / supplied assets; (3) official site pankajent.com (crawled 25 Nov 2026); (4) other sources — *none used*.

Source keys: **PDF-A** = INTERNAL research checklist · **PDF-B** = PRAIB proposal · **WEB:/path** = pankajent.com page · **ASSET** = client asset folder · Status: ✅ verified (multiple consistent sources) · 🟡 single source / needs hospital confirmation · ❌ conflict or unverified (not published).

## 1. Identity
| Fact | Value | Source | Status |
|---|---|---|---|
| Name | Pankaj ENT Hospital (Hindi: पंकज नाक, कान एवं गला अस्पताल) | WEB:/ , ASSET logo, signage photos | ✅ |
| Legal/accrediting entity | Pankaj ENT Clinic Private Limited (as listed by NABH) | PDF-A p.1 #3; signage "PANKAJ ENT CLINIC PVT. LTD." (ASSET hospital-entrance) | 🟡 |
| Establishment year / history | **Not documented** in any source | — | ❌ (not published; "Our Journey" shows only documented milestones) |
| Director / founder | Dr. Pankaj Srivastava, M.B.B.S., M.S. (ENT), Director, Senior Consultant ENT & Head and Neck Surgeon | WEB:/about-us/, WEB:/ , JSON-LD `founder` | ✅ |
| Surname spelling | "Srivastava" (about/home) vs "Shrivastava" (testimonial) | PDF-A #6 | 🟡 hospital to confirm; build uses **Srivastava** |

## 2. Contact & location
| Fact | Value | Source | Status |
|---|---|---|---|
| Mobile / WhatsApp | +91 86048 32357 (tel:+918604832357, wa.me/918604832357) | WEB:/ links, footer, brief | ✅ |
| Landline | 0522-4010637 | WEB service pages ("Call … or 0522 4010637"), JSON-LD | 🟡 (appears on service pages, not home header) |
| Email | info@pankajent.com | WEB:/ , /contact-us/, brief | ✅ |
| Address | 56-C, Singar Nagar, Alambagh, Lucknow, Uttar Pradesh 226005 (near 200 m from Puran Nagar chauraha) | WEB:/ (Manak Nagar Station Rd), WEB:/contact-us/ (Seth Ghannumal Road), brief | 🟡 **two street names published**; only common parts shown |
| Map | https://maps.app.goo.gl/R5QhmUrmXgFtfi856 ; geo 26.8080041, 80.8964313 | WEB:/ , JSON-LD | ✅ |
| Social | facebook.com/pankajent ; instagram.com/drpankajsrivastavaentlucknow | WEB footer, JSON-LD `sameAs` | ✅ (X/LinkedIn links point to root domains → omitted) |
| OPD timings | **Not published** anywhere | — | ❌ shown as "to be confirmed" |
| Consultation fee | Brief states ₹800; **not found** on pankajent.com or PDFs | brief only | ❌ not published; DEV-only seed uses ₹800 |
| 24×7 emergency | Site/JSON-LD claim "24×7 emergency ENT"; PDF-A open decision #9: approval pending | WEB, PDF-A | ❌ not shown as 24×7 |
| Ambulance | Listed ("Ambulance Services Available"), photo shows ambulance outside; NABH scope includes Ambulance | WEB:/ , ASSET, PDF-A #3 | 🟡 listed; availability hours unconfirmed |
| Cashless / insurance | "empanelled with a wide range of insurance companies and TPAs" | WEB:/case-details/ | ✅ statement; 🟡 names unconfirmed |
| Ayushman Bharat | Logo + Hindi line "all kinds of illnesses treated under Ayushman" | WEB:/ | ❌ over-broad (PDF-A #11); not published as stated |

## 3. Accreditation
NABH SHCO cert **SHCO-2023-0826**, valid **1 Jun 2023 – 31 May 2026**, scope Anesthesiology, Otorhinolaryngology, Audiometry, Dispensary, Speech & Language Therapy, Ambulance (PDF-A #3). **Expired as of today (25 Nov 2026).** NABH logo file is in ASSET but is **not displayed**; stored in settings (`accreditation`) with `display=false`.

## 4. Doctors
| Doctor | Verified data | Source | Status |
|---|---|---|---|
| **Dr. Pankaj Srivastava** | M.B.B.S., M.S. (ENT) King George's Medical College (KGMC), Lucknow; CPMT (UP) rank 27 (per site); 4 silver + 1 gold medal (MBBS); Best Postgraduate Student of the Year 1997; Chief Resident ENT; >100 national/international workshops & conferences; established UP's first comprehensive hearing & vertigo clinic; introduced cochlear-implant programme in a private setup in UP (site claims); national workshops on cochlear implants & sialendoscopy; 12 papers presented, >30 articles published (site claims); AOI Lucknow Secretary 2014 → Vice President; member AOI, IMA, Cochlear Implant Group of India, Neuro-Equilibriometric Society of India; free rural OPDs/awareness camps; Director of Lucknow HBOT Clinic (separate). International training: cochlear implant — Würzburg; laser ENT — Seoul; micro-ear — Singapore, House Ear Institute USA, Zurich; digital hearing aid — Copenhagen | WEB:/about-us/ | ✅ identity/qualifications; 🟡 "first/only/…" and publication counts are self-reported claims, shown attributed |
| Experience figure | "over 30 years" (home) vs "over 25 years" (service pages) | WEB | ❌ **not published**; MS year (1997) shown instead |
| Medical registration (SMR/NMR) no. | Not available | PDF-A/B require it | ❌ "To be confirmed by the hospital" |
| OPD days/timings | Not available | — | ❌ |
| **Dr. Ayush Agrawal** | Photographs only in ASSET (`479-dr-ayush`, `2786…`); **no role/qualification published anywhere** | ASSET | ❌ kept as **draft** (hidden) |

## 5. Services (confirmed inventory)
Only these are presented (PDF-A p.3): **Ear Surgery** (CSOM, perforated eardrum, mastoid, tympanoplasty, mastoidectomy, ossiculoplasty, TORP/PORP, stapedectomy, myringotomy/grommet, ear cosmetic), **Nose Surgery** (septoplasty, FESS, polypectomy; rhinoplasty listed on site), **Throat Surgery** (tonsillectomy, microlaryngeal, laryngeal), **Laser Surgery** (laser microlaryngeal, throat lesions, nasal), **Head & Neck Cancer Surgery** (FNAC/imaging work-up, selective/modified radical neck dissection, tumour removal, excision biopsy), **Sialendoscopy** (diagnostic, therapeutic, combined), **Audiometry** (PTA, speech, impedance, BERA, OAE; free-field per Case Details), **Cochlear Implant** (unilateral/bilateral/SSD; wireless 2.4 GHz Bluetooth processors listed on home), plus clinics/units: **Vertigo Clinic, Voice Clinic, Digital & Mobile-friendly Hearing Aids / hearing-aid shop, Speech Therapy + AVT, Allergy Clinic, Endoscopy unit, Medical Store, Facial cosmetic unit (listed, no page), Oral cavity (listed on home/throat page — not given a page)**. Tympanoplasty and Thyroidectomy (blank URLs) are folded into Ear Surgery / Head & Neck with 301s; *thyroidectomy availability to be confirmed*.
**Excluded:** HBOT, CBCT (separate clinic / unconfirmed — PDF-A #13).

## 6. Diagnostics & equipment (WEB:/case-details/ — "Operation theatre equipped with")
GE latest anaesthesia station · L&T multi-para monitors · Carl Zeiss "sensara" operating microscopes with multiple display unit · STORZ TOPLINE endoscopic system with monitor + "Spykar" HD camera system · Medtronic microdebrider (sinus surgery) · STORZ stroboscope · "System Coblator" units · LOKTAL radiofrequency CO₂ laser with micromanipulator. Diagnostics: PTA, impedance, free-field audiometry, OAE, BERA, newborn hearing assessment, complete vertigo work-up; Speech Therapist + Auditory Verbal Trainer. *Model names transcribed as published (incl. typos "Zeis", "Spykar", "micromanupulator" corrected only in capitalisation) — hospital must confirm every item; each is marked `hospital_confirmed = false`.*

## 7. Infrastructure & capacity
Building: multi-storey glass/ACP façade in Singar Nagar, ambulance bay, Hindi signage, ENT procedure room, OT, waiting area, sound-treated audiometry booth, vertigo clinic room (ASSET photos). **Bed capacity, number of OTs, ICU: not documented → not published.**

## 8. Other
Awards: only the doctor's "Best Postgraduate Student 1997". Publications: counts only (claims). Hospital statistics (patients/surgeries): **removed** (PDF-A #4). Testimonials on live site: 6 names with text — **not reused** (PDF-A #4; need consent + NMC review). Insurers: 12 logos without names — identified from the logo artwork (Alankit, Ericson TPA, UnitedHealthcare-Parekh, Chola MS, Cigna TTK, IFFCO-Tokio, E-Meditek, Reliance General, Bajaj Allianz, ICICI Lombard, PM-JAY, one unidentified green "V") and stored as **draft** until the hospital confirms in writing.

## 9. Business requirements captured
From the PDFs: request-only booking with reference + statuses New/Contacted/Confirmed/Rescheduled/Closed; reception-only role; retention 180 days; Hindi key pages; sticky mobile bar; information assistant; insurance desk content; doctor profile with SMR/NMR; OPD timetable single source; claims clean-up; redirects. From the brief: the broader platform (slot engine, tokens, portal, WhatsApp/AI/payments, CMS, RBAC, PWA).
