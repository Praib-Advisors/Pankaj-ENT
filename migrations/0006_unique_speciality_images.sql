-- Specialities page shows each photograph once, each related to its service (Dec 2026):
-- Ear panel: otoscope ear examination; Throat, Voice & Speech: throat/voice image instead of the generic operation theatre;
-- Voice Clinic and Speech Therapy cards get their own photos instead of repeating others on the page.
UPDATE specialities SET image = '/media/photo-ent-examination.webp' WHERE id = 'spec-ear-hearing-balance';
UPDATE specialities SET image = '/media/illus-voice.webp' WHERE id = 'spec-throat-voice-speech';
UPDATE treatments SET card_image = '/media/endoscopy-system.webp', image_is_representative = 0 WHERE id = 'trt-voice-clinic';
UPDATE treatments SET card_image = '/media/ot-equipment.webp' WHERE id = 'trt-endoscopy';
UPDATE treatments SET card_image = '/media/photo-hearing-aid-counselling.webp', image_is_representative = 0 WHERE id = 'trt-speech-therapy';
