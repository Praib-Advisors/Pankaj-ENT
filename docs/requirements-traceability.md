# Requirements traceability

Status legend — ✅ implemented **and verified** (automated test and/or browser check; see `testing-report.md`) · 🟡 implemented, partially verified or with a documented limitation · ⚙ implemented but **disabled/unavailable until configuration or approval** (state shown truthfully in the UI) · ⛔ not implemented (reason given) · 📄 documentation/process item.

Source of requirements: master brief (§ numbers), PDF-A/PDF-B (client business rules).

## Research & documentation (brief §2–4, §26, §28)
| Req | Status | Evidence |
|---|---|---|
| Inspect workspace recursively; preserve originals | ✅ | no code existed; originals untouched; assets copied (not moved) by `scripts/copy-assets.mjs` |
| Read both PDFs fully (text + rendering) | ✅ | `docs/pdf-analysis.md` (11 pages, 0 images/tables lost) |
| IMCH inspected in real browser; screenshots desktop/tablet/mobile; computed styles | ✅ | `research/imch/*`, `docs/reference-ui-audit.md`, `docs/design-tokens.md`, `docs/reference-component-mapping.md` |
| Pankaj ENT public audit (pages, sitemap, CMS, SEO, forms, links) | ✅ | `docs/current-website-audit.md`, `existing-feature-inventory.md`, `existing-url-inventory.csv`, `seo-migration-plan.md` |
| Knowledge base with sources & conflicts | ✅ | `hospital-knowledge-base.md`, `content-verification.md` |
| Visual QA report with browser comparison | ⛔ | final comparison and report not yet done |
| All 22 required documents | 🟡 | `docs/` + `README.md`; visual QA report and production-readiness review not yet written |

## Frontend (§5, §7–9, §19–22, §24)
| Req | Status | Evidence / note |
|---|---|---|
| IMCH-aligned palette, type, header, hero, spacing, buttons, animations | 🟡 | tokens measured from computed styles; final side-by-side comparison pending |
| No generic AI look; real photographs; no AI faces | ✅ | only supplied photographs; stock-like images flagged "Representative image" |
| Navigation structure (10 items, dropdowns/mega-menu, mobile nested menu) | ✅ | E2E: dropdown, drawer, Esc; desktop nav ≥1360px, drawer below |
| §8-01 Loader | ✅ | CSS auto-hide ≤1.4 s |
| §8-02 Top bar (phone/email/hours/emergency/language/announcements) | 🟡 | phone shown in header; hours = "call to confirm" (not verified); no 24×7 claim |
| §8-03 Header/sticky/mobile | ✅ | |
| §8-04 Hero slider 3–4 slides, controls, pause, mobile crop | ✅ | 4 slides; E2E controls |
| §8-05 Highlights (NABH, emergency, ambulance, insurance, Ayushman, ENT) | 🟡 | **NABH tile hidden** (certificate expired); emergency shown as guidance; counters omitted by rule |
| §8-06 About | ✅ | |
| §8-07 Specialities (cards, links all working) | ✅ | |
| §8-08 Smart symptom finder (rules, red flags, contact) | 🟡 | works; **rules await clinician review** |
| §8-09 Facilities & technology (+ dedicated equipment details) | 🟡 | 8 items from site; **models unconfirmed** |
| §8-10 Doctors (verified only; single-doctor showcase; filters) | ✅ | Dr. Ayush Agrawal kept draft; no filter UI (one doctor) |
| §8-11 Anatomy explorer (SVG, text alternative, educational) | 🟡 | original schematic SVGs (simple); clinician review pending |
| §8-12 Cochlear/hearing section | ✅ | enquiry via contact `?topic=hearing_care` |
| §8-13 Mission/Vision/Values tabs | 🟡 | Mission/Approach/Values; **no vision statement supplied** |
| §8-14 Insurance + Ayushman (logos, searchable directory, TPA, checklist, eligibility form) | 🟡 | all built; **insurer list unpublished until hospital confirms** → honest empty state |
| §8-15 Gallery (exterior, reception, rooms, equipment, OT, events, videos, lightbox, filters) | 🟡 | categories & lightbox ✅; **no real reception/patient-room/consultation-room photos supplied** |
| §8-16 Testimonials (text+video, consented only) | ⚙ | module exists, off, no content (NMC) |
| §8-17 Awareness & FAQs | 🟡 | 12 general + 50 treatment FAQs, 2 patient guides; 4 clinical drafts need authors |
| §8-18 Booking | ✅ | E2E end-to-end |
| §8-19 Contact & footer (address, phones, email, map, WhatsApp, emergency, links, policies, social) | ✅ | policies are drafts awaiting legal approval |
| §9 Internal pages complete (hospital overview, doctor profiles, services, diagnostics, infrastructure, equipment, insurance, Ayushman, patient info, booking, gallery, articles, FAQs, contact, legal) | ✅ | see `sitemap.md` |
| §9 Preserve indexed URLs / redirects | ✅ | E2E redirects; CSV inventory |
| §19 English + Hindi (switch, nav, home, booking, FAQs, assistant, Devanagari font, persistence, localized routes) | 🟡 | UI/key flows Hindi; **clinical bodies English with notice by design**; Hindi review pending |
| §20 Mobile 320…1920, no overflow, sticky quick actions | ✅ | E2E overflow tests at 320/360/390/430/768/1024/1280/1920 (+1440) |
| §21 PWA (manifest, icons, install, offline fallback, cache rules, update handling) | 🟡 | verified manifest/SW/offline page; install prompt & update toast not browser-automated; icons upscaled from small logo |
| §22 SEO (sitemap, robots, canonical, OG, schema, breadcrumbs, alt, hreflang) | ✅ | E2E + schema checks |
| §24 Performance/accessibility targets measured | ⛔ | Lighthouse not yet run |

## Backend & appointment system (§10–12, §18)
| Req | Status | Evidence |
|---|---|---|
| Full patient flow (speciality → doctor → date → slots from backend → details → review → consent → submit → reference → status → notifications) | ✅ | E2E; notifications ⚙ (providers) |
| 9 statuses + transitions + history | ✅ | integration tests |
| Doctor schedules, capacity, working days, holidays, blocks, overrides | ✅ | admin resources + availability tests |
| Reschedule / cancel (patient + staff), cut-off | ✅ | |
| Duplicate protection, idempotency, **atomic capacity** | ✅ | 6-way concurrent test, unique index, replay test |
| Booking lookup (reference + mobile), no other-patient exposure | ✅ | E2E: availability JSON has no PII; wrong mobile → 404 |
| Reception management, configurable fees, IST | ✅ | |
| §11 OPD tokens (check-in, per-doctor/date sequences, status, public board w/o PII, toggle) | ✅ | integration test; flag; **no wait-time estimate (no validated data)** |
| §12 Patient portal (history, upcoming, status, reschedule/cancel request, profile prefs) | ⚙ | built; sign-in needs SMS/OTP provider; reschedule links to status page; **mobile OTP only (no email OTP)**; **reports not implemented (by design)** |
| §18 All 40+ entities, constraints, indexes, migrations, seeds, no fake production data | ✅ | `database-schema.md`; seed compliance test |

## Advanced features (§13–16)
| Req | Status | Note |
|---|---|---|
| §13 Hearing questionnaire (no score/diagnosis, CTA); audio screening off | ✅ | audio screening **not implemented** (flag exists, kept off) |
| §14 WhatsApp Level 1 (links, prefilled) | ✅ | |
| §14 WhatsApp Level 2 (webhook verify, signature, idempotency, menus, status tracking, opt-in/out, templates) | ⚙ | implemented; **not exercised against Meta** (no credentials) |
| §15 Assistant EN/HI, grounded in FAQs, safe refusals, offline fallback, handoff | ✅ (offline) / ⚙ (LLM) | LLM path untested with a live provider |
| §16 Razorpay (order, server amount, verify, signed webhook, idempotency, history, refund status, failure recovery) | ⚙ | core logic unit-tested with stubbed provider; **no live API calls**; flag off |

## Admin (§17)
| Module | Status | Note |
|---|---|---|
| Dashboard (live stats, trends, workload, activity) | ✅ | |
| Appointment management (search/filter/confirm/cancel/reschedule/check-in/complete/notes/export) | ✅ | |
| Doctor management (profile, photo, fees, OPD, availability, status) | ✅ | qualifications row editor not exposed (single text + seeded rows) |
| Slot management (schedules, durations, capacity, holidays, leave, exceptions, overrides) | ✅ | |
| Patients & enquiries (callbacks, insurance enquiries, assignment, follow-up) | ✅ | no clinical records by design |
| Content: banners, specialities, treatments, equipment, facilities, FAQs, blogs, announcements, contact info | ✅ | |
| Content: about/mission/vision/highlights/hospital statistics | 🟡 | about/mission/highlights text lives in code (developer-edited); contact/hours in settings; statistics intentionally none |
| Media (upload, alt, optimisation, replace, usage, gallery categories) | 🟡 | video references only via seed/DB (no video upload form); images ✅ |
| Insurance, testimonials, SEO/redirects, notification templates & logs | ✅ | structured-data override stored, not rendered |
| Staff & roles (5 roles, explicit permissions) | ✅ | |
| Audit logs (auth, appointments, doctors, publication, permissions, settings, payments, sensitive views) | 🟡 | payment webhook events recorded in `webhook_events`, only verify-route payments audited |

## Security & privacy (§23)
All listed controls are implemented (see `security-and-privacy.md`); **gaps:** no staff 2FA, backups/secure-backup storage not configured, legal compliance not certified. 🟡

## External providers (§25) — ⚙ interfaces + docs for Cloudflare, MSG91, Resend, Meta, Razorpay, AI, Maps; analytics/Search Console and HIS integration **not installed**.

## Final acceptance (§30)
The criterion-by-criterion review is not yet written. Test results: `testing-report.md`; deployment checklist: section H of `deployment-data-sheet.md`.
