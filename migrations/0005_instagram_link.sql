-- Hospital's current Instagram profile (supplied by the hospital, Dec 2026).
UPDATE website_settings
SET value_json = json_set(value_json, '$.social.instagram', 'https://www.instagram.com/drpankajsrivastavaentlucknow/')
WHERE key = 'hospital';
