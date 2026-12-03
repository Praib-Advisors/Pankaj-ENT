-- Cards and banners that showed low-resolution pictures or an icon now use related photo-shoot pictures (Dec 2026).
-- Each card on the Specialities page gets its own picture.
UPDATE treatments SET hero_image = '/media/photo-ot-ready.webp', card_image = '/media/photo-ot-ready.webp', image_is_representative = 0 WHERE slug = 'nose-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/photo-ot-lights.webp', card_image = '/media/photo-ot-lights.webp', image_is_representative = 0 WHERE slug = 'laser-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/illus-cochlear-adult.webp', card_image = '/media/illus-cochlear-adult.webp', image_is_representative = 1 WHERE slug = 'cochlear-implant-surgery-in-lucknow';
UPDATE treatments SET hero_image = '/media/photo-vertigo-clinic.webp', card_image = '/media/photo-vertigo-clinic.webp', image_is_representative = 0 WHERE slug = 'vertigo-clinic';
UPDATE treatments SET hero_image = '/media/photo-voice-clinic.webp', card_image = '/media/photo-voice-clinic.webp', image_is_representative = 0 WHERE slug = 'voice-clinic';
UPDATE treatments SET hero_image = '/media/photo-allergy-exam.webp', card_image = '/media/photo-allergy-exam.webp', image_is_representative = 0 WHERE slug = 'allergy-clinic';
UPDATE treatments SET hero_image = '/media/photo-endoscopy-tower.webp', card_image = '/media/photo-endoscopy-tower.webp', image_is_representative = 0 WHERE slug = 'endoscopy';
UPDATE treatments SET hero_image = '/media/photo-ot-close.webp', card_image = '/media/photo-ot-close.webp', image_is_representative = 0 WHERE slug = 'sinus-surgery-in-lucknow';
UPDATE specialities SET image = '/media/photo-endoscopy-unit.webp' WHERE slug = 'nose-sinus';
UPDATE specialities SET image = '/media/photo-consultation-room.webp' WHERE slug = 'throat-voice-speech';
UPDATE equipment SET image = '/media/photo-endoscopy-tower.webp' WHERE slug = 'stroboscope';
