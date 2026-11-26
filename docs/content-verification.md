# Content verification log

How each category of published content was verified, what was changed from the source, and what is still unverified. Companion to `hospital-knowledge-base.md`. Automated guard: `tests/integration/content-compliance.test.ts` (bans superlatives, 24×7/outcome/review claims, HBOT/CBCT, fabricated data; checks flags and seed contents).

## Verification matrix
| Content | Source | Verification performed | Changes from source | Still unverified |
|---|---|---|---|---|
| Hospital name, phone, email, social links | WEB, brief | two independent places (home + footer + schema); matches brief | — | landline 0522-4010637 only on service pages |
| Address | WEB (conflicting) | compared home vs contact vs schema | shows only shared parts | official street |
| 8 treatment pages | WEB service pages (full text crawled; accordion FAQ answers extracted from DOM) | content re-structured, **claims stripped**: "best", "24×7 emergency", "transparent pricing"-style marketing bullets, "Direct supervision…" promotional list, experience counts, outcome promises ("long-term relief", "predictable outcomes", "safe outcomes") softened to neutral wording; FAQ answers kept but risk statements balanced | rewritten wording (not copy-paste) | **clinical accuracy needs clinician sign-off** (pages show "review pending") |
| Vertigo / Voice / Hearing aids / Speech / Allergy / Endoscopy pages | homepage service blurbs, Case Details, PDF-B page descriptions | written *from those sources only* (no invented procedures/tests); each page says what the source states and defers specifics ("to be confirmed") | new pages | all specifics (tests offered, ages) to be confirmed |
| Audiometry hearing-level table | WEB audiometry page | copied thresholds (≤25/26-40/41-55/56-70/71-90/>90 dB HL) consistent with common classification | added "only a clinician can interpret" | — |
| Doctor profile | WEB about-us | every line traceable; self-reported superlatives ("first", counts) attributed to the website; experience years omitted | removed "over 25/30 years" | registration no., OPD, honorifics |
| Equipment (8) | WEB case-details | names transcribed; manufacturer fields from the text (GE, L&T, Carl Zeiss, KARL STORZ, Medtronic); descriptions are generic function statements (what such equipment does) | `hospital_confirmed=false` | exact models |
| Facilities | WEB home/case-details, PDF-A scope | statements limited to listed items | — | hours, capacity |
| Insurance copy | WEB case-details; PDF-A/B | cashless statement kept ("empanelled with a wide range…") | added mandatory disclaimers | list of insurers/PM-JAY |
| FAQs (12 general) | PDF-A/B, hospital facts | answers only restate verified facts or say "being confirmed" | — | fee/OPD answers deliberately non-specific |
| Symptom finder (14 concerns) | derived from service pages + general ENT triage knowledge | navigation only; red flags list; no diagnosis/medicine | — | **needs clinician review** |
| Anatomy (10 regions) | general anatomy | educational text; conditions list limited to services offered | — | clinician review |
| Hearing questionnaire (8 items) | generic everyday-listening items (not a validated instrument) | no score/diagnosis; audio screening disabled | — | clinician review |
| Mission/Approach/Values | WEB about-us | quoted/paraphrased | "Vision" not invented | vision |
| Legal pages | written for this project | plain-language drafts | bannered *Draft* | **legal approval** |
| Hindi UI strings | written for this project | consistent terminology (e.g. अपॉइंटमेंट, ओपीडी) | — | **native clinical-reviewer approval** |
| Patient guides (2 published) | PDF-A/B process + generic visit/insurance mechanics | non-clinical; disclaimers | — | hospital to confirm process details (e.g. token usage) |

## Conflicts found & resolution
| Conflict | Sources | Resolution |
|---|---|---|
| Experience 25+ vs 30+ years | WEB home vs service pages | not published |
| Address street name | WEB contact vs home | common parts only |
| Surname spelling | WEB | "Srivastava" used consistently; flagged |
| "NABH Accredited" vs expired certificate | WEB vs PDF-A | badge hidden; auto-hides after `valid_to` |
| Ayushman "all illnesses" | WEB vs PDF-A | generic guidance only |
| "24×7 emergency" | WEB vs PDF-A open decision | not claimed |
| ₹800 fee | brief only | not published; dev-only seed |
| Rating 3.9/386 | WEB JSON-LD | dropped |

## Removed on purpose (could not be verified / non-compliant)
Counters (1,000+/30+/5,000+/10K+), "150+ 5 Star Reviews", six named testimonials, "Best ENT Hospital in Lucknow" and all "best …" phrases, "Best percentage of results", HBOT/CBCT/oral-cavity blocks on Throat page, aggregateRating/keywords/24×7 in schema, X/LinkedIn root links, CODEWEBER credit.

## Images
* Real hospital photographs used for hero/about/facilities/gallery/equipment/doctor (ASSET). Faces preserved: the doctor's photo is used unaltered (resized only; `object-position: top` to avoid cutting the face).
* **Representative imagery** (already used on the old site; stock-like: nasal exam, ear anatomy, hearing-aid, cochlear processor on a child, speech-therapy still, voice) is displayed with the caption **"Representative image"** and flagged `is_representative`. No AI-generated imagery was created or used.
* Missing real photos needed (listed in `client-requirements-pending.md` B5): reception desk, patient room, consultation room, vertigo equipment close-ups, events.
