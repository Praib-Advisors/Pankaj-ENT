-- Public text no longer says OPD timings are "being confirmed"; it asks visitors to call for current timings (Dec 2026).
UPDATE website_settings
SET value_json = json_set(value_json,
  '$.en', 'Please call +91 86048 32357 for current OPD timings before visiting.',
  '$.hi', 'वर्तमान ओपीडी समय के लिए आने से पहले +91 86048 32357 पर कॉल करें।')
WHERE key = 'opd_hours';
UPDATE faqs SET
  answer = 'Please call +91 86048 32357 for current OPD timings before visiting.',
  answer_hi = 'वर्तमान ओपीडी समय के लिए आने से पहले +91 86048 32357 पर कॉल करें।'
WHERE id = 'faq-general-4';
