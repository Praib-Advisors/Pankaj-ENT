-- Dec 2026 final image audit: service pages get pictures that match the service.
-- Only the five illustrations supplied by the client are used (no pictures are taken from the old website).
-- Each update only replaces the exact picture being corrected, so anything staff have changed since is left alone.

-- Illustrations supplied by the client for the article picture (the banner keeps the hospital's own photograph).
-- Their alt text says "Illustration", so they are not presented as hospital patients or procedures.
UPDATE treatments SET card_image = '/media/illus-ear-surgery-prep.webp'
  WHERE slug = 'ear-surgery-in-lucknow' AND card_image = '/media/ot-microscope-surgery.webp';
UPDATE treatments SET card_image = '/media/illus-vocal-cord-polyp.webp'
  WHERE slug = 'voice-clinic' AND card_image = '/media/photo-voice-clinic.webp';
UPDATE treatments SET card_image = '/media/illus-parotid-surgery.webp'
  WHERE slug = 'neck-cancer-surgery-in-lucknow' AND card_image = '/media/ot-head-neck-surgery.webp';
UPDATE treatments SET card_image = '/media/illus-nose-procedure.webp'
  WHERE slug = 'rhinoplasty-in-lucknow' AND card_image = '/media/web-rhinoplasty-consultation.webp';
UPDATE treatments SET card_image = '/media/illus-child-hearing-aid.webp'
  WHERE slug = 'hearing-aids' AND card_image = '/media/photo-hearing-aid-fitting.webp';
