# Specialities page: medical image relevance audit

Revision 3, 4 December 2026.

**Scope**
- `/specialities/` in English and Hindi.
- The 4 department panels, which are also the department page banners.
- The 18 service cards and their detail pages.

**Status: awaiting approval.** Nothing is committed or deployed, and the production migration has not been run.

## Decisions in this revision
- **Image priority.** First, November 2026 hospital photos. Next, pictures from the hospital's previous website (`pr data/pankajent/assets/originals`). Last, public-domain or CC0 reference photos.
- **No labels or credits on the site.** The "Representative image" label and the credits line were removed at the hospital's request. Only images that need no attribution are used (public domain, CC0), alongside the hospital's own pictures. All CC BY / CC BY-SA images were removed, because their licences require a visible credit.
- **No placeholders.** All 18 cards and all 4 panels show a photo.
- **AI image removed.** A neck-examination photo uploaded to Commons on 17 Nov 2026 was removed as a suspected AI-generated or copied-stock image. No AI-generated images are used.
- **Nothing unrelated.** No empty operating theatres, dental equipment, CBCT or unrelated surgery.
- **Corrected count.** Revision 1's summary miscounted its icon cards (said 9, listed 10).

## Final mapping

**Status key**
- **Visually confirmed:** the hospital photo clearly shows the service.
- **Pending:** a hospital photo whose procedure the hospital must confirm.
- **Previous website:** a picture the hospital already published on its old site.
- **Public domain / CC0:** a reference photo, accurate per its source.

### Department panels (also the department page banners)

| # | Speciality | Previous image | Issue | Final image | Medical relevance | Status |
|---|---|---|---|---|---|---|
| D1 | Ear, Hearing & Balance | photo-head-light-exam (live) | Live and repository differed | photo-ent-examination.webp | Otoscopic ear examination (DSC_4340) | Hospital photo, visually confirmed |
| D2 | Nose & Sinus | photo-endoscopy-unit | Same tower as other cards | photo-allergy-exam.webp | Nasal examination with LED headlight (DSC_4362) | Hospital photo, visually confirmed |
| D3 | Throat, Voice & Speech | photo-consultation-room | Generic desk consultation | web-throat-examination.webp | ENT throat examination (old site 2263) | Previous website |
| D4 | Head & Neck | photo-operation-theatre | Empty operating theatre | web-neck-examination.webp | Doctor examining a patient's neck (old site 2439) | Previous website |

### Service cards

| # | Service | Previous image | Issue | Final image | Medical relevance | Status |
|---|---|---|---|---|---|---|
| 1 | Ear Surgery | ot-microscope-surgery | Procedure not confirmed | ot-microscope-surgery.webp | Hospital surgeons at an operating microscope | **Pending hospital approval** |
| 2 | Audiometry | photo-audiometer | — | photo-audiometer.webp | Audiometer in sound booth | Hospital photo, visually confirmed |
| 3 | Cochlear Implant | illus-cochlear-adult | — | illus-cochlear-adult.webp | Cochlear implant processor | Previous website |
| 4 | Vertigo Clinic | photo-vertigo-clinic | — | photo-vertigo-clinic.webp | VNG eye-tracking screen | Hospital photo, visually confirmed |
| 5 | Hearing Aids | photo-hearing-aid-fitting | — | photo-hearing-aid-fitting.webp | BTE hearing aid fitted | Hospital photo, visually confirmed |
| 6 | Paediatric ENT | illus-ent-exam-child | — | illus-ent-exam-child.webp | Child ENT examination | Previous website |
| 7 | Nose Surgery | photo-ot-ready | Empty operating theatre | lic-septoplasty-surgery.webp | Septoplasty and turbinate reduction (Naval Medical Center San Diego) | Public domain (US Navy) |
| 8 | Allergy Clinic | photo-allergy-exam | Photo moved to Nose panel | lic-allergy-skin-prick-test.webp | Skin prick allergy test | Public domain (NIH) |
| 9 | ENT Endoscopy | photo-endoscopy-tower | Duplicate frame | photo-endoscopy-unit.webp | ENT endoscopy unit with chair (DSC_4372) | Hospital photo, visually confirmed |
| 10 | Sinusitis & Sinus Surgery | photo-ot-close | Empty operating theatre | web-sinus-pain.webp | Sinus pain, the symptom (old site 3743) | Previous website |
| 11 | Rhinoplasty | photo-operation-theatre (live) | Empty operating theatre | web-rhinoplasty-consultation.webp | Nose marked for rhinoplasty (old site 2198) | Previous website |
| 12 | Snoring & Sleep Apnea | photo-consultation | Generic consultation | lic-cpap-machine.webp | CPAP machine and mask | CC0 |
| 13 | Throat Surgery | ot-throat-surgery | No throat procedure visible | lic-tonsillectomy-surgery.webp | Tonsillectomy team (black and white, as published) | Public domain (USAF) |
| 14 | Laser Surgery | photo-ot-lights | Empty operating theatre | web-laser-unit-ot.webp | The hospital's surgical laser unit in its OT (old site 3431) | Hospital picture, previous website |
| 15 | Voice Clinic | photo-voice-clinic | — | photo-voice-clinic.webp | Stroboscopy tower with "Voice" signage (DSC_4371) | Hospital photo, visually confirmed |
| 16 | Speech Therapy | photo-hearing-aid-counselling | Wrong service | lic-speech-language-assessment.webp | Speech-language pathologist doing a picture-book assessment | Public domain (USAF) |
| 17 | Head & Neck Surgery | ot-head-neck-surgery | Procedure not confirmed | ot-head-neck-surgery.webp | Hospital surgeons at an operating microscope (old site "neck treatment") | **Pending hospital approval** |
| 18 | Sialendoscopy | sialendoscopy-procedure | Procedure not confirmed | sialendoscopy-procedure.webp | Intra-oral salivary-duct approach | **Pending hospital approval** |

**Known compromise:** cards 9 (ENT Endoscopy, DSC_4372) and 15 (Voice Clinic, DSC_4371) are two different photos of the same endoscopy tower. No other usable endoscopy or voice photo was found:
- the hospital's endoscopy video is blurred, intra-operative footage;
- the clean endoscopic and laryngoscopic views on Commons need credits.

**Treatment page banners:** Allergy Clinic keeps the hospital photo `photo-allergy-exam` as its banner. Every other page uses its card image.

**Team banner:** not changed. The full-body team photo exists only at 744 px, and the 1920 px version is cut at the waist. Request the original camera file.

## For hospital approval
1. Confirm what `ot-microscope-surgery`, `ot-head-neck-surgery` and `sialendoscopy-procedure` show.
2. Confirm the previous-website stock pictures (cochlear, child exam, rhinoplasty, sinus, throat exam, neck exam) were licensed for the hospital's site. They come from the old website, and their licence files are not in the project.
3. Consent for identifiable people in hospital photos; see `docs/photo-shoot-content.md`.
4. Photos to replace references with your own: speech-therapy session, sleep study / CPAP, tonsillectomy, septoplasty, skin-prick test, endoscopy screen, and the original team photo file.

## Records (not shown on the site)
Source, licence and author for every reference photo are stored in `src/content/media-manifest.json`. Re-import with `scripts/import-licensed-photos.mjs`.

## Verification
Done locally:
- 18 cards and 4 panels at 1440 px and 390 px, English and Hindi: 88 captures, all images loaded, no console errors.
- No "Representative" or credit text anywhere on the page.
- Typecheck clean; 93/93 tests pass.

Preview boards (local, git-ignored): `research/image-audit/specialities-cards-{en,hi}-{desktop,mobile}.png`.
