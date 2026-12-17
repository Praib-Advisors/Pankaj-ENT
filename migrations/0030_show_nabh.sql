-- Dec 2026: the client asked for NABH to be highlighted. The record still lists certificate SHCO-2023-0826
-- (1 Jun 2023 – 31 May 2026); after that date the website label states the certificate years, so an expired
-- certificate is never presented as current. Update the dates here (admin settings) once the renewal arrives.
UPDATE website_settings SET value_json = json_remove(json_set(value_json, '$.display', json('true')), '$.note')
  WHERE key = 'accreditation';
