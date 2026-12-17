-- Dec 2026: the client does not want black-and-white pictures anywhere on the website.
-- Throat Surgery used a black-and-white stock photograph; it now uses the client's vocal-cord illustration
-- (vocal-cord polyps are treated by throat surgery). The Voice Clinic goes back to its own stroboscopy photograph,
-- so the illustration is not repeated on two service pages.
UPDATE treatments SET hero_image = '/media/illus-vocal-cord-polyp.webp', card_image = '/media/illus-vocal-cord-polyp.webp'
  WHERE slug = 'throat-surgery-in-lucknow' AND hero_image = '/media/lic-tonsillectomy-surgery.webp';
UPDATE treatments SET card_image = '/media/photo-voice-clinic.webp'
  WHERE slug = 'voice-clinic' AND card_image = '/media/illus-vocal-cord-polyp.webp';
