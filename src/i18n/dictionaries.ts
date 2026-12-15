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
    patientInfo: "Patient Information", portal: "Patient Login / My Account", healthEducation: "Health Education", faqs: "FAQs",
    symptomGuide: "Symptom Guide", anatomy: "ENT Anatomy Explorer", hearingCheck: "Hearing Questionnaire", menu: "Menu", close: "Close",
  },
  top: { hours: "OPD timings: please call to confirm", email: "Email", call: "Call", emergency: "Emergency: call 112" },
  cta: { book: "Book Appointment", call: "Call Now", whatsapp: "WhatsApp", directions: "Get Directions", learnMore: "Learn more", viewAll: "View all", readMore: "Read more", viewProfile: "View profile", contact: "Contact us", explore: "Explore" },
  home: {
    highlightsTitle: "Care built around ENT", aboutEyebrow: "About Pankaj ENT", aboutTitle: "A Dedicated Ear, Nose & Throat Hospital",
    aboutBody: "Pankaj ENT Hospital in Singar Nagar, Alambagh, Lucknow is a dedicated ENT hospital with its own audiology department, speech therapy, endoscopy unit, allergy clinic, vertigo clinic, hearing-aid services and medical store, led by Director Dr. Pankaj Srivastava.",
    specialitiesEyebrow: "Our Departments", specialitiesTitle: "Specialised Care for Ear, Nose, Throat, Head & Neck", specialitiesBody: "Explore our departments and the treatments, clinics and diagnostic services offered within each.",
    symptomEyebrow: "Smart Symptom Finder", symptomTitle: "Not sure which department you need?", symptomBody: "Choose what you are experiencing to see which ENT department usually evaluates it.",
    techEyebrow: "Medical Facilities", techTitle: "Diagnostics & Operation Theatre Technology", doctorsEyebrow: "Meet Our Doctors", doctorsTitle: "Your ENT Specialist",
    anatomyEyebrow: "Interactive Anatomy", anatomyTitle: "Explore the Ear, Nose & Throat", hearingEyebrow: "Hearing Care", hearingTitle: "From Hearing Tests to Cochlear Implants",
    missionEyebrow: "Foundation of Our Work", missionTitle: "What Guides Our Care", insuranceEyebrow: "Insurance & Schemes", insuranceTitle: "Cashless, TPA & Ayushman Bharat",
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
    fee: "Consultation fee", feeUnverified: "Payable at the hospital.", unavailable: "Online booking is currently unavailable. Please call the hospital.",
    sessionRequestNote: "You are requesting a session. The exact time is confirmed by reception when they call.",
  },
  status: {
    requested: "Pending", pending_confirmation: "Pending", confirmed: "Confirmed", checked_in: "Checked in", in_consultation: "In consultation",
    completed: "Completed", cancelled: "Cancelled", rescheduled: "Rescheduled", no_show: "No Show",
  } as Record<string, string>,
  common: {
    representative: "Representative image", reviewPending: "Medical content review by the hospital is pending.", reviewedBy: "Medically reviewed by",
    educational: "This information is educational and is not a substitute for a consultation with a doctor.", toBeConfirmed: "To be confirmed",
    required: "Required", optional: "Optional", search: "Search", noResults: "No results found.", loading: "Loading…", error: "Something went wrong. Please try again or call the hospital.",
    breadcrumbHome: "Home", hindiNotice: "",
  },
  footer: { quickLinks: "Quick Links", specialities: "Our Services", contact: "Contact", policies: "Policies", privacy: "Privacy Notice", terms: "Terms of Use", cancellation: "Appointment & Cancellation Policy", consent: "Patient Consent Information", rights: "All rights reserved." },
  mobileBar: { home: "Home", call: "Call", whatsapp: "WhatsApp", book: "Book", directions: "Map" },
};

type Dict = typeof en;

const hi: Dict = {
  langName: "हिन्दी",
  switchTo: "English",
  skip: "मुख्य सामग्री पर जाएँ",
  nav: {
    home: "होम", about: "हमारे बारे में", specialities: "डिपार्टमेंट", doctors: "डॉक्टर", diagnostics: "जाँच और तकनीक",
    patientCare: "मरीज़ सेवाएँ", gallery: "गैलरी", resources: "स्वास्थ्य जानकारी", contact: "संपर्क करें", book: "अपॉइंटमेंट बुक करें",
    aboutHospital: "अस्पताल के बारे में", journey: "हमारी यात्रा", director: "डायरेक्टर परिचय", mission: "मिशन, विज़न और मूल्य",
    accreditation: "मान्यता", infrastructure: "आधारभूत संरचना", whyChoose: "पंकज ईएनटी क्यों",
    allSpecialities: "सभी डिपार्टमेंट और सेवाएँ", facilities: "सुविधाएँ और जाँच", equipment: "उपकरण और तकनीक",
    appointmentStatus: "अपॉइंटमेंट स्थिति", opdQueue: "ओपीडी टोकन कतार", insurance: "बीमा और टीपीए", ayushman: "आयुष्मान भारत",
    patientInfo: "मरीज़ जानकारी", portal: "पेशेंट लॉगिन / मेरा अकाउंट", healthEducation: "स्वास्थ्य शिक्षा", faqs: "आम सवाल",
    symptomGuide: "लक्षण गाइड", anatomy: "ईएनटी शरीर रचना", hearingCheck: "सुनने से जुड़े सवाल", menu: "मेनू", close: "बंद करें",
  },
  top: { hours: "ओपीडी समय: कन्फ़र्म करने के लिए कॉल करें", email: "ईमेल", call: "कॉल", emergency: "इमरजेंसी: 112 पर कॉल करें" },
  cta: { book: "अपॉइंटमेंट बुक करें", call: "अभी कॉल करें", whatsapp: "व्हाट्सऐप", directions: "रास्ता देखें", learnMore: "और जानें", viewAll: "सभी देखें", readMore: "आगे पढ़ें", viewProfile: "प्रोफ़ाइल देखें", contact: "संपर्क करें", explore: "देखें" },
  home: {
    highlightsTitle: "ईएनटी पर केंद्रित देखभाल", aboutEyebrow: "पंकज ईएनटी के बारे में", aboutTitle: "समर्पित नाक, कान एवं गला अस्पताल",
    aboutBody: "सिंगार नगर, आलमबाग, लखनऊ स्थित पंकज ईएनटी अस्पताल एक समर्पित ईएनटी अस्पताल है, जहाँ ऑडियोलॉजी डिपार्टमेंट, स्पीच थेरेपी, एंडोस्कोपी यूनिट, एलर्जी क्लिनिक, वर्टिगो क्लिनिक, हियरिंग-एड सेवाएँ और मेडिकल स्टोर उपलब्ध हैं। अस्पताल के डायरेक्टर डॉ. पंकज श्रीवास्तव हैं।",
    specialitiesEyebrow: "हमारे डिपार्टमेंट", specialitiesTitle: "कान, नाक, गला, सिर और गर्दन की विशेष देखभाल", specialitiesBody: "हमारे डिपार्टमेंट और उनमें उपलब्ध इलाज, क्लिनिक और जाँच सेवाओं को देखें।",
    symptomEyebrow: "लक्षण खोजक", symptomTitle: "पता नहीं किस डिपार्टमेंट में दिखाएँ?", symptomBody: "आप जो अनुभव कर रहे हैं उसे चुनें और जानें कि आमतौर पर कौन-सा ईएनटी डिपार्टमेंट इसकी जाँच करता है।",
    techEyebrow: "मेडिकल सुविधाएँ", techTitle: "जाँच और ऑपरेशन थिएटर तकनीक", doctorsEyebrow: "हमारे डॉक्टर", doctorsTitle: "आपके ईएनटी विशेषज्ञ",
    anatomyEyebrow: "इंटरैक्टिव शरीर रचना", anatomyTitle: "कान, नाक और गले को समझें", hearingEyebrow: "सुनने से जुड़ी देखभाल", hearingTitle: "सुनने की जाँच से कॉक्लियर इम्प्लांट तक",
    missionEyebrow: "हम किन बातों पर काम करते हैं", missionTitle: "हमारी देखभाल के मूल सिद्धांत", insuranceEyebrow: "बीमा और योजनाएँ", insuranceTitle: "कैशलेस, टीपीए और आयुष्मान भारत",
    galleryEyebrow: "अस्पताल गैलरी", galleryTitle: "पंकज ईएनटी अस्पताल की झलक", faqEyebrow: "स्वास्थ्य जागरूकता और सवाल", faqTitle: "आम सवालों के जवाब",
    bookEyebrow: "अपॉइंटमेंट", bookTitle: "अपॉइंटमेंट की रिक्वेस्ट भेजें", processEyebrow: "आपकी विज़िट", processTitle: "कदम-दर-कदम अच्छी ईएनटी देखभाल",
  },
  booking: {
    title: "अपॉइंटमेंट बुक करें", step: "चरण", speciality: "डिपार्टमेंट", doctor: "डॉक्टर", date: "तारीख", session: "समय", details: "आपकी जानकारी", review: "जाँचें",
    chooseSpeciality: "डिपार्टमेंट चुनें", chooseDoctor: "डॉक्टर चुनें", chooseDate: "तारीख चुनें", chooseSlot: "समय चुनें",
    noSlots: "इस तारीख पर ऑनलाइन उपलब्धता नहीं है। दूसरी तारीख चुनें या अस्पताल को कॉल करें।", loading: "उपलब्धता देखी जा रही है…",
    name: "मरीज़ का पूरा नाम", phone: "मोबाइल नंबर", email: "ईमेल (वैकल्पिक)", visitType: "विज़िट का प्रकार", newVisit: "पहली बार दिखाना", followUp: "फॉलो-अप",
    consent: "मैं सहमत हूँ कि पंकज ईएनटी अस्पताल इस जानकारी का इस्तेमाल मेरी अपॉइंटमेंट रिक्वेस्ट पर काम करने और मुझसे संपर्क करने के लिए कर सकता है, जैसा कि प्राइवेसी सूचना में बताया गया है।",
    noReports: "कृपया यहाँ मेडिकल रिपोर्ट या पूरी मेडिकल हिस्ट्री साझा न करें।", next: "आगे बढ़ें", back: "पीछे", submit: "रिक्वेस्ट भेजें", submitting: "भेजा जा रहा है…",
    successTitle: "अपॉइंटमेंट रिक्वेस्ट मिल गई", successBody: "यह एक रिक्वेस्ट है। हमारी रिसेप्शन टीम कन्फ़र्म करने के लिए आपको कॉल करेगी। अपना रेफरेंस नंबर सुरक्षित रखें।", reference: "रेफरेंस नंबर",
    status: "स्थिति", checkStatus: "स्थिति देखें", remaining: "जगह बाकी", full: "भरा हुआ", morning: "सुबह", afternoon: "दोपहर", evening: "शाम",
    fee: "कंसल्टेशन फीस", feeUnverified: "अस्पताल में देय।", unavailable: "ऑनलाइन बुकिंग अभी उपलब्ध नहीं है। कृपया अस्पताल को कॉल करें।",
    sessionRequestNote: "आप एक समय की रिक्वेस्ट कर रहे हैं। सही समय रिसेप्शन कॉल पर बताएगा।",
  },
  status: {
    requested: "बाकी", pending_confirmation: "बाकी", confirmed: "पक्का", checked_in: "चेक-इन", in_consultation: "कंसल्टेशन जारी",
    completed: "पूरा हो गया", cancelled: "रद्द", rescheduled: "समय बदला गया", no_show: "अनुपस्थित",
  },
  common: {
    representative: "प्रतीकात्मक चित्र", reviewPending: "अस्पताल की मेडिकल जाँच-पड़ताल (रिव्यू) अभी बाकी है।", reviewedBy: "मेडिकल रिव्यू",
    educational: "यह जानकारी सिर्फ़ समझने के लिए है। यह डॉक्टर को दिखाने की जगह नहीं ले सकती।", toBeConfirmed: "कन्फ़र्मेशन होनी है",
    required: "ज़रूरी", optional: "वैकल्पिक", search: "खोजें", noResults: "कोई नतीजा नहीं मिला।", loading: "लोड हो रहा है…", error: "कुछ गलत हो गया। कृपया दोबारा कोशिश करें या अस्पताल को कॉल करें।",
    breadcrumbHome: "होम", hindiNotice: "यह मेडिकल जानकारी अभी अंग्रेज़ी में है; हिन्दी अनुवाद अस्पताल के रिव्यू के बाद जोड़ा जाएगा।",
  },
  footer: { quickLinks: "त्वरित लिंक", specialities: "हमारी सेवाएँ", contact: "संपर्क", policies: "नीतियाँ", privacy: "प्राइवेसी सूचना", terms: "इस्तेमाल की शर्तें", cancellation: "अपॉइंटमेंट और कैंसिल करने की पॉलिसी", consent: "मरीज़ सहमति जानकारी", rights: "सर्वाधिकार सुरक्षित।" },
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
