// Dental Care page content (/dental-care/). The client asked for this page in the Dec 2026 brief and, on 11 Dec 2026,
// confirmed the pending requirements, including the dental treatments listed in that brief: those are published.
// The dental specialist's profile and an itemized list of facilities have not been supplied, so
// DENTAL_SPECIALIST stays null and DENTAL_FACILITIES stays empty; each section appears
// automatically once its values are filled in. Never fill them from guesswork.
// See docs/website-update-dec-2026.md → "Missing factual values".

export interface DentalItem { key: string; name: string; nameHi: string; summary: string; summaryHi: string; confirmed: boolean; confirmedBy?: string }

const CONFIRMED = "Client confirmation of the Dec 2026 brief treatment list (11 Dec 2026)";

/** Treatments from the client brief. Neutral one-line descriptions; no outcome or pain claims. */
export const DENTAL_SERVICES: DentalItem[] = [
  { key: "consultation", name: "General dental consultation", nameHi: "सामान्य दाँतों की जाँच", summary: "Examination of the teeth and gums and advice on the care you need.", summaryHi: "दाँतों और मसूड़ों की जाँच और ज़रूरी देखभाल की सलाह।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "cleaning", name: "Teeth cleaning and scaling", nameHi: "दाँतों की सफ़ाई और स्केलिंग", summary: "Removal of plaque and tartar from the teeth.", summaryHi: "दाँतों से प्लाक और टार्टर हटाना।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "root-canal", name: "Root canal treatment", nameHi: "रूट कैनाल इलाज", summary: "Treatment of an infected or inflamed tooth pulp.", summaryHi: "संक्रमित या सूजे हुए दाँत की नस (पल्प) का इलाज।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "fillings", name: "Dental fillings", nameHi: "दाँतों की फ़िलिंग", summary: "Restoring teeth affected by decay.", summaryHi: "सड़न से प्रभावित दाँतों की मरम्मत।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "extraction", name: "Tooth extraction", nameHi: "दाँत निकालना", summary: "Removal of a tooth when it cannot be kept.", summaryHi: "जब दाँत बचाया न जा सके तब उसे निकालना।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "implants", name: "Dental implants", nameHi: "डेंटल इम्प्लांट", summary: "Replacement of missing teeth with implant-supported crowns.", summaryHi: "इम्प्लांट पर लगे क्राउन से खोए दाँतों का प्रतिस्थापन।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "crowns-bridges", name: "Crowns and bridges", nameHi: "क्राउन और ब्रिज", summary: "Caps for damaged teeth and fixed replacements for missing teeth.", summaryHi: "क्षतिग्रस्त दाँतों पर कैप और खोए दाँतों के लिए स्थिर प्रतिस्थापन।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "orthodontics", name: "Orthodontics and braces", nameHi: "ऑर्थोडॉन्टिक्स और ब्रेसेज़", summary: "Correction of the position of teeth and jaws.", summaryHi: "दाँतों और जबड़ों की स्थिति में सुधार।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "pediatric", name: "Pediatric dentistry", nameHi: "बच्चों के दाँतों का इलाज", summary: "Dental care for children.", summaryHi: "बच्चों के दाँतों की देखभाल।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "gum", name: "Gum disease treatment", nameHi: "मसूड़ों की बीमारी का इलाज", summary: "Care for bleeding, swollen or receding gums.", summaryHi: "खून आने, सूजन या पीछे हटते मसूड़ों की देखभाल।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "cosmetic", name: "Cosmetic dentistry", nameHi: "कॉस्मेटिक दाँतों का इलाज", summary: "Treatments that change the appearance of the teeth.", summaryHi: "दाँतों की बनावट और रूप सुधारने वाले इलाज।", confirmed: true, confirmedBy: CONFIRMED },
  { key: "oral-exam", name: "Oral health examination", nameHi: "मुख स्वास्थ्य जाँच", summary: "A check of the mouth, teeth and gums.", summaryHi: "मुँह, दाँतों और मसूड़ों की जाँच।", confirmed: true, confirmedBy: CONFIRMED },
];

export const DENTAL_TREATMENT_IMAGES: Partial<Record<string, { alt: string; altHi: string; file?: string }>> = {
  consultation: { file: "consultation-model", alt: "Gloved hand pointing to a dental model during a consultation", altHi: "दाँतों की जाँच की सलाह देते समय डेंटल मॉडल की ओर इशारा करता दस्ताने वाला हाथ" },
  cleaning: { alt: "Dental scaler beside tartar at the gumline of a tooth model", altHi: "दाँतों के मॉडल में मसूड़ों की रेखा पर जमे टार्टर के पास रखा स्केलर" },
  "root-canal": { alt: "Cutaway model of a tooth showing the root canal beside a dental file", altHi: "दाँत के कटे हुए मॉडल में दिखती रूट कैनाल और उसके पास रखी डेंटल फ़ाइल" },
  fillings: { alt: "Tooth-colored filling on the chewing surface of a molar model", altHi: "दाढ़ के मॉडल की चबाने वाली सतह पर दाँत के रंग की फ़िलिंग" },
  extraction: { file: "extraction-model", alt: "Dental extraction forceps beside a model of a tooth with its root", altHi: "जड़ वाले दाँत के मॉडल के पास दाँत निकालने का फोर्सेप्स" },
  implants: { alt: "Ceramic crown aligned above a threaded dental implant model", altHi: "पेंच जैसे डेंटल इम्प्लांट मॉडल के ऊपर सिरेमिक क्राउन" },
  "crowns-bridges": { alt: "A single ceramic crown next to a fixed three-unit dental bridge", altHi: "तीन दाँतों के स्थिर डेंटल ब्रिज के पास एक सिरेमिक क्राउन" },
  orthodontics: { alt: "Metal braces connected by an archwire on a dental model", altHi: "दाँतों के मॉडल पर तार से जुड़े धातु के ब्रेसेज़" },
  pediatric: { alt: "Children’s toothbrush beside a model of primary teeth", altHi: "दूध के दाँतों के मॉडल के पास बच्चों का टूथब्रश" },
  gum: { alt: "Periodontal probe next to the gumline of a dental model", altHi: "दाँतों के मॉडल में मसूड़ों की रेखा के पास जाँच का प्रोब" },
  cosmetic: { alt: "Thin porcelain veneer beside a model of the front teeth", altHi: "आगे के दाँतों के मॉडल के पास पोर्सिलेन की पतली विनियर" },
  "oral-exam": { alt: "Dental mouth mirror held next to a model of the teeth and gums", altHi: "दाँतों और मसूड़ों के मॉडल के पास पकड़ा हुआ दाँतों की जाँच का शीशा" },
};

export const DENTAL_VISIT_PHOTOS = [
  {
    src: "/media/dental-visit/chairside-unit.webp",
    title: "Dental treatment room",
    titleHi: "डेंटल उपचार कक्ष",
    alt: "Chairside dental unit, monitor and tray in the Pankaj ENT Hospital dental room",
    altHi: "पंकज ईएनटी अस्पताल के डेंटल कक्ष में चेयर के पास रखा उपकरण, मॉनिटर और ट्रे",
    description: "During your visit, the clinician can adjust the dental chair to get a closer look at your teeth and gums.",
    descriptionHi: "जाँच के दौरान चिकित्सक डेंटल चेयर की स्थिति बदलकर आपके दाँतों और मसूड़ों को करीब से देख सकते हैं।",
  },
  {
    src: "/media/dental-treatments/consultation.webp",
    title: "Chairside preparation",
    titleHi: "जाँच की तैयारी",
    alt: "Dental clinician selecting an instrument from the tray beside the chair",
    altHi: "डेंटल चेयर के पास ट्रे से उपकरण चुनते चिकित्सक",
    description: "The clinician selects instruments at the chair based on which teeth or areas of the mouth need to be checked.",
    descriptionHi: "चिकित्सक दाँतों या मुँह के जिस हिस्से की जाँच करनी है, उसके अनुसार उपकरण चुनते हैं।",
  },
  {
    src: "/media/w828/dental-oral-examination.webp",
    title: "Oral health examination",
    titleHi: "मुँह और दाँतों की जाँच",
    alt: "Gloved clinician examining the mouth with a handheld dental instrument",
    altHi: "दस्ताने पहने चिकित्सक हाथ में डेंटल उपकरण लेकर मुँह की जाँच करते हुए",
    description: "The clinician checks your teeth and gums, paying particular attention to any pain or discomfort you mention.",
    descriptionHi: "चिकित्सक आपके दाँतों और मसूड़ों की जाँच करते हैं। आप जहाँ दर्द या तकलीफ़ बताएँ, उस हिस्से को खास तौर पर देखते हैं।",
  },
  {
    src: "/media/dental-treatments/extraction.webp",
    title: "Dental instruments",
    titleHi: "डेंटल उपकरण",
    alt: "Dental mirrors, probes and extraction forceps laid out on an instrument tray",
    altHi: "डेंटल ट्रे पर रखे जाँच के शीशे, प्रोब और दाँत निकालने के फोर्सेप्स",
    description: "A small mirror helps the clinician see hard-to-reach surfaces. Other instruments are selected according to the care you need.",
    descriptionHi: "छोटे शीशे से दाँतों की उन सतहों को देखा जाता है जहाँ सीधे देखना मुश्किल होता है। बाकी उपकरण आपकी ज़रूरत के अनुसार चुने जाते हैं।",
  },
];

/** Add the hospital's confirmed list of dental facilities here when received. */
export const DENTAL_FACILITIES: DentalItem[] = [];

/** The dental specialist's profile, or null until the hospital supplies name, qualifications, registration and photo. */
export const DENTAL_SPECIALIST: null | { name: string; nameHi: string; qualifications: string; registration: string; photo: string | null; photoAlt?: string; bio: string; bioHi: string } = null;

/** Dental FAQs: practical questions about the confirmed treatments and booking. No outcome or pain claims. */
export const DENTAL_FAQS: { q: string; a: string; qHi: string; aHi: string }[] = [
  { q: "Which dental treatments are available at the hospital?", a: "Dental consultation and oral health examination, teeth cleaning and scaling, fillings, root canal treatment, tooth extraction, crowns and bridges, dental implants, orthodontics (braces), gum disease treatment, cosmetic dentistry and dental care for children.", qHi: "अस्पताल में कौन-कौन से दाँतों के इलाज उपलब्ध हैं?", aHi: "दाँतों की जाँच और मुख स्वास्थ्य जाँच, दाँतों की सफ़ाई और स्केलिंग, फ़िलिंग, रूट कैनाल इलाज, दाँत निकालना, क्राउन और ब्रिज, डेंटल इम्प्लांट, ऑर्थोडॉन्टिक्स (ब्रेसेज़), मसूड़ों की बीमारी का इलाज, कॉस्मेटिक दाँतों का इलाज और बच्चों के दाँतों का इलाज।" },
  { q: "How do I book a dental appointment?", a: "Fill in the dental appointment form on this page, call +91 86048 32357 or message us on WhatsApp. Our team will call you back with the available day and time.", qHi: "डेंटल अपॉइंटमेंट कैसे बुक करें?", aHi: "इस पेज पर दिया डेंटल अपॉइंटमेंट फ़ॉर्म भरें, +91 86048 32357 पर कॉल करें या व्हाट्सऐप पर मैसेज भेजें। हमारी टीम उपलब्ध दिन और समय के साथ आपको कॉल करेगी।" },
  { q: "Is dental treatment available for children?", a: "Yes. Dental care for children is one of the treatments offered. Please mention the child's age when you book.", qHi: "क्या बच्चों के दाँतों का इलाज होता है?", aHi: "हाँ। बच्चों के दाँतों का इलाज उपलब्ध इलाज में शामिल है। बुकिंग के समय बच्चे की उम्र बताएँ।" },
  { q: "How will I know which treatment I need?", a: "The dentist examines your teeth and gums first, and may advise a dental X-ray. The treatment options, the number of visits and the cost are explained to you before treatment starts.", qHi: "मुझे कौन-सा इलाज चाहिए, यह कैसे पता चलेगा?", aHi: "डेंटिस्ट पहले आपके दाँतों और मसूड़ों की जाँच करते हैं और ज़रूरत हो तो डेंटल एक्स-रे की सलाह देते हैं। इलाज शुरू होने से पहले विकल्प, विज़िट की संख्या और खर्च आपको बताए जाते हैं।" },
  { q: "What should I bring to my dental appointment?", a: "Bring any previous dental X-rays and prescriptions, a list of the medicines you take, and tell the dentist about any medical conditions such as diabetes, heart disease or bleeding problems.", qHi: "डेंटल अपॉइंटमेंट पर क्या साथ लाएँ?", aHi: "पुराने डेंटल एक्स-रे और पर्चे, आप जो दवाइयाँ लेते हैं उनकी सूची साथ लाएँ, और डायबिटीज़, हृदय रोग या खून बहने की समस्या जैसी बीमारियों के बारे में डेंटिस्ट को बताएँ।" },
  { q: "Is dental treatment covered by my health insurance?", a: "Coverage depends on your insurer or TPA and your policy terms. Please check with them; the hospital's insurance desk can guide you on the process.", qHi: "क्या दाँतों का इलाज मेरे स्वास्थ्य बीमा में शामिल है?", aHi: "कवरेज आपकी बीमा कंपनी/टीपीए और पॉलिसी की शर्तों पर निर्भर है। कृपया उनसे कन्फ़र्म करें; अस्पताल की बीमा डेस्क प्रक्रिया में मार्गदर्शन कर सकती है।" },
  { q: "What should I do in a dental emergency?", a: "If there is severe swelling of the face or neck, difficulty breathing or swallowing, or heavy bleeding, seek immediate medical attention: call the hospital on +91 86048 32357 or call 112. For a toothache or a broken tooth, call the hospital for the earliest dental appointment.", qHi: "दाँतों से जुड़ी इमरजेंसी में क्या करें?", aHi: "चेहरे या गर्दन में तेज़ सूजन, साँस लेने या निगलने में दिक्कत, या ज़्यादा खून बहने पर तुरंत मेडिकल मदद लें: अस्पताल को +91 86048 32357 पर या 112 पर कॉल करें। दाँत दर्द या टूटे दाँत के लिए जल्द से जल्द डेंटल अपॉइंटमेंट के लिए अस्पताल को कॉल करें।" },
];
