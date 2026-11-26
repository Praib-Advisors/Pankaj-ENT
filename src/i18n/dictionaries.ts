// UI strings. Hindi strings are drafts written for interface use and must be reviewed by the hospital
// before launch (docs/client-requirements-pending.md). Clinical page bodies remain in English on /hi pages
// with a notice, to avoid unreviewed translation of medical terminology.
export type Lang = "en" | "hi";
export const LANGS: Lang[] = ["en", "hi"];
export const isLang = (v: string | undefined): v is Lang => v === "en" || v === "hi";

const en = {
  langName: "English",
  switchTo: "हिन्दी",
  skip: "Skip to main content",
  nav: {
    home: "Home", about: "About Us", specialities: "Specialities", doctors: "Doctors", diagnostics: "Diagnostics & Technology",
    patientCare: "Patient Care", gallery: "Gallery", resources: "Health Resources", contact: "Contact Us", book: "Book Appointment",
    aboutHospital: "About the Hospital", journey: "Our Journey", director: "Director's Profile", mission: "Mission, Vision & Values",
    accreditation: "Accreditation", infrastructure: "Infrastructure", whyChoose: "Why Pankaj ENT",
    allSpecialities: "All Departments & Services", facilities: "Facilities & Diagnostics", equipment: "Equipment & Technology",
    appointmentStatus: "Appointment Status", opdQueue: "OPD Token Queue", insurance: "Insurance & TPA", ayushman: "Ayushman Bharat",
    patientInfo: "Patient Information", portal: "Patient Portal", healthEducation: "Health Education", faqs: "FAQs",
    symptomGuide: "Symptom Guide", anatomy: "ENT Anatomy Explorer", hearingCheck: "Hearing Questionnaire", menu: "Menu", close: "Close",
  },
  top: { hours: "OPD timings: please call to confirm", email: "Email", call: "Call", emergency: "Emergency: call 112" },
  cta: { book: "Book Appointment", call: "Call Now", whatsapp: "WhatsApp", directions: "Get Directions", learnMore: "Learn more", viewAll: "View all", readMore: "Read more", viewProfile: "View profile", contact: "Contact us", explore: "Explore" },
  home: {
    highlightsTitle: "Care built around ENT", aboutEyebrow: "About Pankaj ENT", aboutTitle: "A Dedicated Ear, Nose & Throat Hospital",
    aboutBody: "Pankaj ENT Hospital in Singar Nagar, Alambagh, Lucknow is a dedicated ENT hospital with its own audiology department, speech therapy, endoscopy unit, allergy clinic, vertigo clinic, hearing-aid services and medical store, led by Director Dr. Pankaj Srivastava.",
    specialitiesEyebrow: "Our Departments", specialitiesTitle: "Specialised Care for Ear, Nose, Throat, Head & Neck", specialitiesBody: "Explore our departments and the treatments, clinics and diagnostic services offered within each.",
    symptomEyebrow: "Smart Symptom Finder", symptomTitle: "Not sure which department you need?", symptomBody: "Choose what you are experiencing to see which ENT department usually evaluates it. This is a navigation aid, not a diagnosis.",
    techEyebrow: "Medical Facilities", techTitle: "Diagnostics & Operation Theatre Technology", doctorsEyebrow: "Meet Our Doctors", doctorsTitle: "Your ENT Specialist",
    anatomyEyebrow: "Interactive Anatomy", anatomyTitle: "Explore the Ear, Nose & Throat", hearingEyebrow: "Hearing Care", hearingTitle: "From Hearing Tests to Cochlear Implants",
    missionEyebrow: "Foundation of Our Work", missionTitle: "What Guides Our Care", insuranceEyebrow: "Insurance & Schemes", insuranceTitle: "Cashless, TPA & Ayushman Bharat Guidance",
    galleryEyebrow: "Hospital Gallery", galleryTitle: "Inside Pankaj ENT Hospital", faqEyebrow: "Health Awareness & FAQs", faqTitle: "Answers to Common Questions",
    bookEyebrow: "Appointments", bookTitle: "Request an Appointment", processEyebrow: "Your Visit", processTitle: "Quality ENT Care, Step by Step",
  },
  booking: {
    title: "Book an Appointment", step: "Step", speciality: "Department", doctor: "Doctor", date: "Date", session: "Session", details: "Your details", review: "Review",
    chooseSpeciality: "Choose a department", chooseDoctor: "Choose a doctor", chooseDate: "Choose a date", chooseSlot: "Choose a session or time",
    noSlots: "No online availability on this date. Please choose another date or call the hospital.", loading: "Checking availability…",
    name: "Patient's full name", phone: "Mobile number", email: "Email (optional)", visitType: "Visit type", newVisit: "New consultation", followUp: "Follow-up",
    consent: "I agree that Pankaj ENT Hospital may use these details to process my appointment request and contact me, as described in the privacy notice.",
    noReports: "Please do not share medical reports or detailed medical history here.", next: "Continue", back: "Back", submit: "Submit request", submitting: "Submitting…",
    successTitle: "Appointment request received", successBody: "This is a request. Our reception team will call you to confirm. Keep your reference number.", reference: "Reference number",
    status: "Status", checkStatus: "Check status", remaining: "places left", full: "Full", morning: "Morning", afternoon: "Afternoon", evening: "Evening",
    fee: "Consultation fee", feeUnverified: "Consultation fee will be confirmed by the hospital.", unavailable: "Online booking is currently unavailable. Please call the hospital.",
    sessionRequestNote: "You are requesting a session. The exact time is confirmed by reception when they call.",
  },
  status: {
    requested: "Requested", pending_confirmation: "Pending confirmation", confirmed: "Confirmed", checked_in: "Checked in", in_consultation: "In consultation",
    completed: "Completed", cancelled: "Cancelled", rescheduled: "Rescheduled – awaiting confirmation", no_show: "No-show",
  } as Record<string, string>,
  common: {
    representative: "Representative image", reviewPending: "Medical content review by the hospital is pending.", reviewedBy: "Medically reviewed by",
    educational: "This information is educational and is not a substitute for a consultation with a doctor.", toBeConfirmed: "To be confirmed",
    required: "Required", optional: "Optional", search: "Search", noResults: "No results found.", loading: "Loading…", error: "Something went wrong. Please try again or call the hospital.",
    breadcrumbHome: "Home", hindiNotice: "",
  },
  footer: { quickLinks: "Quick Links", specialities: "Specialities", contact: "Contact", policies: "Policies", privacy: "Privacy Notice", terms: "Terms of Use", cancellation: "Appointment & Cancellation Policy", consent: "Patient Consent Information", rights: "All rights reserved." },
  mobileBar: { home: "Home", call: "Call", whatsapp: "WhatsApp", book: "Book", directions: "Map" },
};

type Dict = typeof en;

const hi: Dict = {
  langName: "हिन्दी",
  switchTo: "English",
  skip: "मुख्य सामग्री पर जाएँ",
  nav: {
    home: "होम", about: "हमारे बारे में", specialities: "विभाग", doctors: "डॉक्टर", diagnostics: "जाँच एवं तकनीक",
    patientCare: "मरीज़ सेवाएँ", gallery: "गैलरी", resources: "स्वास्थ्य जानकारी", contact: "संपर्क करें", book: "अपॉइंटमेंट बुक करें",
    aboutHospital: "अस्पताल के बारे में", journey: "हमारी यात्रा", director: "निदेशक परिचय", mission: "मिशन, विज़न एवं मूल्य",
    accreditation: "मान्यता", infrastructure: "आधारभूत संरचना", whyChoose: "पंकज ईएनटी क्यों",
    allSpecialities: "सभी विभाग एवं सेवाएँ", facilities: "सुविधाएँ एवं जाँच", equipment: "उपकरण एवं तकनीक",
    appointmentStatus: "अपॉइंटमेंट स्थिति", opdQueue: "ओपीडी टोकन कतार", insurance: "बीमा एवं टीपीए", ayushman: "आयुष्मान भारत",
    patientInfo: "मरीज़ जानकारी", portal: "पेशेंट पोर्टल", healthEducation: "स्वास्थ्य शिक्षा", faqs: "सामान्य प्रश्न",
    symptomGuide: "लक्षण गाइड", anatomy: "ईएनटी शरीर रचना", hearingCheck: "श्रवण प्रश्नावली", menu: "मेनू", close: "बंद करें",
  },
  top: { hours: "ओपीडी समय: पुष्टि हेतु कॉल करें", email: "ईमेल", call: "कॉल", emergency: "आपात स्थिति: 112 पर कॉल करें" },
  cta: { book: "अपॉइंटमेंट बुक करें", call: "अभी कॉल करें", whatsapp: "व्हाट्सऐप", directions: "रास्ता देखें", learnMore: "और जानें", viewAll: "सभी देखें", readMore: "आगे पढ़ें", viewProfile: "प्रोफ़ाइल देखें", contact: "संपर्क करें", explore: "देखें" },
  home: {
    highlightsTitle: "ईएनटी पर केंद्रित देखभाल", aboutEyebrow: "पंकज ईएनटी के बारे में", aboutTitle: "समर्पित नाक, कान एवं गला अस्पताल",
    aboutBody: "सिंगार नगर, आलमबाग, लखनऊ स्थित पंकज ईएनटी अस्पताल एक समर्पित ईएनटी अस्पताल है, जहाँ ऑडियोलॉजी विभाग, स्पीच थेरेपी, एंडोस्कोपी यूनिट, एलर्जी क्लिनिक, वर्टिगो क्लिनिक, हियरिंग-एड सेवाएँ और मेडिकल स्टोर उपलब्ध हैं। इसका नेतृत्व निदेशक डॉ. पंकज श्रीवास्तव करते हैं।",
    specialitiesEyebrow: "हमारे विभाग", specialitiesTitle: "कान, नाक, गला, सिर एवं गर्दन की विशेष देखभाल", specialitiesBody: "हमारे विभागों और उनमें उपलब्ध उपचार, क्लिनिक व जाँच सेवाओं को देखें।",
    symptomEyebrow: "लक्षण खोजक", symptomTitle: "पता नहीं किस विभाग में दिखाएँ?", symptomBody: "आप जो अनुभव कर रहे हैं उसे चुनें और जानें कि सामान्यतः कौन-सा ईएनटी विभाग इसकी जाँच करता है। यह केवल मार्गदर्शन है, निदान नहीं।",
    techEyebrow: "चिकित्सा सुविधाएँ", techTitle: "जाँच एवं ऑपरेशन थिएटर तकनीक", doctorsEyebrow: "हमारे डॉक्टर", doctorsTitle: "आपके ईएनटी विशेषज्ञ",
    anatomyEyebrow: "इंटरैक्टिव शरीर रचना", anatomyTitle: "कान, नाक और गले को समझें", hearingEyebrow: "श्रवण देखभाल", hearingTitle: "श्रवण जाँच से कॉक्लियर इम्प्लांट तक",
    missionEyebrow: "हमारे कार्य का आधार", missionTitle: "हमारी देखभाल के मूल सिद्धांत", insuranceEyebrow: "बीमा एवं योजनाएँ", insuranceTitle: "कैशलेस, टीपीए एवं आयुष्मान भारत मार्गदर्शन",
    galleryEyebrow: "अस्पताल गैलरी", galleryTitle: "पंकज ईएनटी अस्पताल की झलक", faqEyebrow: "स्वास्थ्य जागरूकता एवं प्रश्न", faqTitle: "आम सवालों के जवाब",
    bookEyebrow: "अपॉइंटमेंट", bookTitle: "अपॉइंटमेंट का अनुरोध करें", processEyebrow: "आपकी विज़िट", processTitle: "चरणबद्ध गुणवत्तापूर्ण ईएनटी देखभाल",
  },
  booking: {
    title: "अपॉइंटमेंट बुक करें", step: "चरण", speciality: "विभाग", doctor: "डॉक्टर", date: "तारीख", session: "सत्र", details: "आपका विवरण", review: "जाँचें",
    chooseSpeciality: "विभाग चुनें", chooseDoctor: "डॉक्टर चुनें", chooseDate: "तारीख चुनें", chooseSlot: "सत्र या समय चुनें",
    noSlots: "इस तारीख पर ऑनलाइन उपलब्धता नहीं है। दूसरी तारीख चुनें या अस्पताल को कॉल करें।", loading: "उपलब्धता देखी जा रही है…",
    name: "मरीज़ का पूरा नाम", phone: "मोबाइल नंबर", email: "ईमेल (वैकल्पिक)", visitType: "विज़िट का प्रकार", newVisit: "नया परामर्श", followUp: "फॉलो-अप",
    consent: "मैं सहमत हूँ कि पंकज ईएनटी अस्पताल इन विवरणों का उपयोग मेरे अपॉइंटमेंट अनुरोध को संसाधित करने और मुझसे संपर्क करने के लिए कर सकता है, जैसा कि गोपनीयता सूचना में बताया गया है।",
    noReports: "कृपया यहाँ मेडिकल रिपोर्ट या विस्तृत चिकित्सा इतिहास साझा न करें।", next: "आगे बढ़ें", back: "पीछे", submit: "अनुरोध भेजें", submitting: "भेजा जा रहा है…",
    successTitle: "अपॉइंटमेंट अनुरोध प्राप्त हुआ", successBody: "यह एक अनुरोध है। हमारी रिसेप्शन टीम पुष्टि के लिए आपको कॉल करेगी। अपना रेफरेंस नंबर सुरक्षित रखें।", reference: "रेफरेंस नंबर",
    status: "स्थिति", checkStatus: "स्थिति देखें", remaining: "स्थान शेष", full: "भरा हुआ", morning: "सुबह", afternoon: "दोपहर", evening: "शाम",
    fee: "परामर्श शुल्क", feeUnverified: "परामर्श शुल्क की पुष्टि अस्पताल द्वारा की जाएगी।", unavailable: "ऑनलाइन बुकिंग अभी उपलब्ध नहीं है। कृपया अस्पताल को कॉल करें।",
    sessionRequestNote: "आप एक सत्र का अनुरोध कर रहे हैं। सटीक समय रिसेप्शन कॉल पर बताएगा।",
  },
  status: {
    requested: "अनुरोधित", pending_confirmation: "पुष्टि लंबित", confirmed: "पुष्ट", checked_in: "चेक-इन", in_consultation: "परामर्श जारी",
    completed: "पूर्ण", cancelled: "रद्द", rescheduled: "समय बदला – पुष्टि लंबित", no_show: "अनुपस्थित",
  },
  common: {
    representative: "प्रतीकात्मक चित्र", reviewPending: "अस्पताल द्वारा चिकित्सकीय समीक्षा लंबित है।", reviewedBy: "चिकित्सकीय समीक्षा",
    educational: "यह जानकारी शैक्षिक है और डॉक्टर से परामर्श का विकल्प नहीं है।", toBeConfirmed: "पुष्टि होनी है",
    required: "आवश्यक", optional: "वैकल्पिक", search: "खोजें", noResults: "कोई परिणाम नहीं मिला।", loading: "लोड हो रहा है…", error: "कुछ गलत हो गया। कृपया दोबारा प्रयास करें या अस्पताल को कॉल करें।",
    breadcrumbHome: "होम", hindiNotice: "चिकित्सकीय विवरण अभी अंग्रेज़ी में है; हिन्दी अनुवाद अस्पताल की समीक्षा के बाद जोड़ा जाएगा।",
  },
  footer: { quickLinks: "त्वरित लिंक", specialities: "विभाग", contact: "संपर्क", policies: "नीतियाँ", privacy: "गोपनीयता सूचना", terms: "उपयोग की शर्तें", cancellation: "अपॉइंटमेंट एवं रद्दीकरण नीति", consent: "मरीज़ सहमति जानकारी", rights: "सर्वाधिकार सुरक्षित।" },
  mobileBar: { home: "होम", call: "कॉल", whatsapp: "व्हाट्सऐप", book: "बुक", directions: "मैप" },
};

export const DICTS: Record<Lang, Dict> = { en, hi };
export const getDict = (lang: Lang): Dict => DICTS[lang];
export type { Dict };

/** Builds a locale-aware href: English is unprefixed (legacy URLs), Hindi under /hi. */
export function href(lang: Lang, path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (lang === "en") return p;
  return p === "/" ? "/hi/" : `/hi${p}`;
}

/** Pick a localized DB column value with English fallback. */
export function pick(row: object, field: string, lang: Lang): string {
  const r = row as Record<string, unknown>;
  const v = lang === "hi" ? (r[`${field}_hi`] as string | null | undefined) : undefined;
  return (v && v.trim()) || (r[field] as string) || "";
}
