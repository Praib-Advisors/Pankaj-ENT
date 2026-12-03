-- Facility cards (Dec 2026): new photo-shoot pictures replace low-resolution stock images, and the three near-identical
-- building photos in "Patient support" are reduced to one (the ambulance photo stays).
UPDATE facilities SET image = '/media/photo-vertigo-clinic.webp' WHERE slug = 'vertigo-clinic';
UPDATE facilities SET image = '/media/photo-voice-clinic.webp' WHERE slug = 'voice-clinic';
UPDATE facilities SET image = '/media/photo-allergy-exam.webp' WHERE slug = 'allergy-clinic';
UPDATE facilities SET image = '/media/photo-tpa-desk.webp' WHERE slug = 'insurance-desk';
-- No photograph of the medical store exists yet: the card shows its icon until one is supplied.
UPDATE facilities SET image = NULL WHERE slug = 'medical-store';
