-- Keeps the sections added in 0029 identical to src/content: wording without "best", the same Hindi as other pages
-- for the shared step titles, and "The operation" for the throat and nose step (the Hindi for "Procedure" is laser-specific).
UPDATE treatments SET body_json = REPLACE(body_json,
    'Long-standing ear infections and eardrum holes are best assessed early.', 'Long-standing ear infections and eardrum holes should be checked early.')
  WHERE slug = 'ear-surgery-in-lucknow';
UPDATE treatments SET body_json = REPLACE(REPLACE(REPLACE(body_json,
    '"title":"Procedure","text":"', '"title":"The operation","text":"'),
    '"title":"प्लानिंग"', '"title":"इलाज की योजना"'),
    '"title":"ठीक होना और फ़ॉलो-अप"', '"title":"ठीक होना और बाद की जाँच"')
  WHERE slug IN ('throat-surgery-in-lucknow', 'nose-surgery-in-lucknow');
