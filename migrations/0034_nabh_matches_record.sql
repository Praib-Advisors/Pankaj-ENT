-- Dec 2026 final brief: accreditation information must match the verified hospital record, with no unsupported claim.
-- The record lists NABH SHCO-2023-0826 valid 1 Jun 2023 – 31 May 2026, so NABH stays highlighted with its certificate
-- years. Enter the renewed certificate in admin settings when it is received; the badge then shows it as current.
UPDATE website_settings SET value_json = json_set(value_json, '$.show_as_current', json('false'))
  WHERE key = 'accreditation';
