-- Rhinoplasty card: the split image (marked nose beside surgery) read as a before/after result picture. The client wants
-- no case or result details and photos that match the page, so the card uses the page's consultation photograph.
UPDATE treatments SET card_image = '/media/web-rhinoplasty-consultation.webp'
  WHERE slug = 'rhinoplasty-in-lucknow' AND card_image = '/media/illus-nose-procedure.webp';
