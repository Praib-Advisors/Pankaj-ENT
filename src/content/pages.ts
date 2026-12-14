// Page titles and introductions for the department hub pages (/specialities/<slug>/), named as in the proposed
// page list (Ear Care & Treatment, Nose Care & Treatment, Throat Care & Treatment, Head & Neck Surgery).
export const SPECIALITY_PAGES: Record<string, { title: string; titleHi: string; intro: string; introHi: string; seoTitle: string; seoDescription: string }> = {
  "ear-hearing-balance": {
    title: "Ear Care & Treatment", titleHi: "कान की देखभाल एवं उपचार",
    intro: "Ear infections, ear surgery, hearing tests, hearing aids, cochlear implants and balance problems — for children and adults.",
    introHi: "कान का संक्रमण, कान की सर्जरी, श्रवण जाँच, हियरिंग एड, कॉक्लियर इम्प्लांट और संतुलन की समस्याएँ — बच्चों व वयस्कों के लिए।",
    seoTitle: "Ear Care & Treatment in Lucknow | Ear, Hearing & Balance | Pankaj ENT Hospital",
    seoDescription: "Ear care at Pankaj ENT Hospital, Lucknow: ear pain, infection and discharge, hearing loss, tinnitus, hearing tests, hearing aids, ear surgery, cochlear implants and vertigo.",
  },
  "nose-sinus": {
    title: "Nose Care & Treatment", titleHi: "नाक की देखभाल एवं उपचार",
    intro: "Blocked nose, sinusitis, allergy, nasal endoscopy, septoplasty, sinus surgery, rhinoplasty and snoring evaluation.",
    introHi: "नाक बंद रहना, साइनसाइटिस, एलर्जी, नाक की एंडोस्कोपी, सेप्टोप्लास्टी, साइनस सर्जरी, राइनोप्लास्टी और खर्राटों की जाँच।",
    seoTitle: "Nose & Sinus Care in Lucknow | Sinus Surgery, Septoplasty, Allergy | Pankaj ENT Hospital",
    seoDescription: "Nose care at Pankaj ENT Hospital, Lucknow: nasal blockage, sinusitis, allergy, DNS, polyps and nosebleeds, with nasal endoscopy, septoplasty, FESS and snoring evaluation.",
  },
  "throat-voice-speech": {
    title: "Throat Care & Treatment", titleHi: "गले की देखभाल एवं उपचार",
    intro: "Tonsils, throat infections, voice problems, laser procedures and speech therapy.",
    introHi: "टॉन्सिल, गले का संक्रमण, आवाज़ की समस्याएँ, लेज़र प्रक्रियाएँ और स्पीच थेरेपी।",
    seoTitle: "Throat Care & Treatment in Lucknow | Voice Clinic, Throat Surgery | Pankaj ENT Hospital",
    seoDescription: "Throat care at Pankaj ENT Hospital, Lucknow: sore throat, tonsils, adenoids, acid reflux, hoarseness and swallowing problems, with voice clinic, laser surgery and speech therapy.",
  },
  "head-neck": {
    title: "Head & Neck Surgery", titleHi: "सिर एवं गर्दन सर्जरी",
    intro: "Evaluation of neck lumps, salivary gland problems and head and neck tumours, with surgery when needed.",
    introHi: "गर्दन की गांठ, लार ग्रंथि की समस्याओं और सिर-गर्दन के ट्यूमर की जाँच, आवश्यकता होने पर सर्जरी सहित।",
    seoTitle: "Head & Neck Surgery in Lucknow | Neck Lumps, Salivary Glands | Pankaj ENT Hospital",
    seoDescription: "Head and neck surgery at Pankaj ENT Hospital, Lucknow: assessment of neck lumps, thyroid swelling, salivary gland disorders and head and neck tumours, and sialendoscopy.",
  },
};
