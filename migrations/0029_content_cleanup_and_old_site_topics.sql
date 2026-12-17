-- Dec 2026 final content pass.
-- 1. Editorial notes removed from public text. Procedures that the hospital has not confirmed are no longer listed
--    under "Available …"; the section is simply "Treatment approaches", so no availability is claimed.
UPDATE treatments SET body_json = REPLACE(REPLACE(body_json,
    ' This is general information; please ask the hospital about availability.', ''),
    ' यह सामान्य जानकारी है; यह सुविधा मिलती है या नहीं, अस्पताल से पूछें।', '')
  WHERE instr(body_json, 'general information; please ask the hospital about availability') > 0
     OR instr(body_json, 'यह सामान्य जानकारी है; यह सुविधा मिलती है या नहीं') > 0;
UPDATE treatments SET body_json = REPLACE(body_json, '"heading":"Available treatment approaches"', '"heading":"Treatment approaches"')
  WHERE instr(body_json, '"heading":"Available treatment approaches"') > 0;

-- Doctor profile: the HBOT clinic is stated as a separate clinic, without an editorial remark.
UPDATE doctors SET profile_json = REPLACE(REPLACE(profile_json,
    'Director, Lucknow HBOT Clinic (a separate facility; HBOT is not presented as a Pankaj ENT Hospital service)', 'Director, Lucknow HBOT Clinic (a separate clinic)'),
    'डायरेक्टर, लखनऊ HBOT क्लिनिक (अलग जगह; HBOT को पंकज ईएनटी अस्पताल की सेवा के रूप में नहीं बताया गया है)', 'डायरेक्टर, लखनऊ HBOT क्लिनिक (अलग क्लिनिक)')
  WHERE slug = 'dr-pankaj-srivastava';

-- 2. Topics from the hospital's old website pages that were still missing (wording without guarantees or outcomes).
UPDATE treatments SET body_json = json_insert(json_insert(body_json,
  '$.sections[#]', json('{"type":"list","heading":"If an ear problem is left untreated","intro":"Long-standing ear infections and eardrum holes are best assessed early. Without treatment they can lead to:","items":["Discharge and infections that keep coming back","Hearing that gradually becomes worse","Damage to the small hearing bones","Rarely, spread of infection to nearby areas, which needs urgent care"]}')),
  '$.sectionsHi[#]', json('{"type":"list","heading":"कान की तकलीफ़ का इलाज न हो तो","intro":"कान का पुराना इन्फ़ेक्शन या पर्दे का छेद जल्दी दिखाना बेहतर है। इलाज न होने पर ये हो सकता है:","items":["कान बहना और इन्फ़ेक्शन बार-बार होना","सुनने की ताकत धीरे-धीरे कम होना","सुनने वाली छोटी हड्डियों को नुकसान","कभी-कभी इन्फ़ेक्शन का आसपास फैलना, जिसमें तुरंत इलाज चाहिए"]}'))
WHERE slug = 'ear-surgery-in-lucknow' AND instr(body_json, 'If an ear problem is left untreated') = 0;

UPDATE treatments SET body_json = json_insert(json_insert(body_json,
  '$.sections[#]', json('{"type":"steps","heading":"How the hearing test is done","items":[{"title":"Consultation and ear examination","text":"The ear is checked first for wax, infection or fluid, which can affect the result."},{"title":"Testing in the sound-treated booth","text":"You listen to tones or words through headphones and respond each time you hear them."},{"title":"Audiogram","text":"The results are recorded on an audiogram, which the doctor explains along with the next steps."}]}')),
  '$.sectionsHi[#]', json('{"type":"steps","heading":"सुनने की जाँच कैसे होती है","items":[{"title":"डॉक्टर से मिलना और कान की जाँच","text":"पहले कान में मैल, इन्फ़ेक्शन या पानी देखा जाता है, क्योंकि इनसे नतीजे पर असर पड़ सकता है।"},{"title":"साउंड-प्रूफ़ बूथ में टेस्ट","text":"आप हेडफ़ोन से आवाज़ें या शब्द सुनते हैं और हर बार सुनाई देने पर इशारा करते हैं।"},{"title":"ऑडियोग्राम","text":"नतीजे ऑडियोग्राम पर दर्ज होते हैं, जिसे डॉक्टर आगे क्या करना है उसके साथ समझाते हैं।"}]}'))
WHERE slug = 'audiometry-in-lucknow' AND instr(body_json, 'How the hearing test is done') = 0;

UPDATE treatments SET body_json = json_insert(json_insert(body_json,
  '$.sections[#]', json('{"type":"steps","heading":"How throat surgery works","items":[{"title":"Evaluation","text":"Throat examination and endoscopy show the cause and where the problem is."},{"title":"Planning","text":"The doctor explains whether surgery is needed, the procedure, its risks, recovery and cost."},{"title":"Procedure","text":"Usually done under general anaesthesia in the operation theatre."},{"title":"Recovery and follow-up","text":"Soft food, fluids and voice rest as advised, with follow-up visits to check healing."}]}')),
  '$.sectionsHi[#]', json('{"type":"steps","heading":"गले की सर्जरी कैसे होती है","items":[{"title":"जाँच","text":"गले की जाँच और एंडोस्कोपी से तकलीफ़ की वजह और जगह पता चलती है।"},{"title":"प्लानिंग","text":"डॉक्टर बताते हैं कि सर्जरी ज़रूरी है या नहीं, कैसे होगी, जोखिम, ठीक होने का समय और खर्च।"},{"title":"ऑपरेशन","text":"आमतौर पर ऑपरेशन थिएटर में बेहोश करके (जनरल एनेस्थीसिया) किया जाता है।"},{"title":"ठीक होना और फ़ॉलो-अप","text":"सलाह के अनुसार नरम खाना, पानी और आवाज़ को आराम; ठीक होने की जाँच के लिए दोबारा दिखाना।"}]}'))
WHERE slug = 'throat-surgery-in-lucknow' AND instr(body_json, 'How throat surgery works') = 0;

UPDATE treatments SET body_json = json_insert(json_insert(body_json,
  '$.sections[#]', json('{"type":"steps","heading":"How nose surgery works","items":[{"title":"Evaluation","text":"Nasal endoscopy, and a CT scan when advised, show the cause of the blockage."},{"title":"Planning","text":"The doctor explains whether medicines or surgery suit you, the procedure, risks, recovery and cost."},{"title":"Procedure","text":"Most nose and sinus operations are done through the nostrils with an endoscope, under anaesthesia."},{"title":"Recovery and follow-up","text":"Saline rinses and medicines as advised, no forceful nose blowing at first, and follow-up visits to check healing."}]}')),
  '$.sectionsHi[#]', json('{"type":"steps","heading":"नाक की सर्जरी कैसे होती है","items":[{"title":"जाँच","text":"नाक की एंडोस्कोपी और ज़रूरत हो तो सीटी स्कैन से रुकावट की वजह पता चलती है।"},{"title":"प्लानिंग","text":"डॉक्टर बताते हैं कि दवा ठीक रहेगी या सर्जरी, ऑपरेशन कैसे होगा, जोखिम, ठीक होने का समय और खर्च।"},{"title":"ऑपरेशन","text":"नाक और साइनस के ज़्यादातर ऑपरेशन एंडोस्कोप से नाक के रास्ते, एनेस्थीसिया देकर किए जाते हैं।"},{"title":"ठीक होना और फ़ॉलो-अप","text":"सलाह के अनुसार सलाइन से नाक धोना और दवाएँ, शुरू में ज़ोर से नाक न छिनकना, और ठीक होने की जाँच के लिए दोबारा दिखाना।"}]}'))
WHERE slug = 'nose-surgery-in-lucknow' AND instr(body_json, 'How nose surgery works') = 0;

-- 3. Hindi review: simpler wording in the new voice FAQ.
UPDATE faqs SET answer_hi = REPLACE(answer_hi, 'स्वर-यंत्र (वॉयस बॉक्स) में जलन होकर', 'गले के वॉयस बॉक्स (आवाज़ बनाने वाले हिस्से) में जलन होकर')
  WHERE id = 'faq-voice-clinic-3';
