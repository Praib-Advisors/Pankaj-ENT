-- Dec 2026: seven more illustrations supplied by the client (watermark cropped off), each placed on its matching page.
-- Alt text identifies them as illustrations. Only the exact picture being replaced is changed.
UPDATE treatments SET hero_image = '/media/illus-sleep-study.webp', card_image = '/media/illus-sleep-study.webp'
  WHERE slug = 'snoring-sleep-apnea-treatment-in-lucknow' AND hero_image = '/media/lic-cpap-machine.webp';
UPDATE treatments SET hero_image = '/media/illus-child-ear-exam.webp', card_image = '/media/illus-child-ear-exam.webp'
  WHERE slug = 'paediatric-ent-in-lucknow' AND hero_image = '/media/illus-ent-exam-child.webp';
UPDATE treatments SET hero_image = '/media/illus-cochlear-implant-child.webp', card_image = '/media/illus-cochlear-implant-child.webp'
  WHERE slug = 'cochlear-implant-surgery-in-lucknow' AND hero_image = '/media/illus-cochlear-adult.webp';
UPDATE treatments SET hero_image = '/media/illus-sinus-ct.webp', card_image = '/media/illus-sinus-ct.webp'
  WHERE slug = 'sinus-surgery-in-lucknow' AND hero_image = '/media/web-sinus-pain.webp';
UPDATE treatments SET hero_image = '/media/illus-nasal-endoscopy.webp', card_image = '/media/illus-nasal-endoscopy.webp'
  WHERE slug = 'nose-surgery-in-lucknow' AND hero_image = '/media/lic-septoplasty-surgery.webp';
UPDATE facilities SET image = '/media/illus-sleep-study.webp' WHERE slug = 'sleep-lab' AND image = '/media/lic-cpap-machine.webp';
UPDATE facilities SET image = '/media/illus-ear-ct-testing.webp' WHERE slug = 'ear-ct-diagnostics' AND (image IS NULL OR image = '');
UPDATE facilities SET image = '/media/illus-ear-piercing.webp' WHERE slug = 'ear-nose-piercing' AND (image IS NULL OR image = '');
