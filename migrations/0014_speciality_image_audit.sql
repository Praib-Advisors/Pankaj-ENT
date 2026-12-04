-- Medical image relevance audit of the Specialities page, department panels/banners and treatment pages (Dec 2026).
-- Findings and sources: docs/speciality-image-audit.md. Values are set explicitly because the live database had drifted.
-- Image priority: November 2026 hospital photos; then pictures from the hospital's previous website; then public-domain /
-- CC0 reference photos (no attribution required: the site shows no image labels or credits). No empty operating theatres,
-- dental equipment, CBCT or AI-generated images. image_is_representative = 1 marks an image that is not a confirmed
-- photo of this hospital's own procedure (used for alt text and the admin view only).
-- card_image feeds the Specialities and department pages; hero_image feeds the treatment page banner.

UPDATE specialities SET image = '/media/photo-ent-examination.webp' WHERE id = 'spec-ear-hearing-balance';
UPDATE specialities SET image = '/media/photo-allergy-exam.webp' WHERE id = 'spec-nose-sinus';
UPDATE specialities SET image = '/media/web-throat-examination.webp' WHERE id = 'spec-throat-voice-speech';
UPDATE specialities SET image = '/media/web-neck-examination.webp' WHERE id = 'spec-head-neck';

UPDATE treatments SET hero_image = '/media/ot-microscope-surgery.webp', card_image = '/media/ot-microscope-surgery.webp', image_is_representative = 1 WHERE id = 'trt-ear-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/photo-audiometer.webp', card_image = '/media/photo-audiometer.webp', image_is_representative = 0 WHERE id = 'trt-audiometry-in-lucknow';
UPDATE treatments SET hero_image = '/media/illus-cochlear-adult.webp', card_image = '/media/illus-cochlear-adult.webp', image_is_representative = 1 WHERE id = 'trt-cochlear-implant-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/photo-vertigo-clinic.webp', card_image = '/media/photo-vertigo-clinic.webp', image_is_representative = 0 WHERE id = 'trt-vertigo-clinic';
UPDATE treatments SET hero_image = '/media/photo-hearing-aid-fitting.webp', card_image = '/media/photo-hearing-aid-fitting.webp', image_is_representative = 0 WHERE id = 'trt-hearing-aids';
UPDATE treatments SET hero_image = '/media/illus-ent-exam-child.webp', card_image = '/media/illus-ent-exam-child.webp', image_is_representative = 1 WHERE id = 'trt-paediatric-ent-in-lucknow';
UPDATE treatments SET hero_image = '/media/lic-septoplasty-surgery.webp', card_image = '/media/lic-septoplasty-surgery.webp', image_is_representative = 1 WHERE id = 'trt-nose-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/photo-allergy-exam.webp', card_image = '/media/lic-allergy-skin-prick-test.webp', image_is_representative = 0 WHERE id = 'trt-allergy-clinic';
UPDATE treatments SET hero_image = '/media/photo-endoscopy-unit.webp', card_image = '/media/photo-endoscopy-unit.webp', image_is_representative = 0 WHERE id = 'trt-endoscopy';
UPDATE treatments SET hero_image = '/media/web-sinus-pain.webp', card_image = '/media/web-sinus-pain.webp', image_is_representative = 1 WHERE id = 'trt-sinus-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/web-rhinoplasty-consultation.webp', card_image = '/media/web-rhinoplasty-consultation.webp', image_is_representative = 1 WHERE id = 'trt-rhinoplasty-in-lucknow';
UPDATE treatments SET hero_image = '/media/lic-cpap-machine.webp', card_image = '/media/lic-cpap-machine.webp', image_is_representative = 1 WHERE id = 'trt-snoring-sleep-apnea-treatment-in-lucknow';
UPDATE treatments SET hero_image = '/media/lic-tonsillectomy-surgery.webp', card_image = '/media/lic-tonsillectomy-surgery.webp', image_is_representative = 1 WHERE id = 'trt-throat-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/web-laser-unit-ot.webp', card_image = '/media/web-laser-unit-ot.webp', image_is_representative = 0 WHERE id = 'trt-laser-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/photo-voice-clinic.webp', card_image = '/media/photo-voice-clinic.webp', image_is_representative = 0 WHERE id = 'trt-voice-clinic';
UPDATE treatments SET hero_image = '/media/lic-speech-language-assessment.webp', card_image = '/media/lic-speech-language-assessment.webp', image_is_representative = 1 WHERE id = 'trt-speech-therapy';
UPDATE treatments SET hero_image = '/media/ot-head-neck-surgery.webp', card_image = '/media/ot-head-neck-surgery.webp', image_is_representative = 1 WHERE id = 'trt-neck-cancer-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/sialendoscopy-procedure.webp', card_image = '/media/sialendoscopy-procedure.webp', image_is_representative = 1 WHERE id = 'trt-sialendoscopy-in-lucknow';
