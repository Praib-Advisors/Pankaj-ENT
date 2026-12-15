-- Dec 2026: pictures that were still icon placeholders, now using photos already on the website.
-- Only fills empty picture fields; nothing that staff have set is changed.
UPDATE facilities SET image = '/media/lic-cpap-machine.webp' WHERE slug = 'sleep-lab' AND (image IS NULL OR image = '');
UPDATE equipment SET image = '/media/ot-wide.webp' WHERE slug = 'coblator' AND (image IS NULL OR image = '');
