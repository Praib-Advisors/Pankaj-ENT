// Procedures and care listed on each department page beyond the individual service pages. Compiled on 21 Dec 2026 at the hospital's
// request ("all ENT services should be shown") from standard ENT scope as listed by ENT departments and by Lucknow ENT providers
// (ear surgery incl. tympanoplasty and ossiculoplasty, septoplasty and FESS, tonsil and adenoid surgery, microlaryngeal surgery,
// snoring and sleep surgery, thyroid and head and neck surgery, paediatric ENT), and the Director's documented practice areas
// (docs/hospital-knowledge-base.md). `page` links to the service page that explains it, where one exists.
// The hospital's clinical team should review this list; remove a line here to take a service off the site.

export interface EntProcedure { en: string; hi: string; page?: string }

export const ENT_PROCEDURES: Record<string, EntProcedure[]> = {
  "ear-hearing-balance": [
    { en: "Tympanoplasty (eardrum repair)", hi: "टिम्पैनोप्लास्टी (कान के पर्दे की मरम्मत)", page: "ear-surgery-in-lucknow" },
    { en: "Myringoplasty (closing a hole in the eardrum)", hi: "मिरिंगोप्लास्टी (पर्दे के छेद को बंद करना)", page: "ear-surgery-in-lucknow" },
    { en: "Mastoidectomy", hi: "मास्टॉयडेक्टॉमी", page: "ear-surgery-in-lucknow" },
    { en: "Ossiculoplasty (middle ear bone reconstruction)", hi: "ऑसिकुलोप्लास्टी (मध्य कान की हड्डियों का पुनर्निर्माण)", page: "ear-surgery-in-lucknow" },
    { en: "Ear ventilation tube (grommet) insertion", hi: "कान में ग्रोमेट (वेंटिलेशन ट्यूब) लगाना" },
    { en: "Earwax removal and ear cleaning", hi: "कान का मैल निकालना और कान की सफ़ाई" },
    { en: "Foreign body removal from the ear", hi: "कान में फँसी चीज़ निकालना", page: "patient-information/#emergency" },
    { en: "Otoplasty (ear reshaping)", hi: "ओटोप्लास्टी (कान का आकार सुधारना)", page: "rhinoplasty-in-lucknow" },
    { en: "Cochlear implant surgery and rehabilitation", hi: "कॉक्लियर इम्प्लांट सर्जरी और रिहैबिलिटेशन", page: "cochlear-implant-surgery-in-lucknow" },
    { en: "Tinnitus evaluation and management", hi: "टिनिटस (कान में आवाज़) की जाँच और देखभाल" },
    { en: "Vertigo evaluation and positional vertigo (BPPV) care", hi: "चक्कर की जाँच और BPPV की देखभाल", page: "vertigo-clinic" },
    { en: "Hearing tests, hearing aid trial and programming", hi: "सुनने की जाँच, हियरिंग एड ट्रायल और प्रोग्रामिंग", page: "audiometry-in-lucknow" },
  ],
  "nose-sinus": [
    { en: "Septoplasty (deviated nasal septum)", hi: "सेप्टोप्लास्टी (टेढ़ी नाक की हड्डी)", page: "nose-surgery-in-lucknow" },
    { en: "Functional endoscopic sinus surgery (FESS)", hi: "एंडोस्कोपिक साइनस सर्जरी (FESS)", page: "sinus-surgery-in-lucknow" },
    { en: "Nasal polyp removal (polypectomy)", hi: "नाक के पॉलिप निकालना", page: "sinus-surgery-in-lucknow" },
    { en: "Turbinate reduction", hi: "टरबिनेट रिडक्शन", page: "nose-surgery-in-lucknow" },
    { en: "Rhinoplasty (cosmetic and functional)", hi: "राइनोप्लास्टी (सुंदरता और साँस दोनों के लिए)", page: "rhinoplasty-in-lucknow" },
    { en: "Nasal fracture (broken nose) care", hi: "नाक की हड्डी टूटने का इलाज", page: "nose-surgery-in-lucknow" },
    { en: "Nosebleed (epistaxis) control", hi: "नकसीर रोकना और इलाज", page: "nose-surgery-in-lucknow" },
    { en: "Foreign body removal from the nose", hi: "नाक में फँसी चीज़ निकालना", page: "patient-information/#emergency" },
    { en: "Nasal and sinus endoscopy", hi: "नाक और साइनस की एंडोस्कोपी", page: "endoscopy" },
    { en: "Allergy evaluation and management", hi: "एलर्जी की जाँच और देखभाल", page: "allergy-clinic" },
    { en: "Snoring and sleep apnea evaluation", hi: "खर्राटों और स्लीप एपनिया की जाँच", page: "snoring-sleep-apnea-treatment-in-lucknow" },
  ],
  "throat-voice-speech": [
    { en: "Tonsillectomy (tonsil removal)", hi: "टॉन्सिलेक्टॉमी (टॉन्सिल निकालना)", page: "throat-surgery-in-lucknow" },
    { en: "Adenoidectomy (adenoid removal)", hi: "एडेनोइडेक्टॉमी (एडेनॉइड निकालना)", page: "throat-surgery-in-lucknow" },
    { en: "Microlaryngeal surgery (vocal cord surgery)", hi: "माइक्रोलैरिंगियल सर्जरी (वोकल कॉर्ड की सर्जरी)", page: "throat-surgery-in-lucknow" },
    { en: "Laser surgery of the throat and voice box", hi: "गले और वॉइस बॉक्स की लेज़र सर्जरी", page: "laser-surgery-in-lucknow" },
    { en: "Snoring and sleep apnea surgery", hi: "खर्राटों और स्लीप एपनिया की सर्जरी", page: "snoring-sleep-apnea-treatment-in-lucknow" },
    { en: "Voice clinic: hoarseness and vocal cord evaluation", hi: "वॉइस क्लिनिक: आवाज़ बैठना और वोकल कॉर्ड की जाँच", page: "voice-clinic" },
    { en: "Speech and swallowing therapy", hi: "स्पीच और निगलने की थेरेपी", page: "speech-therapy" },
    { en: "Sore throat, throat pain and acid reflux (LPR) evaluation", hi: "गले में दर्द और एसिड रिफ्लक्स (LPR) की जाँच" },
    { en: "Foreign body removal from the throat", hi: "गले में फँसी चीज़ निकालना", page: "patient-information/#emergency" },
    { en: "Tongue-tie care in children", hi: "बच्चों में जीभ बँधी होने (टंग-टाई) की देखभाल", page: "paediatric-ent-in-lucknow" },
    { en: "Laryngoscopy and throat endoscopy", hi: "लैरिंगोस्कोपी और गले की एंडोस्कोपी", page: "endoscopy" },
  ],
  "head-neck": [
    { en: "Neck lump evaluation (examination, FNAC, biopsy, imaging)", hi: "गर्दन की गाँठ की जाँच (जाँच, FNAC, बायोप्सी, इमेजिंग)", page: "neck-cancer-surgery-in-lucknow" },
    { en: "Thyroid surgery (thyroidectomy)", hi: "थायरॉयड की सर्जरी (थायरॉयडेक्टॉमी)", page: "neck-cancer-surgery-in-lucknow" },
    { en: "Head and neck cancer surgery and neck dissection", hi: "सिर-गर्दन के कैंसर की सर्जरी और नेक डिसेक्शन", page: "neck-cancer-surgery-in-lucknow" },
    { en: "Mouth and throat growth evaluation and biopsy", hi: "मुँह और गले की गाँठ की जाँच और बायोप्सी", page: "neck-cancer-surgery-in-lucknow" },
    { en: "Salivary gland stones: sialendoscopy", hi: "लार ग्रंथि की पथरी: सायलेंडोस्कोपी", page: "sialendoscopy-in-lucknow" },
    { en: "Salivary gland swelling and infection care", hi: "लार ग्रंथि की सूजन और इन्फेक्शन की देखभाल", page: "sialendoscopy-in-lucknow" },
  ],
};
