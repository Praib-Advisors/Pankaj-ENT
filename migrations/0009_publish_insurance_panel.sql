-- The hospital asked for the "Insurance & TPA Panel" of the previous pankajent.com to be shown on this website (Dec 2026).
UPDATE insurance_providers SET name = 'Cigna TTK Health Insurance' WHERE id = 'ins-7' AND name = 'ManipalCigna Health Insurance (Cigna TTK logo)';
UPDATE insurance_providers SET name = 'TPA partner' WHERE id = 'ins-12' AND name = 'Unidentified partner (green ''V'' logo)';
UPDATE insurance_providers
SET status = 'published',
  notes = 'Logo from the Insurance & TPA Panel on the previous pankajent.com; published at the hospital''s request (Dec 2026).'
WHERE id IN ('ins-1', 'ins-2', 'ins-3', 'ins-4', 'ins-5', 'ins-6', 'ins-7', 'ins-8', 'ins-9', 'ins-10', 'ins-11', 'ins-12') AND status = 'draft';
-- Same logo order as the previous website's panel.
UPDATE insurance_providers SET sort_order = CASE id
  WHEN 'ins-1' THEN 0 WHEN 'ins-2' THEN 1 WHEN 'ins-3' THEN 2 WHEN 'ins-12' THEN 3 WHEN 'ins-4' THEN 4 WHEN 'ins-6' THEN 5
  WHEN 'ins-7' THEN 6 WHEN 'ins-8' THEN 7 WHEN 'ins-5' THEN 8 WHEN 'ins-9' THEN 9 WHEN 'ins-10' THEN 10 ELSE 11 END
WHERE id IN ('ins-1', 'ins-2', 'ins-3', 'ins-4', 'ins-5', 'ins-6', 'ins-7', 'ins-8', 'ins-9', 'ins-10', 'ins-11', 'ins-12');
