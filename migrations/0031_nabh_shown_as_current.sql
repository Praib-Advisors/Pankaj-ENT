-- 17 Dec 2026: on the client's explicit instruction, NABH is shown as current ("2023–present").
-- The certificate on record (SHCO-2023-0826) lists validity to 31 May 2026 and the renewed certificate has not
-- been received; the recorded dates are left unchanged. Enter the renewed certificate number and dates in admin
-- settings when available, and set show_as_current to false.
UPDATE website_settings SET value_json = json_set(value_json, '$.show_as_current', json('true'))
  WHERE key = 'accreditation';
