// Dental Care page content (/dental-care/). The client asked for this page in the Dec 2026 brief; the hospital has
// stated that dental consultation is offered, but no dental treatment, dentist or dental facility has been confirmed
// in writing yet. Each item below is therefore `confirmed: false` and is NOT shown on the website. To publish an item,
// set `confirmed: true` only after the hospital confirms it in writing (record who/when in `confirmedBy`).
// See docs/website-update-dec-2026.md → "Pending client confirmations".

export interface DentalItem { key: string; name: string; nameHi: string; summary: string; summaryHi: string; confirmed: boolean; confirmedBy?: string }

/** Candidate treatments from the brief. Neutral one-line descriptions; no outcome or pain claims. */
export const DENTAL_SERVICES: DentalItem[] = [
  { key: "consultation", name: "General dental consultation", nameHi: "सामान्य दंत परामर्श", summary: "Examination of the teeth and gums and advice on the care you need.", summaryHi: "दाँतों व मसूड़ों की जाँच और आवश्यक देखभाल की सलाह।", confirmed: false },
  { key: "cleaning", name: "Teeth cleaning and scaling", nameHi: "दाँतों की सफ़ाई एवं स्केलिंग", summary: "Removal of plaque and tartar from the teeth.", summaryHi: "दाँतों से प्लाक व टार्टर हटाना।", confirmed: false },
  { key: "root-canal", name: "Root canal treatment", nameHi: "रूट कैनाल उपचार", summary: "Treatment of an infected or inflamed tooth pulp.", summaryHi: "संक्रमित या सूजे हुए दाँत की नस (पल्प) का उपचार।", confirmed: false },
  { key: "fillings", name: "Dental fillings", nameHi: "दाँतों की फ़िलिंग", summary: "Restoring teeth affected by decay.", summaryHi: "सड़न से प्रभावित दाँतों की मरम्मत।", confirmed: false },
  { key: "extraction", name: "Tooth extraction", nameHi: "दाँत निकालना", summary: "Removal of a tooth when it cannot be kept.", summaryHi: "जब दाँत बचाया न जा सके तब उसे निकालना।", confirmed: false },
  { key: "implants", name: "Dental implants", nameHi: "डेंटल इम्प्लांट", summary: "Replacement of missing teeth with implant-supported crowns.", summaryHi: "इम्प्लांट पर लगे क्राउन से खोए दाँतों का प्रतिस्थापन।", confirmed: false },
  { key: "crowns-bridges", name: "Crowns and bridges", nameHi: "क्राउन एवं ब्रिज", summary: "Caps for damaged teeth and fixed replacements for missing teeth.", summaryHi: "क्षतिग्रस्त दाँतों पर कैप और खोए दाँतों के लिए स्थिर प्रतिस्थापन।", confirmed: false },
  { key: "orthodontics", name: "Orthodontics and braces", nameHi: "ऑर्थोडॉन्टिक्स एवं ब्रेसेज़", summary: "Correction of the position of teeth and jaws.", summaryHi: "दाँतों व जबड़ों की स्थिति में सुधार।", confirmed: false },
  { key: "pediatric", name: "Pediatric dentistry", nameHi: "बच्चों की दंत चिकित्सा", summary: "Dental care for children.", summaryHi: "बच्चों के दाँतों की देखभाल।", confirmed: false },
  { key: "gum", name: "Gum disease treatment", nameHi: "मसूड़ों की बीमारी का उपचार", summary: "Care for bleeding, swollen or receding gums.", summaryHi: "खून आने, सूजन या पीछे हटते मसूड़ों की देखभाल।", confirmed: false },
  { key: "cosmetic", name: "Cosmetic dentistry", nameHi: "कॉस्मेटिक दंत चिकित्सा", summary: "Treatments that change the appearance of the teeth.", summaryHi: "दाँतों की बनावट व रूप सुधारने वाले उपचार।", confirmed: false },
  { key: "oral-exam", name: "Oral health examination", nameHi: "मुख स्वास्थ्य जाँच", summary: "A check of the mouth, teeth and gums.", summaryHi: "मुँह, दाँतों व मसूड़ों की जाँच।", confirmed: false },
];

/** Dental facilities: none confirmed yet (e.g. dental chair, dental X-ray). Add items here once confirmed. */
export const DENTAL_FACILITIES: DentalItem[] = [];

/** The dental specialist's verified profile, or null until name, qualifications and registration are confirmed. */
export const DENTAL_SPECIALIST: null | { name: string; nameHi: string; qualifications: string; registration: string; photo: string | null; bio: string; bioHi: string } = null;

/** Non-clinical FAQs (process only). Clinical dental FAQs are added after clinical review and client approval. */
export const DENTAL_FAQS: { q: string; a: string; qHi: string; aHi: string }[] = [
  { q: "Which dental treatments are available at the hospital?", a: "The hospital is confirming its list of dental treatments. Please call +91 86048 32357 to ask what is currently available.", qHi: "अस्पताल में कौन-से दंत उपचार उपलब्ध हैं?", aHi: "अस्पताल अपने दंत उपचारों की सूची की पुष्टि कर रहा है। अभी क्या उपलब्ध है, यह जानने के लिए कृपया +91 86048 32357 पर कॉल करें।" },
  { q: "How do I book a dental appointment?", a: "Call the hospital, message us on WhatsApp or send a call-back request from the Contact page. Our team will tell you the available days and timings.", qHi: "दंत अपॉइंटमेंट कैसे बुक करें?", aHi: "अस्पताल को कॉल करें, व्हाट्सऐप पर संदेश भेजें या संपर्क पेज से कॉल-बैक अनुरोध भेजें। हमारी टीम उपलब्ध दिन और समय बताएगी।" },
  { q: "Is dental treatment covered by my health insurance?", a: "Coverage depends on your insurer or TPA and your policy terms. Please check with them; the hospital's insurance desk can guide you on the process.", qHi: "क्या दंत उपचार मेरे स्वास्थ्य बीमा में शामिल है?", aHi: "कवरेज आपकी बीमा कंपनी/टीपीए और पॉलिसी की शर्तों पर निर्भर है। कृपया उनसे पुष्टि करें; अस्पताल की बीमा डेस्क प्रक्रिया में मार्गदर्शन कर सकती है।" },
  { q: "What should I do in a dental emergency?", a: "If there is severe swelling of the face or neck, difficulty breathing or swallowing, or heavy bleeding, seek immediate medical attention at the nearest emergency facility or call 112. For other urgent dental problems, call the hospital to check availability.", qHi: "दाँतों से जुड़ी आपात स्थिति में क्या करें?", aHi: "चेहरे या गर्दन में तेज़ सूजन, साँस लेने या निगलने में कठिनाई, या अधिक खून बहने पर तुरंत नज़दीकी आपातकालीन सुविधा जाएँ या 112 पर कॉल करें। अन्य तत्काल दंत समस्याओं के लिए उपलब्धता जानने हेतु अस्पताल को कॉल करें।" },
];
