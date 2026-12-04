# Specialities page: medical image relevance audit

Revision 2, 4 December 2026.

**Scope**
- `/specialities/` in English and Hindi (`/hi/specialities/`).
- The 4 department panels, which are also the department page banners.
- The 18 service cards (6 ear, 6 nose, 4 throat, 2 head & neck) and each service's detail page.

**Status: awaiting approval.** Nothing is committed or deployed, and the production migration has not been run.

## What changed from revision 1
- **Correction.** Revision 1's summary said 9 cards showed icons but named 10. The correct figure was **10**: Nose Surgery, Allergy Clinic, ENT Endoscopy, Sinus Surgery, Rhinoplasty, Throat Surgery, Laser Surgery, Voice Clinic, Speech Therapy and Head & Neck Surgery.
- **Now 4 of 18 cards show icons:** Rhinoplasty, Laser Surgery, Speech Therapy and Head & Neck Surgery. The other 6 now use openly licensed reference photographs.
- **Ear Surgery and Sialendoscopy still show the hospital's own photos,** labelled until the hospital approves them.
- **Cochlear Implant, Paediatric ENT and Snoring** were also changed. Their old stock pictures had no documented licence, or were a generic consultation.
- **The Head & Neck panel no longer shows an empty operating theatre.** It shows its icon, because the only candidate photo was removed as a suspected AI or copied-stock image (see D4).

## Sources reviewed
- **November 2026 shoot (`pr data/new`):** 97 camera JPGs, 59 iPhone HEICs, and 45 iPhone videos (one frame from each).
- **Old-website archive (`pr data/pankajent/assets`, `images`, `media-pack`):** about 250 images and 19 videos, frames checked.
  - The only procedure footage is low resolution (speech therapy 476 px portrait; endoscopy 848×426, intra-operative), graphic, or watermarked (`oral.mp4`, clideo.com). None is usable on a card.
  - `assets/licensed-stock` is empty.
- **Not used:**
  - the CBCT room (unconfirmed service, and banned by the compliance test)
  - dental chairs (DSC_4381–4385)
  - cosmetic-clinic posters
  - empty operation theatre frames
  - generic desk consultations
- **Licensed references:** Wikimedia Commons (each checked for camera EXIF and upload history), through its official API, keeping each file's licence, author and source page. Openverse was also searched.
  - Rejected: graphic intra-operative images (open rhinoplasty, neck dissection, thyroidectomy, excised tonsils), images carrying another clinic's branding (KTP laser before/after), and historical black-and-white photos.
  - No AI-generated images are used.

## Labelling and credits
- **"Representative image" / "प्रतीकात्मक चित्र" label.** Every licensed reference photo carries it on cards, department panels, banners and article figures. Hospital photos awaiting procedure confirmation carry it too.
- **Credit line.** Pages that show licensed photos end with a small "Representative image credits (not taken at the hospital)" / "प्रतीकात्मक चित्र श्रेय (अस्पताल के नहीं)" line. It gives the title, author and licence, with links. CC BY / BY-SA require this attribution.
- **Licence metadata** is stored in `src/content/media-manifest.json` (`kind: "licensed"`, `credit`).
- **Import.** Images are brought in by `scripts/import-licensed-photos.mjs` and resized to WebP at 480, 828, 1200 and 1920 px, never upscaled. Endoscopic views are padded with black to 2:1 so the scope circle is not cut. No pixels are otherwise altered.

## Final mapping

**Status key**
- **Visually confirmed:** the photo clearly shows the stated service. This is not a clinical sign-off.
- **Pending approval:** a hospital photo whose procedure the hospital must confirm.
- **Licensed reference:** accurate per the source's own description and visual check; labelled and credited.
- **Icon:** no accurate, non-graphic photo found.

### Department panels (Specialities page and department page banner)

| # | Speciality | Previous image | Issue | Final image | Medical relevance | Status |
|---|---|---|---|---|---|---|
| D1 | Ear, Hearing & Balance | photo-head-light-exam (live) | Live and repository differed | photo-ent-examination.webp | Otoscopic ear examination (DSC_4340) | Hospital original, visually confirmed |
| D2 | Nose & Sinus | photo-endoscopy-unit | Same endoscopy tower as the Throat panel | photo-allergy-exam.webp | Nasal examination with LED headlight (DSC_4362) | Hospital original, visually confirmed |
| D3 | Throat, Voice & Speech | photo-consultation-room | Generic desk consultation | photo-voice-clinic.webp | Stroboscopy/endoscopy tower with "Voice … Surgery" signage (DSC_4371) | Hospital original, visually confirmed |
| D4 | Head & Neck | photo-operation-theatre | Empty operation theatre | Icon | A licensed neck-examination photo was tried and **removed**: uploaded 17 Nov 2026 by a new account, so it may be AI-generated or copied stock | Photo requested (real neck examination at the hospital) |

### Service cards

| # | Service | Previous image (card) | Issue | Final image (card) | Medical relevance | Status |
|---|---|---|---|---|---|---|
| 1 | Ear Surgery | ot-microscope-surgery | Procedure not confirmed; near-duplicate banner frame | ot-microscope-surgery.webp | Hospital surgeons at an operating microscope, consistent with ear microsurgery | **Pending hospital approval** |
| 2 | Audiometry | photo-audiometer | — | photo-audiometer.webp | Audiometer in sound-treated booth | Hospital original, visually confirmed |
| 3 | Cochlear Implant | illus-cochlear-adult | Stock picture, licence undocumented | lic-cochlear-implant-processor.webp | Cochlear implant sound processor worn by a child | Licensed reference, CC BY-SA 4.0 |
| 4 | Vertigo Clinic | photo-vertigo-clinic | — | photo-vertigo-clinic.webp | VNG eye-tracking display | Hospital original, visually confirmed |
| 5 | Hearing Aids | photo-hearing-aid-fitting | — | photo-hearing-aid-fitting.webp | Behind-the-ear hearing aid fitted | Hospital original, visually confirmed |
| 6 | Paediatric ENT | illus-ent-exam-child | Stock picture, licence undocumented | lic-child-ear-examination.webp | Child's ear examined with an otoscope | Licensed reference, public domain (US Navy) |
| 7 | Nose Surgery | photo-ot-ready (live) | Empty operation theatre | lic-septoplasty-surgery.webp | Septoplasty and turbinate reduction in progress (Naval Medical Center San Diego) | Licensed reference, public domain (US Navy) |
| 8 | Allergy Clinic | photo-allergy-exam | Photo now on the Nose panel; not an allergy test | lic-allergy-skin-prick-test.webp | Skin prick allergy test on the forearm | Licensed reference, public domain (NIH) |
| 9 | ENT Endoscopy | photo-endoscopy-tower | Same tower as the Throat panel | lic-nasal-endoscopy-view.webp | Endoscopic view inside the nasal cavity (choanal polyp) | Licensed reference, CC BY 4.0 (Michael Hawke MD) |
| 10 | Sinusitis & Sinus Surgery | photo-ot-close | Empty operation theatre | lic-middle-meatus-polyp.webp | Endoscopic view of a middle-meatus polyp, a common indication for FESS | Licensed reference, CC BY-SA 4.0 |
| 11 | Rhinoplasty | photo-operation-theatre (live) | Empty operation theatre | Icon | Only graphic intra-operative photos, or a surgeon close-up that is not nose-specific, are available | Photo requested |
| 12 | Snoring & Sleep Apnea | photo-consultation | Generic consultation | lic-sleep-study.webp | Polysomnography sensors fitted on a patient | Licensed reference, CC BY-SA 4.0 |
| 13 | Throat Surgery | ot-throat-surgery | No throat procedure visible; letterboxed strip | lic-tonsillectomy-surgery.webp | Surgical team performing a tonsillectomy (black and white, as published) | Licensed reference, public domain (USAF) |
| 14 | Laser Surgery | photo-ot-lights | Empty operation theatre | Icon | Hospital laser-unit photo is 396 px; licensed options are skin laser or branded | Photo requested |
| 15 | Voice Clinic | photo-voice-clinic | Same tower as the Throat panel | lic-vocal-fold-laryngoscopy.webp | Laryngoscopic view of the vocal folds | Licensed reference, CC BY-SA 3.0 |
| 16 | Speech Therapy | photo-hearing-aid-counselling | Wrong service (hearing-aid counselling); banner was unlabelled stock | Icon | Hospital's own speech video is 476 px; no licensed photo found | Photo requested |
| 17 | Head & Neck Surgery | ot-head-neck-surgery | Microscope suggests ear or laryngeal surgery, not neck surgery | Icon | Licensed options are graphic | Photo requested; hospital to identify what ot-head-neck-surgery shows |
| 18 | Sialendoscopy | sialendoscopy-procedure | Procedure not confirmed; soft focus | sialendoscopy-procedure.webp | Intra-oral salivary-duct approach | **Pending hospital approval** |

### Treatment page banners
- **Allergy Clinic, ENT Endoscopy and Voice Clinic** keep the hospital's own photo as the page banner (photo-allergy-exam, photo-endoscopy-unit, photo-voice-clinic). Their licensed photo appears as the labelled article figure.
- **All other services** use the same image for banner and card.
- **The 4 icon services** show the existing banner artwork.

### Specialities page team banner
**Not changed.** No higher-resolution full-body original exists.
- `surgical-team-crop` is 744×612 (full length).
- The only larger version, `surgical-team` / `3462-about-us-banner-1`, is 1920×762 and cut at the waist.
- In the banner's frame (about 1.5:1 on desktop, 16:10 on mobile), that wider file would cut off the outer team members.

**Request:** the original camera file of this team photo.

## For hospital approval
1. **ot-microscope-surgery (Ear Surgery):** confirm it shows an ear operation.
2. **sialendoscopy-procedure:** confirm it shows sialendoscopy, and send a sharper frame if possible.
3. **ot-head-neck-surgery and ot-throat-surgery:** what do they show? Neither is published now.
4. **Head & Neck panel:** send a real photo of a neck examination at the hospital.
5. **Consent:** for identifiable patients and staff in hospital photos; see `docs/photo-shoot-content.md`.

## Photos the hospital is asked to supply
Landscape, at least 1600 px wide:
- rhinoplasty
- laser unit in use
- speech-therapy session
- head & neck surgery (draped, no visible blood)
- original team photo file

Also welcome, to replace licensed references with your own photos:
- skin-prick test
- sleep study
- nasal and laryngeal endoscopy screens
- tonsillectomy
- child consultation

## Outside this page's scope
The Speech Therapy & AVT **facility** tile (facilities table) still uses `illus-ent-exam-child`, a stock picture with no documented licence. It appears on the Voice Clinic and Speech Therapy pages.

## Verification
Done locally:
- 18 cards and 4 panels captured at 1440 px and 390 px, in English and Hindi: 88 captures, all images loaded, no console errors.
- The label appears on exactly 11 images: 9 licensed cards and 2 hospital photos pending approval (Ear Surgery, Sialendoscopy).
- Every licensed image has camera EXIF data from an older, verifiable upload, except `lic-middle-meatus-polyp` (no EXIF; an endoscope still from 2021).
- Credits shown with licence links on the Specialities, department and treatment pages.
- Typecheck clean; 93/93 tests pass.

Preview boards (local, git-ignored): `research/image-audit/specialities-cards-{en,hi}-{desktop,mobile}.png`.
