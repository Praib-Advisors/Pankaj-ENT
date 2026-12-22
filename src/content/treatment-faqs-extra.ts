// Additional service-specific FAQs (22 Dec 2026), so every service page has at least six questions patients commonly ask about
// that service. Plain language, no medicine names or doses, no promised outcomes or prices. Added to the end of each page's list
// (database copy: migration 0045_service_faqs.sql).

export interface ExtraFaq { q: string; a: string; qHi: string; aHi: string; kw?: string }
const F = (q: string, a: string, qHi: string, aHi: string, kw?: string): ExtraFaq => ({ q, a, qHi, aHi, kw });

export const TREATMENT_EXTRA_FAQS: Record<string, ExtraFaq[]> = {
  "allergy-clinic": [
    F("What happens at the allergy clinic?", "The doctor asks about your symptoms and triggers, examines the nose, often with endoscopy, and advises allergy tests when they will help.", "एलर्जी क्लिनिक में क्या होता है?", "डॉक्टर आपके लक्षण और वजहें पूछते हैं, नाक की जाँच करते हैं, अक्सर एंडोस्कोपी से, और ज़रूरत हो तो एलर्जी जाँच की सलाह देते हैं।", "allergy clinic visit"),
    F("How can I reduce dust mite allergy at home?", "Wash bedding weekly in hot water, reduce soft toys and heavy curtains in the bedroom, and keep rooms dry and well aired.", "घर में धूल के कण की एलर्जी कैसे कम करें?", "चादर-तकिये हर हफ़्ते गर्म पानी में धोएँ, सोने के कमरे में मुलायम खिलौने और भारी पर्दे कम रखें, और कमरे सूखे और हवादार रखें।", "dust mite"),
    F("Can children be treated in the allergy clinic?", "Yes. Children with a blocked or runny nose, sneezing or snoring can be assessed and treated.", "क्या बच्चों का इलाज एलर्जी क्लिनिक में होता है?", "हाँ। नाक बंद या बहने, छींक या खर्राटे वाले बच्चों की जाँच और इलाज होता है।", "child allergy"),
  ],
  "rhinoplasty-in-lucknow": [
    F("What is the right age for rhinoplasty?", "Usually after the nose has finished growing, around 16 to 18 years. Earlier surgery may be advised for breathing problems or injury.", "राइनोप्लास्टी की सही उम्र क्या है?", "आमतौर पर नाक का बढ़ना पूरा होने के बाद, करीब 16 से 18 साल। साँस की दिक्कत या चोट में पहले भी सलाह दी जा सकती है।", "age"),
    F("Will there be a visible scar?", "Most of the work is done from inside the nose. Some techniques use a tiny cut under the nose tip, which usually heals well.", "क्या निशान दिखेगा?", "ज़्यादातर काम नाक के अंदर से होता है। कुछ तरीकों में नाक के सिरे के नीचे छोटा चीरा लगता है, जो आमतौर पर अच्छी तरह भर जाता है।", "scar"),
    F("When will I see the final result?", "Most swelling settles in a few weeks, but the final shape can take several months to a year to show.", "अंतिम नतीजा कब दिखेगा?", "ज़्यादातर सूजन कुछ हफ़्तों में उतर जाती है, पर अंतिम आकार दिखने में कई महीने से एक साल लग सकता है।", "result"),
  ],
  "audiometry-in-lucknow": [
    F("How should I prepare for a hearing test?", "Avoid loud noise for a day before the test, and tell the audiologist if you have a cold or ear discharge. No fasting is needed.", "सुनने की जाँच की तैयारी कैसे करें?", "जाँच से एक दिन पहले तेज़ शोर से बचें, और ज़ुकाम या कान बहने की बात ऑडियोलॉजिस्ट को बताएँ। खाली पेट आने की ज़रूरत नहीं।", "prepare"),
    F("How long does a hearing test take?", "A standard test takes about 20 to 40 minutes. Additional tests such as BERA take longer.", "सुनने की जाँच में कितना समय लगता है?", "आम जाँच में करीब 20 से 40 मिनट लगते हैं। BERA जैसी अतिरिक्त जाँच में ज़्यादा समय लगता है।", "duration"),
    F("Will I get the result the same day?", "Yes, the audiogram is usually explained after the test, and the ENT doctor advises the next steps.", "क्या नतीजा उसी दिन मिलेगा?", "हाँ, ऑडियोग्राम आमतौर पर जाँच के बाद समझाया जाता है, और ईएनटी डॉक्टर अगले कदम बताते हैं।", "report"),
  ],
  endoscopy: [
    F("How long does ENT endoscopy take?", "Most nasal or throat endoscopies take only a few minutes, and you can go home straight after.", "ईएनटी एंडोस्कोपी में कितना समय लगता है?", "ज़्यादातर नाक या गले की एंडोस्कोपी कुछ ही मिनट में हो जाती है, और आप तुरंत घर जा सकते हैं।", "duration"),
    F("Will I be given anaesthesia?", "Usually a numbing spray is enough. General anaesthesia is not needed for a routine examination.", "क्या बेहोश किया जाएगा?", "आमतौर पर सुन्न करने वाला स्प्रे काफ़ी है। सामान्य जाँच के लिए बेहोशी की ज़रूरत नहीं।", "anaesthesia"),
    F("What can endoscopy show?", "It shows the inside of the nose, sinus openings, adenoids, throat and voice box clearly, which helps the doctor find the cause of symptoms.", "एंडोस्कोपी से क्या पता चलता है?", "इससे नाक के अंदर, साइनस के मुहाने, एडेनॉइड, गला और वॉइस बॉक्स साफ़ दिखते हैं, जिससे डॉक्टर लक्षणों की वजह पता करते हैं।", "findings"),
  ],
  "hearing-aids": [
    F("Can I try a hearing aid before buying?", "Yes. A hearing aid trial lets you try a device in daily life before you decide.", "क्या ख़रीदने से पहले हियरिंग एड आज़मा सकते हैं?", "हाँ। हियरिंग एड ट्रायल से आप तय करने से पहले रोज़मर्रा में उपकरण आज़मा सकते हैं।", "trial"),
    F("How long does it take to get used to a hearing aid?", "Most people take a few weeks. Wearing it every day and follow-up programming help you adjust.", "हियरिंग एड की आदत में कितना समय लगता है?", "ज़्यादातर लोगों को कुछ हफ़्ते लगते हैं। रोज़ पहनना और फ़ॉलो-अप प्रोग्रामिंग ढलने में मदद करते हैं।", "adjust"),
    F("How do I look after my hearing aid?", "Keep it dry, clean it daily, remove it before bathing, and bring it for regular checks.", "हियरिंग एड का ध्यान कैसे रखें?", "इसे सूखा रखें, रोज़ साफ़ करें, नहाने से पहले निकालें, और नियमित जाँच के लिए लाएँ।", "care"),
  ],
  "paediatric-ent-in-lucknow": [
    F("My child snores every night. Is that normal?", "Regular loud snoring, especially with pauses in breathing or restless sleep, should be checked, as enlarged tonsils or adenoids are common causes.", "मेरा बच्चा हर रात खर्राटे लेता है। क्या यह सामान्य है?", "रोज़ ज़ोर से खर्राटे, खासकर साँस रुकने या बेचैन नींद के साथ, की जाँच करानी चाहिए, क्योंकि बढ़े टॉन्सिल या एडेनॉइड आम वजहें हैं।", "snoring child"),
    F("How often is too often for ear infections?", "Several ear infections within a few months, or fluid that stays behind the eardrum, should be assessed by an ENT doctor.", "कितनी बार कान का इन्फेक्शन ज़्यादा है?", "कुछ महीनों में कई बार कान का इन्फेक्शन, या पर्दे के पीछे पानी बना रहना, ईएनटी डॉक्टर को दिखाना चाहिए।", "ear infections child"),
    F("Are children examined differently from adults?", "Examinations are gentle and quick, with a parent present. Small endoscopes and child-friendly hearing tests are used.", "क्या बच्चों की जाँच बड़ों से अलग होती है?", "जाँच आराम से और जल्दी होती है, माता-पिता के साथ। छोटे एंडोस्कोप और बच्चों के लिए आसान सुनने की जाँच होती है।", "child examination"),
  ],
  "snoring-sleep-apnea-treatment-in-lucknow": [
    F("What are the signs of sleep apnoea?", "Loud snoring with pauses in breathing, gasping or choking at night, and sleepiness during the day.", "स्लीप एपनिया के संकेत क्या हैं?", "ज़ोर से खर्राटे के साथ साँस रुकना, रात में हाँफना या दम घुटना, और दिन में नींद आना।", "signs"),
    F("Can a blocked nose cause snoring?", "Yes. A deviated septum, enlarged turbinates or nasal allergy can make snoring worse, and treating the nose can help.", "क्या बंद नाक से खर्राटे होते हैं?", "हाँ। टेढ़ी नाक की हड्डी, बढ़े टरबिनेट या नाक की एलर्जी खर्राटे बढ़ा सकते हैं, और नाक का इलाज मदद करता है।", "nose"),
    F("What lifestyle changes help snoring?", "Losing weight, avoiding alcohol in the evening, stopping smoking and sleeping on the side help many people.", "जीवनशैली के कौन से बदलाव खर्राटों में मदद करते हैं?", "वज़न घटाना, शाम को शराब न लेना, धूम्रपान छोड़ना और करवट सोना कई लोगों की मदद करते हैं।", "lifestyle"),
  ],
  "speech-therapy": [
    F("Can adults have speech therapy?", "Yes. Adults are helped with voice problems, stammering, and speech or swallowing difficulties after illness or surgery.", "क्या बड़ों की स्पीच थेरेपी होती है?", "हाँ। बड़ों को आवाज़ की दिक्कत, हकलाने, और बीमारी या ऑपरेशन के बाद बोलने या निगलने की दिक्कत में मदद मिलती है।", "adults"),
    F("Is speech therapy useful after a cochlear implant?", "Yes. Auditory verbal therapy helps children and adults learn to use the new sound for listening and speaking.", "क्या कॉक्लियर इम्प्लांट के बाद स्पीच थेरेपी ज़रूरी है?", "हाँ। ऑडिटरी वर्बल थेरेपी बच्चों और बड़ों को नई आवाज़ से सुनना और बोलना सीखने में मदद करती है।", "cochlear"),
    F("What can parents do at home?", "Talk, read and play with your child every day, name objects, and follow the activities the therapist suggests.", "माता-पिता घर पर क्या कर सकते हैं?", "रोज़ बच्चे से बात करें, पढ़ें और खेलें, चीज़ों के नाम बताएँ, और थेरेपिस्ट के बताए अभ्यास कराएँ।", "home"),
  ],
  "vertigo-clinic": [
    F("Can vertigo be treated without medicines?", "Often, yes. BPPV is treated with repositioning manoeuvres, and balance exercises help many other types of dizziness.", "क्या बिना दवा के चक्कर का इलाज हो सकता है?", "अक्सर हाँ। BPPV का इलाज सिर की हरकतों (रिपोज़िशनिंग) से होता है, और बैलेंस व्यायाम दूसरे कई चक्करों में मदद करते हैं।", "without medicine"),
    F("How long does a vertigo assessment take?", "Allow about an hour for the consultation and tests. Bring someone with you if you feel unsteady.", "चक्कर की जाँच में कितना समय लगता है?", "परामर्श और जाँच के लिए करीब एक घंटा रखें। अस्थिर लगे तो किसी को साथ लाएँ।", "duration"),
    F("When is dizziness an emergency?", "Dizziness with weakness, numbness, slurred speech, double vision or a severe headache can be a stroke: call 112.", "चक्कर कब इमरजेंसी है?", "चक्कर के साथ कमज़ोरी, सुन्नपन, बोली लड़खड़ाना, दो-दो दिखना या तेज़ सिरदर्द स्ट्रोक हो सकता है: 112 पर कॉल करें।", "emergency"),
  ],
  "voice-clinic": [
    F("Who should visit the voice clinic?", "Anyone with hoarseness for more than three weeks, and people who use their voice at work, such as teachers, singers and speakers.", "वॉइस क्लिनिक में किसे आना चाहिए?", "तीन हफ़्ते से ज़्यादा आवाज़ बैठने वाले हर व्यक्ति को, और जो काम में आवाज़ का इस्तेमाल करते हैं, जैसे शिक्षक, गायक और वक्ता।", "who"),
    F("What is stroboscopy?", "A special light used with a camera to show the vocal cords vibrating in slow motion, which helps find small problems.", "स्ट्रोबोस्कोपी क्या है?", "कैमरे के साथ खास रोशनी, जिससे वोकल कॉर्ड का कंपन धीमी गति में दिखता है और छोटी दिक्कतें पता चलती हैं।", "stroboscopy"),
    F("How can I protect my voice?", "Drink water, avoid shouting and whispering, rest your voice when it is tired, and avoid smoking.", "अपनी आवाज़ की रक्षा कैसे करें?", "पानी पिएँ, चिल्लाने और फुसफुसाने से बचें, थकने पर आवाज़ को आराम दें, और धूम्रपान न करें।", "voice care"),
  ],
  "sialendoscopy-in-lucknow": [
    F("How long does sialendoscopy take?", "Usually 30 to 60 minutes, and most people go home the same day.", "सायलेंडोस्कोपी में कितना समय लगता है?", "आमतौर पर 30 से 60 मिनट, और ज़्यादातर लोग उसी दिन घर जाते हैं।", "duration"),
  ],
};
