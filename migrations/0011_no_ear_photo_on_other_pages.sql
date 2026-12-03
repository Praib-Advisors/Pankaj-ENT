-- The otoscope (ear examination) photograph belongs to ear pages only. On the live site it had been set as the
-- article picture of Rhinoplasty (Nose & Sinus). Any non-ear treatment using it now shows only its banner photo:
-- setting card_image to the banner image hides the article picture (a page never shows the same photo twice).
UPDATE treatments
SET card_image = hero_image
WHERE card_image = '/media/photo-ent-examination.webp'
  AND (speciality_id IS NULL OR speciality_id <> 'spec-ear-hearing-balance');

UPDATE treatments
SET hero_image = '/media/photo-head-light-exam.webp', card_image = CASE WHEN card_image = '/media/photo-ent-examination.webp' THEN '/media/photo-head-light-exam.webp' ELSE card_image END
WHERE hero_image = '/media/photo-ent-examination.webp'
  AND (speciality_id IS NULL OR speciality_id <> 'spec-ear-hearing-balance');
