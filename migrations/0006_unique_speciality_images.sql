-- Specialities page shows each photograph once: Throat, Voice & Speech gets a throat/voice image instead of the
-- generic operation-theatre photo, and cards that repeated a photo on the page get one of their own (Dec 2026).
UPDATE specialities SET image = '/media/illus-voice.webp' WHERE id = 'spec-throat-voice-speech';
UPDATE treatments SET card_image = '/media/endoscopy-system.webp', image_is_representative = 0 WHERE id = 'trt-voice-clinic';
UPDATE treatments SET card_image = '/media/ot-equipment.webp' WHERE id = 'trt-endoscopy';
UPDATE treatments SET card_image = '/media/photo-hearing-aid-counselling.webp', image_is_representative = 0 WHERE id = 'trt-speech-therapy';
UPDATE treatments SET card_image = '/media/photo-ent-examination.webp' WHERE id = 'trt-rhinoplasty-in-lucknow';
