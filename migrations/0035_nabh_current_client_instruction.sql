-- 17 Dec 2026: the client confirmed again that NABH must be shown as current ("2023–present").
-- Recorded certificate dates are unchanged; replace them in admin settings with the renewed certificate.
UPDATE website_settings SET value_json = json_set(value_json, '$.show_as_current', json('true'))
  WHERE key = 'accreditation';
