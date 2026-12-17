-- Dec 2026: illustrations for the Speech Therapy page and the Allergy Clinic article picture (AI-generated, alt text
-- says "Illustration"). The Allergy Clinic banner keeps the hospital's own photograph.
UPDATE treatments SET hero_image = '/media/illus-speech-therapy-session.webp', card_image = '/media/illus-speech-therapy-session.webp'
  WHERE slug = 'speech-therapy' AND hero_image = '/media/lic-speech-language-assessment.webp';
UPDATE treatments SET card_image = '/media/illus-allergy-skin-test.webp'
  WHERE slug = 'allergy-clinic' AND card_image = '/media/lic-allergy-skin-prick-test.webp';
