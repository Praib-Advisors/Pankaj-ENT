// Verified hospital facts and CMS seed content. Every item records its source; unverified items are either
// stored unpublished (draft) or flagged `verified: false` so the UI shows a truthful "to be confirmed" state.
// Sources: pankajent.com (crawled 25 Nov 2026), INTERNAL-Pankaj-ENT-Research-and-Developer-Checklist.pdf (PDF-A),
// Pankaj-ENT-Hospital-Website-Proposal-PRAIB.pdf (PDF-B). See docs/hospital-knowledge-base.md.

export const HOSPITAL = {
  name: "Pankaj ENT Hospital",
  nameHi: "पंकज नाक, कान एवं गला अस्पताल",
  phone: "+918604832357",
  phoneDisplay: "+91 86048 32357",
  landline: "+915224010637",
  landlineDisplay: "0522-4010637",
  landline2: "+915224071220",
  landline2Display: "0522-4071220",
  whatsapp: "918604832357",
  email: "info@pankajent.com",
  // Street name confirmed by the hospital on 14 Dec 2026 (migration 0020; closes PDF-A finding #6).
  addressLine: "56-C, Seth Ghannumal Road, Singar Nagar, Alambagh",
  addressLineHi: "56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग",
  landmark: "Near Puran Nagar Chauraha",
  landmarkHi: "पूरन नगर चौराहे के पास",
  city: "Lucknow",
  state: "Uttar Pradesh",
  pincode: "226005",
  mapUrl: "https://maps.app.goo.gl/R5QhmUrmXgFtfi856",
  geo: { lat: 26.8080041, lng: 80.8964313 },
  social: { facebook: "https://www.facebook.com/pankajent", instagram: "https://www.instagram.com/drpankajsrivastavaentlucknow/" },
};

/** Hospital availability label. It describes the hospital, never an individual doctor: OPD timings are stated separately. */
export const OPEN_24X7 = { en: "Open 24×7 – All Days", hi: "24×7 खुला – सभी दिन" };

/** Services the hospital has not confirmed. Empty since 21 Dec 2026: the hospital asked that all ENT services are shown as its services
    (ENT specialist care in Lucknow covers ear, nose, throat, hearing, voice and head and neck surgery). Add a name here to hold a service back. */
export const UNCONFIRMED_SERVICES: string[] = [];

/** Pages held back from menus, the home page and the assistant. Empty: every published service page is featured. */
export const UNCONFIRMED_PAGE_SLUGS = new Set<string>();

/** 24x7 emergency and ambulance wording, confirmed by the hospital on 11 Dec 2026 (migration 0019; updated in 0020). */
export const EMERGENCY = {
  show_24x7: true,
  en: "Open 24×7 – All Days. Emergency ENT care and ambulance service are available at the hospital. Call +91 86048 32357. Doctors' OPD timings are separate. In a life-threatening emergency you can also call 112.",
  hi: "24×7 खुला – सभी दिन। अस्पताल में इमरजेंसी ईएनटी देखभाल और एम्बुलेंस सेवा उपलब्ध है। +91 86048 32357 पर कॉल करें। डॉक्टरों का ओपीडी समय अलग है। जानलेवा इमरजेंसी में 112 पर भी कॉल कर सकते हैं।",
};

/**
 * Figures the hospital has confirmed for public display. `null` = not supplied yet; the UI shows nothing for it
 * (never an estimate). Experience: "over 30 years" for Dr. Pankaj Srivastava on pankajent.com, confirmed 11 Dec 2026.
 */
/**
 * Each doctor's own OPD timing, as confirmed by the hospital on 22 Dec 2026. Shown on the doctor cards and profiles whenever
 * the weekly timetable (doctor_schedules) has no rows for that doctor, so a page never falls back to the hospital-wide text.
 */
type OpdRow = { days: { en: string; hi: string }; time: { en: string; hi: string } };
const MON_SAT = { en: "Monday to Saturday", hi: "सोमवार से शनिवार" };
const SUNDAY = { en: "Sunday", hi: "रविवार" };
const TEAM_OPD: OpdRow[] = [
  { days: MON_SAT, time: { en: "11:00 AM to 9:00 PM", hi: "सुबह 11:00 से रात 9:00 बजे तक" } },
  { days: SUNDAY, time: { en: "11:00 AM to 2:00 PM", hi: "सुबह 11:00 से दोपहर 2:00 बजे तक" } },
];
export const DOCTOR_OPD: Record<string, OpdRow[]> = {
  "dr-pankaj-srivastava": [
    { days: MON_SAT, time: { en: "11:00 AM to 6:00 PM", hi: "सुबह 11:00 से शाम 6:00 बजे तक" } },
    { days: SUNDAY, time: { en: "Closed", hi: "बंद" } },
  ],
  "dr-rishi-bhargav": TEAM_OPD,
  "dr-sunny-kumar": TEAM_OPD,
  "dr-kavita-sahu": TEAM_OPD,
  "dr-gargi-shukla": TEAM_OPD,
};
/** A doctor's OPD rows in one language, or null when the hospital has not given that doctor's timing. */
export function doctorOpd(slug: string, lang: "en" | "hi"): { days: string; time: string }[] | null {
  const rows = DOCTOR_OPD[slug];
  return rows ? rows.map((r) => ({ days: r.days[lang], time: r.time[lang] })) : null;
}
/** The same timing as one line of text (assistant replies). */
export function doctorOpdText(slug: string, lang: "en" | "hi"): string {
  return (doctorOpd(slug, lang) ?? []).map((r) => `${r.days}: ${r.time}`).join(lang === "hi" ? "। " : ". ");
}

export const HOSPITAL_FACTS: { experienceYears: string; happyPatients: string | null } = {
  experienceYears: "30+",
  happyPatients: null, // confirmed as a requirement, but the figure itself has not been supplied
};

export const SETTINGS: Array<{ key: string; value: unknown; description: string; verified: boolean }> = [
  { key: "hospital", value: HOSPITAL, description: "Name, contact numbers, email, address, map and social links (single source of truth).", verified: true },
  { key: "opd_hours", value: { verified: true, en: "OPD for Dr. Pankaj Srivastava: Monday to Saturday, 11:00 AM to 6:00 PM; closed on Sunday. OPD for the other doctors: Monday to Saturday, 11:00 AM to 9:00 PM; Sunday, 11:00 AM to 2:00 PM. Emergency: 24×7, all days.", hi: "डॉ. पंकज श्रीवास्तव का ओपीडी: सोमवार से शनिवार, सुबह 11:00 से शाम 6:00 बजे तक; रविवार को बंद। बाकी डॉक्टरों का ओपीडी: सोमवार से शनिवार, सुबह 11:00 से रात 9:00 बजे तक; रविवार, सुबह 11:00 से दोपहर 2:00 बजे तक। इमरजेंसी: 24×7, सभी दिन।", schedule_text: ["Dr. Pankaj Srivastava: Monday to Saturday, 11:00 AM to 6:00 PM; Sunday closed", "Other doctors: Monday to Saturday, 11:00 AM to 9:00 PM; Sunday, 11:00 AM to 2:00 PM", "Emergency: 24×7, all days"] }, description: "Public OPD hours text, confirmed by the hospital on 21 Dec 2026 (Sunday wording 22 Dec).", verified: true },
  { key: "emergency", value: EMERGENCY, description: "24x7 emergency ENT care and ambulance service, confirmed by the hospital (11 Dec 2026; closes PDF-A open decision #9).", verified: true },
  { key: "consultation_fee_paise", value: null, description: "Default consultation fee in paise. The client brief mentions INR 800 but it was not found on pankajent.com; set after hospital confirmation.", verified: false },
  { key: "booking", value: { mode: "session", advance_days: 30, min_notice_minutes: 120, cancel_cutoff_minutes: 120, max_requests_per_phone_per_day: 3 }, description: "Booking mode: 'session' (request for morning/evening session, reception confirms; PDF-B p.3) or 'timed' (specific slot).", verified: true },
  { key: "accreditation", value: { display: false, body: "NABH", programme: "SHCO", entity: "Pankaj ENT Clinic Private Limited", certificate: "SHCO-2023-0826", valid_from: "2023-06-01", valid_to: "2026-05-31", scope: ["Anesthesiology", "Otorhinolaryngology", "Audiometry", "Dispensary", "Speech & Language Therapy", "Ambulance"], note: "Listed validity has passed; display only after the renewed certificate is received (PDF-A #3)." }, description: "Accreditation details shown only when display=true and a current certificate is recorded.", verified: false },
  { key: "retention", value: { appointment_days: 180, enquiry_days: 180, notification_log_days: 90, audit_log_days: 730 }, description: "Data retention periods (PDF-A §3 default 180 days; configurable).", verified: true },
  { key: "privacy_notice_version", value: "2026-12-approved-1", description: "Version of the privacy notice shown with consent checkboxes (approved by the hospital 11 Dec 2026).", verified: true },
  { key: "director_message", value: { verified: false, en: "", hi: "" }, description: "Director's message text. Awaiting the hospital's own approved wording.", verified: false },
];

export const FEATURE_FLAGS: Array<{ key: string; enabled: boolean; description: string; requires?: string }> = [
  { key: "online_booking", enabled: true, description: "Public appointment request form and slot availability." },
  { key: "opd_tokens", enabled: true, description: "Digital OPD token queue (reception check-in, public token board)." },
  { key: "patient_portal", enabled: true, description: "Patient portal (requires an approved OTP provider to sign in).", requires: "MSG91_AUTH_KEY + MSG91_OTP_TEMPLATE_ID" },
  { key: "hearing_questionnaire", enabled: true, description: "Educational hearing questionnaire (no score, no diagnosis)." },
  { key: "hearing_audio_screening", enabled: false, description: "Headphone tone screening. Keep OFF until clinically reviewed and calibration limits are approved." },
  { key: "assistant_llm", enabled: false, description: "Use an external AI provider for the information assistant. OFF = offline FAQ assistant only.", requires: "AI_API_KEY + approved privacy framework" },
  { key: "notifications_email", enabled: true, description: "Send email notifications when an email provider is configured.", requires: "RESEND_API_KEY" },
  { key: "notifications_sms", enabled: true, description: "Send SMS notifications when an SMS provider is configured.", requires: "MSG91_AUTH_KEY" },
  { key: "whatsapp_automation", enabled: false, description: "WhatsApp Cloud API automation (confirmations, reminders, menus).", requires: "Approved Meta Business credentials, templates and consent" },
  { key: "online_payment", enabled: false, description: "Razorpay consultation payments. Keep OFF until payment and refund workflow is approved.", requires: "RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET + RAZORPAY_WEBHOOK_SECRET" },
  { key: "testimonials_public", enabled: false, description: "Show consented testimonials publicly. NMC guideline review required before enabling." },
  { key: "hindi_site", enabled: true, description: "Hindi (/hi) pages and language switch." },
  { key: "google_reviews", enabled: false, description: "Show the hospital's Google rating and the reviews Google returns (Places API, max 5) on the home and Patient Reviews pages. OFF = links to Google only.", requires: "GOOGLE_PLACES_API_KEY + GOOGLE_PLACE_ID, Google Cloud billing approval, and the hospital's sign-off on showing reviews (NMC advertising rules)" },
];

export const SPECIALITIES = [
  { slug: "ear-hearing-balance", name: "Ear, Hearing & Balance", nameHi: "कान, सुनना और बैलेंस", icon: "ear", image: "/media/photo-ent-examination.webp", summary: "Ear pain, infection and discharge, hearing loss, tinnitus and vertigo, with hearing tests, hearing aids, ear surgery and cochlear implants.", summaryHi: "कान दर्द, इन्फेक्शन, कान बहना, कम सुनाई देना, टिनिटस और वर्टिगो की देखभाल, सुनने की जाँच, हियरिंग एड, कान की सर्जरी और कॉक्लियर इम्प्लांट सहित।" },
  { slug: "nose-sinus", name: "Nose & Sinus", nameHi: "नाक और साइनस", icon: "wind", image: "/media/photo-allergy-exam.webp", summary: "Nasal blockage, sinusitis, allergy, DNS, polyps, nosebleeds and loss of smell, with nasal endoscopy, septoplasty and sinus surgery (FESS).", summaryHi: "नाक बंद रहना, साइनसाइटिस, एलर्जी, DNS, पॉलिप, नकसीर और सूँघने की क्षमता कम होना, नेज़ल एंडोस्कोपी, सेप्टोप्लास्टी और साइनस सर्जरी (FESS) सहित।" },
  { slug: "throat-voice-speech", name: "Throat, Voice & Speech", nameHi: "गला, आवाज़ और बोली", icon: "mic-vocal", image: "/media/web-throat-examination.webp", summary: "Sore throat, tonsils, adenoids, acid reflux, hoarseness and swallowing difficulty, with laryngoscopy, laser procedures, voice clinic and speech therapy.", summaryHi: "गले में दर्द, टॉन्सिल, एडेनॉइड, एसिड रिफ्लक्स, आवाज़ बैठना और निगलने में दिक्कत, लैरिंगोस्कोपी, लेज़र प्रक्रियाएँ, वॉइस क्लिनिक और स्पीच थेरेपी सहित।" },
  { slug: "head-neck", name: "Head & Neck", nameHi: "सिर और गर्दन", icon: "shield-plus", image: "/media/web-neck-examination.webp", summary: "Assessment of neck lumps, thyroid swelling, salivary gland disorders and head and neck tumours, with sialendoscopy for blocked salivary ducts.", summaryHi: "गर्दन की गांठ, थायरॉयड की सूजन, लार ग्रंथि की बीमारी और सिर-गर्दन के ट्यूमर की जाँच; लार नली की रुकावट के लिए सायलेंडोस्कोपी।" },
];

export const DOCTORS = [
  {
    slug: "dr-pankaj-srivastava",
    fullName: "Dr. Pankaj Srivastava",
    fullNameHi: "डॉ. पंकज श्रीवास्तव",
    designation: "Director, Pankaj ENT Hospital · Senior Consultant ENT & Head and Neck Surgeon",
    designationHi: "डायरेक्टर, पंकज ईएनटी अस्पताल · वरिष्ठ कंसल्टेंट ईएनटी और सिर-गर्दन सर्जन",
    qualifications: "M.B.B.S., M.S. (ENT)",
    languages: "Hindi, English",
    photo: "/media/photo-director.webp",
    photoAlt: "Dr. Pankaj Srivastava, Director, in his ENT consultation room",
    status: "active" as const,
    specialities: ["ear-hearing-balance", "nose-sinus", "throat-voice-speech", "head-neck"],
    verificationNote: "Medical registration (SMR/NMR) number, OPD days/timings and the single spelling of the surname (Srivastava/Shrivastava) to be confirmed by the hospital (PDF-A #6, PDF-B p.4). Experience: 30+ years, confirmed by the hospital (11 Dec 2026).",
    bio: "Dr. Pankaj Srivastava is the Director of Pankaj ENT Hospital and a Senior Consultant ENT and Head & Neck Surgeon in Lucknow. He completed his MBBS and MS (ENT) at King George's Medical College, Lucknow, where he was awarded Best Postgraduate Student of the Year (1997) and later served as Chief Resident in the ENT Department. His clinical work covers ear, nose and throat surgery, hearing care including cochlear implantation, sialendoscopy and head and neck surgery.",
    bioHi: "डॉ. पंकज श्रीवास्तव पंकज ईएनटी अस्पताल के डायरेक्टर और लखनऊ के सीनियर ईएनटी और हेड-नेक सर्जन हैं। उन्होंने किंग जॉर्ज मेडिकल कॉलेज, लखनऊ से एमबीबीएस और एमएस (ईएनटी) किया, जहाँ उन्हें साल 1997 का सबसे अच्छा पोस्टग्रेजुएट छात्र चुना गया और बाद में वे ईएनटी डिपार्टमेंट में चीफ़ रेज़िडेंट रहे। वे कान, नाक और गले की सर्जरी, कॉक्लियर इम्प्लांट समेत सुनने की देखभाल, सायलेंडोस्कोपी और सिर-गर्दन की सर्जरी करते हैं।",
    profile: {
      hi: {"education": [{"degree": "इंटरमीडिएट", "institution": "गवर्नमेंट इंटर कॉलेज", "note": "ऑनर्स के साथ पास; राष्ट्रीय छात्रवृत्ति (नेशनल स्कॉलरशिप) मिली"}, {"degree": "एम.बी.बी.एस.", "institution": "किंग जॉर्ज मेडिकल कॉलेज, लखनऊ", "note": "CPMT (उ.प्र.) में 27वीं रैंक; पढ़ाई में चार सिल्वर और एक गोल्ड मेडल"}, {"degree": "एम.एस. (ईएनटी)", "institution": "किंग जॉर्ज मेडिकल कॉलेज, लखनऊ", "year": 1997, "note": "साल 1997 के सबसे अच्छे पोस्टग्रेजुएट छात्र; बाद में ईएनटी डिपार्टमेंट में चीफ़ रेज़िडेंट"}], "training": ["कॉक्लियर इम्प्लांट, वुर्ज़बर्ग यूनिवर्सिटी, जर्मनी", "लेज़र ईएनटी सर्जरी, सियोल, कोरिया", "माइक्रो ईयर सर्जरी, सिंगापुर", "माइक्रो ईयर सर्जरी, हाउस ईयर इंस्टिट्यूट, अमेरिका", "डिजिटल हियरिंग एड, कोपेनहेगन, डेनमार्क", "माइक्रो ईयर सर्जरी, ज़्यूरिख, स्विट्ज़रलैंड"], "memberships": ["एसोसिएशन ऑफ़ ओटोलैरिंगोलॉजिस्ट्स ऑफ़ इंडिया (AOI)", "इंडियन मेडिकल एसोसिएशन (IMA)", "कॉक्लियर इम्प्लांट ग्रुप ऑफ़ इंडिया", "न्यूरो-इक्विलिब्रियोमेट्रिक सोसाइटी ऑफ़ इंडिया", "AOI लखनऊ, सेक्रेटरी (2014), बाद में वाइस प्रेसिडेंट"], "academic": ["कॉन्फ्रेंस में 12 रिसर्च पेपर पेश किए", "राष्ट्रीय जर्नल में 30 से ज़्यादा वैज्ञानिक लेख", "कॉक्लियर इम्प्लांट और सायलेंडोस्कोपी पर राष्ट्रीय वर्कशॉप आयोजित कीं; कई कॉन्फ्रेंस में फ़ैकल्टी और वक्ता", "100 से ज़्यादा राष्ट्रीय और अंतरराष्ट्रीय वर्कशॉप और कॉन्फ्रेंस में हिस्सा", "लाइव ऑपरेशन करके दिखाना (सर्जिकल डेमॉन्स्ट्रेशन) और ईएनटी सर्जनों को सिखाना", "उत्तर प्रदेश में निजी क्षेत्र में कॉक्लियर इम्प्लांट कार्यक्रम शुरू किया"], "community": ["गाँवों में मुफ़्त ओपीडी और सेहत जागरूकता कैंप", "अस्पताल में छोटी अवधि की ट्रेनिंग से ईएनटी सर्जनों को सिखाते हैं"], "other_roles": ["डायरेक्टर, लखनऊ HBOT क्लिनिक (अलग जगह; HBOT को पंकज ईएनटी अस्पताल की सेवा के रूप में नहीं बताया गया है)"], "areas": ["कान की सर्जरी और सुनना वापस लाने का इलाज", "कॉक्लियर इम्प्लांट", "साइनस और नाक की दूरबीन वाली सर्जरी", "लेज़र और वोकल कॉर्ड की सर्जरी", "सायलेंडोस्कोपी", "सिर और गर्दन की सर्जरी", "चक्कर (वर्टिगो) की जाँच"]},
      education: [
        { degree: "Intermediate", institution: "Government Inter College", note: "Passed with honours; received a national scholarship" },
        { degree: "M.B.B.S.", institution: "King George's Medical College, Lucknow", note: "Ranked 27th in the CPMT (U.P.); four silver medals and one gold medal for academic achievement" },
        { degree: "M.S. (ENT)", institution: "King George's Medical College, Lucknow", year: 1997, note: "Best Postgraduate Student of the Year, 1997; subsequently Chief Resident, ENT Department" },
      ],
      training: [
        "Cochlear Implant, University of Würzburg, Germany",
        "Laser ENT Surgery, Seoul, Korea",
        "Micro Ear Surgery, Singapore",
        "Micro Ear Surgery, House Ear Institute, USA",
        "Digital Hearing Aid, Copenhagen, Denmark",
        "Micro Ear Surgery, Zurich, Switzerland",
      ],
      memberships: [
        "Association of Otolaryngologists of India (AOI)",
        "Indian Medical Association (IMA)",
        "Cochlear Implant Group of India",
        "Neuro-Equilibriometric Society of India",
        "AOI Lucknow, Secretary (2014), later Vice President",
      ],
      academic: [
        "Presented 12 research papers at conferences",
        "More than 30 scientific articles published in national journals",
        "Conducted national workshops on cochlear implants and sialendoscopy; faculty and speaker at numerous conferences",
        "Participated in over 100 national and international workshops and conferences",
        "Live surgical demonstrations and mentoring of ENT surgeons",
        "Introduced a cochlear implant programme in a private-sector setup in Uttar Pradesh",
      ],
      community: [
        "Conducts free rural OPDs and health awareness camps",
        "Mentors ENT surgeons through short-term training programmes at the hospital",
      ],
      other_roles: ["Director, Lucknow HBOT Clinic (a separate facility; HBOT is not presented as a Pankaj ENT Hospital service)"],
      areas: ["Ear surgery and hearing restoration", "Cochlear implantation", "Endoscopic sinus and nasal surgery", "Laser and microlaryngeal surgery", "Sialendoscopy", "Head and neck surgery", "Vertigo evaluation"],
    },
    source: "https://pankajent.com/about-us/",
  },
  {
    slug: "dr-rishi-bhargav",
    fullName: "Dr. Rishi Bhargav",
    fullNameHi: "डॉ. ऋषि भार्गव",
    designation: "Anaesthetist",
    designationHi: "एनेस्थेटिस्ट (बेहोशी विशेषज्ञ)",
    qualifications: "M.D.",
    languages: "Hindi, English",
    photo: "/media/photo-dr-rishi-bhargav.webp",
    photoAlt: "Dr. Rishi Bhargav, Anaesthetist",
    status: "active" as const,
    specialities: [] as string[],
    verificationNote: "Qualifications, registration and timings to be supplied. Not bookable online until a schedule is confirmed.",
    bio: "Dr. Rishi Bhargav is the anaesthetist at Pankaj ENT Hospital. He looks after anaesthesia and patient monitoring for ENT procedures in the operation theatre.",
    bioHi: "डॉ. ऋषि भार्गव पंकज ईएनटी अस्पताल में एनेस्थेटिस्ट हैं। वे ऑपरेशन थिएटर में ईएनटी प्रक्रियाओं के दौरान बेहोशी और मरीज़ की निगरानी देखते हैं।",
    profile: {},
    source: "Supplied by the hospital on 21 Dec 2026 (WhatsApp, with photograph).",
  },
  {
    slug: "dr-sunny-kumar",
    fullName: "Dr. Sunny Kumar",
    fullNameHi: "डॉ. सनी कुमार",
    designation: "Dental Surgeon",
    designationHi: "डेंटल सर्जन",
    qualifications: "",
    languages: "Hindi, English",
    photo: "/media/photo-dr-sunny-kumar.webp",
    photoAlt: "Dr. Sunny Kumar, Dentist",
    status: "active" as const,
    specialities: [] as string[],
    verificationNote: "Name, role (Dental Surgeon) and photographs supplied by the hospital on 21 Dec 2026. Qualifications, registration and timings to be supplied. Not bookable online until a schedule is confirmed.",
    bio: "Dr. Sunny Kumar is the dental surgeon at Pankaj ENT Hospital and provides the hospital's dental consultations and treatments.",
    bioHi: "डॉ. सनी कुमार पंकज ईएनटी अस्पताल में डेंटल सर्जन हैं और अस्पताल में दाँतों की जाँच और इलाज करते हैं।",
    profile: {},
    source: "Supplied by the hospital on 21 Dec 2026 (WhatsApp, with photograph).",
  },
  {
    slug: "dr-kavita-sahu",
    fullName: "Dr. Kavita Sahu",
    fullNameHi: "डॉ. कविता साहू",
    designation: "ENT Doctor, Pankaj ENT Team",
    designationHi: "ईएनटी डॉक्टर, पंकज ईएनटी टीम",
    qualifications: "",
    languages: "Hindi, English",
    photo: "/media/photo-dr-kavita-sahu.webp",
    photoAlt: "Dr. Kavita Sahu, ENT doctor",
    status: "active" as const,
    specialities: [] as string[],
    verificationNote: "Qualifications, registration and timings to be supplied. Not bookable online until a schedule is confirmed.",
    bio: "Dr. Kavita Sahu is an ENT doctor in the Pankaj ENT Hospital team.",
    bioHi: "डॉ. कविता साहू पंकज ईएनटी अस्पताल की टीम में ईएनटी डॉक्टर हैं।",
    profile: {},
    source: "Supplied by the hospital on 21 Dec 2026 (WhatsApp, with photograph).",
  },
  {
    slug: "dr-gargi-shukla",
    fullName: "Dr. Gargi Shukla",
    fullNameHi: "डॉ. गार्गी शुक्ला",
    designation: "ENT Doctor, Pankaj ENT Team",
    designationHi: "ईएनटी डॉक्टर, पंकज ईएनटी टीम",
    qualifications: "",
    languages: "Hindi, English",
    photo: "/media/photo-dr-gargi-shukla.webp",
    photoAlt: "Dr. Gargi Shukla, ENT doctor",
    status: "active" as const,
    specialities: [] as string[],
    verificationNote: "Qualifications, registration and timings to be supplied. Not bookable online until a schedule is confirmed.",
    bio: "Dr. Gargi Shukla is an ENT doctor in the Pankaj ENT Hospital team.",
    bioHi: "डॉ. गार्गी शुक्ला पंकज ईएनटी अस्पताल की टीम में ईएनटी डॉक्टर हैं।",
    profile: {},
    source: "Supplied by the hospital on 21 Dec 2026 (WhatsApp, with photograph).",
  },
  {
    slug: "dr-ayush-agrawal",
    fullName: "Dr. Ayush Agrawal",
    fullNameHi: "डॉ. आयुष अग्रवाल",
    designation: "",
    designationHi: "",
    qualifications: "M.S. (Otorhinolaryngology)",
    languages: "Hindi, English",
    photo: null,
    photoAlt: "Dr. Ayush Agrawal",
    status: "draft" as const,
    specialities: [] as string[],
    verificationNote: "Profile text taken from the thyroidectomy and tympanoplasty pages of pankajent.com. Keep as DRAFT (not public) until the hospital confirms Dr. Agrawal is currently associated with it, and supplies the role, UP Medical Council registration number and OPD timings.",
    bio: "Dr. Ayush Agrawal holds an MS in Otorhinolaryngology from Hind Institute of Medical Sciences, Sitapur, and is registered with the UP Medical Council. He is certified in Advanced Life Support and Basic Life Support, with clinical grounding in ENT and head and neck conditions.",
    bioHi: "डॉ. आयुष अग्रवाल ने हिंद इंस्टिट्यूट ऑफ़ मेडिकल साइंसेज़, सीतापुर से एमएस (ईएनटी) किया है और वे यूपी मेडिकल काउंसिल में रजिस्टर्ड हैं। उनके पास एडवांस्ड लाइफ़ सपोर्ट और बेसिक लाइफ़ सपोर्ट का प्रमाणपत्र है, और कान, नाक, गले व सिर-गर्दन की बीमारियों का क्लिनिकल अनुभव है।",
    profile: {
      education: [{ degree: "M.S. (Otorhinolaryngology)", institution: "Hind Institute of Medical Sciences, Sitapur" }],
      training: ["Advanced Life Support (ALS) certification", "Basic Life Support (BLS) certification"],
      hi: { education: [{ degree: "एम.एस. (ईएनटी)", institution: "हिंद इंस्टिट्यूट ऑफ़ मेडिकल साइंसेज़, सीतापुर" }], training: ["एडवांस्ड लाइफ़ सपोर्ट (ALS) प्रमाणपत्र", "बेसिक लाइफ़ सपोर्ट (BLS) प्रमाणपत्र"] },
    },
    source: "Client asset folder: assets/originals/doctors/479-dr-ayush.webp",
  },
];

export const FACILITIES = [
  { slug: "audiology", name: "Audiology & Hearing Assessment", nameHi: "ऑडियोलॉजी और सुनने की जाँच", category: "diagnostic", summaryHi: "साउंड-प्रूफ़ बूथ में सुनने के टेस्ट: प्योर टोन ऑडियोमेट्री, इम्पीडेंस, फ्री-फ़ील्ड, OAE और BERA, नवजात बच्चों के सुनने की जाँच भी।", image: "/media/photo-audiometry.webp", summary: "Sound-treated testing for Pure Tone Audiometry, impedance, free-field audiometry, OAE and BERA, including hearing assessment of newborn infants." },
  { slug: "vertigo-clinic", name: "Vertigo Clinic", nameHi: "वर्टिगो क्लिनिक", category: "clinic", summaryHi: "चक्कर और बैलेंस की दिक्कत वाले मरीज़ों की पूरी जाँच।", image: "/media/photo-vertigo-clinic.webp", summary: "A complete work-up for patients with vertigo and balance problems." },
  { slug: "endoscopy", name: "Endoscopy Unit", nameHi: "एंडोस्कोपी यूनिट", category: "diagnostic", summaryHi: "HD कैमरा सिस्टम से नाक, साइनस, कान, गले और वॉइस बॉक्स की एंडोस्कोपी।", image: "/media/photo-endoscopy-unit.webp", summary: "Diagnostic ENT endoscopy with an HD camera system for the nose, sinuses, ear, throat and voice box." },
  { slug: "operation-theatre", name: "Operation Theatre", nameHi: "ऑपरेशन थिएटर", category: "surgical", summaryHi: "ईएनटी ऑपरेशन थिएटर, जिसमें ऑपरेटिंग माइक्रोस्कोप, एंडोस्कोपिक सिस्टम, बेहोशी की मशीन और मरीज़ पर नज़र रखने की सुविधा है।", image: "/media/photo-operation-theatre.webp", summary: "ENT operation theatre with operating microscopes, endoscopic systems, anaesthesia workstation and patient monitoring." },
  { slug: "speech-therapy", name: "Speech Therapy & AVT", nameHi: "स्पीच थेरेपी और AVT", category: "clinic", summaryHi: "बोलने, भाषा और इम्प्लांट के बाद की ट्रेनिंग के लिए स्पीच थेरेपिस्ट और ऑडिटरी वर्बल ट्रेनर।", image: "/media/illus-ent-exam-child.webp", summary: "Speech therapist and auditory verbal trainer for speech, language and post-implant rehabilitation." },
  { slug: "voice-clinic", name: "Voice Clinic", nameHi: "वॉइस क्लिनिक", category: "clinic", summaryHi: "आवाज़ और वोकल कॉर्ड की दिक्कतों की जाँच, स्ट्रोबोस्कोपी के साथ।", image: "/media/photo-voice-clinic.webp", summary: "Evaluation of voice and vocal cord disorders including stroboscopy." },
  { slug: "allergy-clinic", name: "Allergy Clinic", nameHi: "एलर्जी क्लिनिक", category: "clinic", summaryHi: "नाक की एलर्जी की जाँच और इलाज।", image: "/media/photo-allergy-exam.webp", summary: "Evaluation and management of nasal allergy." },
  { slug: "medical-store", name: "Medical Store / Dispensary", nameHi: "मेडिकल स्टोर", category: "support", summaryHi: "अस्पताल की वेबसाइट पर परिसर में मेडिकल स्टोर बताया गया है, और NABH के दायरे की सूची में दवाखाना भी शामिल है।", image: null, summary: "An on-site medical store is listed on the hospital website and dispensary is included in the NABH scope listing." },
  { slug: "ambulance", name: "Ambulance", nameHi: "एम्बुलेंस", category: "support", image: "/media/hospital-exterior-dusk.webp", summary: "Open 24×7 – All Days. Ambulance service and emergency ENT care are available at the hospital. Call +91 86048 32357.", summaryHi: "24×7 खुला – सभी दिन। अस्पताल में एम्बुलेंस सेवा और इमरजेंसी ईएनटी देखभाल उपलब्ध है। +91 86048 32357 पर कॉल करें।" },
  // Added Dec 2026 after the hospital confirmed them (migration 0019).
  { slug: "hearing-aid-trial", name: "Hearing Aid Trial", nameHi: "हियरिंग एड ट्रायल", category: "clinic", image: "/media/photo-hearing-aid-fitting.webp", summary: "After your hearing test, try a hearing aid with guidance from the audiology team before you decide.", summaryHi: "सुनने की जाँच के बाद, निर्णय लेने से पहले ऑडियोलॉजी टीम के मार्गदर्शन में हियरिंग एड आज़माएँ।" },
  { slug: "hearing-aid-programming", name: "Hearing Aid Programming", nameHi: "हियरिंग एड प्रोग्रामिंग", category: "clinic", image: "/media/photo-hearing-aid-counselling.webp", summary: "Digital hearing aids are programmed to your hearing test results and fine-tuned at follow-up visits.", summaryHi: "डिजिटल हियरिंग एड को आपकी सुनने की जाँच के नतीजों के हिसाब से प्रोग्राम किया जाता है और फॉलो-अप में समायोजित किया जाता है।" },
  { slug: "sleep-lab", name: "Sleep Lab for Snoring", nameHi: "खर्राटों के लिए स्लीप लैब", category: "diagnostic", image: "/media/illus-sleep-study.webp", summary: "Sleep study for snoring and suspected sleep apnea, recording breathing and oxygen levels during sleep to guide treatment.", summaryHi: "खर्राटे और स्लीप एपनिया की आशंका में स्लीप स्टडी: नींद के दौरान साँस और ऑक्सीजन रिकॉर्ड कर इलाज तय करने में मदद।" },
  { slug: "ear-ct-diagnostics", name: "Ear CT & Diagnostic Testing", nameHi: "कान का सीटी स्कैन और जाँच", category: "diagnostic", image: "/media/illus-ear-ct-testing.webp", summary: "CT scan of the ear (temporal bone) and related diagnostic tests when the ENT specialist advises them, for example before ear surgery.", summaryHi: "ईएनटी विशेषज्ञ की सलाह पर कान (टेम्पोरल बोन) का सीटी स्कैन और संबंधित जाँचें, जैसे कान की सर्जरी से पहले।" },
  { slug: "ear-nose-piercing", name: "Ear & Nose Piercing", nameHi: "कान और नाक छिदवाना", category: "clinic", image: "/media/illus-ear-piercing.webp", summary: "Ear and nose piercing done at the hospital by the clinical team, with aftercare advice.", summaryHi: "अस्पताल में क्लिनिकल टीम द्वारा कान और नाक छिदवाना, बाद की देखभाल की सलाह के साथ।" },
  { slug: "insurance-desk", name: "Insurance & TPA Desk", nameHi: "बीमा और टीपीए डेस्क", category: "support", summaryHi: "जुड़ी हुई बीमा कंपनियों और TPA के साथ कैशलेस और रीइम्बर्समेंट में मदद।", image: "/media/photo-tpa-desk.webp", summary: "Guidance on cashless and reimbursement processes with empanelled insurers and TPAs." },
];

export const EQUIPMENT = [
  { slug: "anaesthesia-workstation", facility: "operation-theatre", name: "Anaesthesia workstation", manufacturer: "GE", description: "Anaesthesia delivery and ventilation workstation used during surgery under general anaesthesia.", usedFor: "General anaesthesia for ENT surgery", nameHi: "बेहोशी (एनेस्थीसिया) की मशीन", descriptionHi: "पूरी बेहोशी वाले ऑपरेशन में बेहोशी और साँस देने के लिए मशीन।", usedForHi: "ईएनटी ऑपरेशन में पूरी बेहोशी", image: "/media/ot-equipment.webp", sourceNote: "Listed as 'GE Latest Anesthesia Station' on pankajent.com/case-details/" },
  { slug: "multipara-monitors", facility: "operation-theatre", name: "Multi-parameter patient monitors", manufacturer: "L&T", description: "Continuous monitoring of vital signs such as ECG, oxygen saturation and blood pressure during procedures.", usedFor: "Intra-operative and recovery monitoring", nameHi: "मरीज़ पर नज़र रखने वाले मॉनिटर", descriptionHi: "ऑपरेशन के दौरान ECG, ऑक्सीजन और ब्लड प्रेशर जैसी चीज़ों पर लगातार नज़र रखते हैं।", usedForHi: "ऑपरेशन के समय और बाद में निगरानी", image: "/media/ot-portrait.webp", sourceNote: "Listed as 'L&T Multi-Para monitors'" },
  { slug: "operating-microscopes", facility: "operation-theatre", name: "Operating microscopes with multiple display units", manufacturer: "Carl Zeiss", description: "Surgical microscopes providing magnified, illuminated views for microscopic ear and laryngeal surgery, with display units for the surgical team.", usedFor: "Micro-ear surgery, microlaryngeal surgery", nameHi: "कई स्क्रीन वाले ऑपरेटिंग माइक्रोस्कोप", descriptionHi: "कान और वॉइस बॉक्स के बारीक ऑपरेशन में हिस्से को बड़ा और रोशनी में दिखाते हैं, पूरी टीम के लिए स्क्रीन के साथ।", usedForHi: "कान की माइक्रो सर्जरी, वोकल कॉर्ड की सर्जरी", image: "/media/ot-microscope-surgery.webp", sourceNote: "Listed as 'Carl Zeis sensara operating microscopes with multiple display unit', exact model to be confirmed" },
  { slug: "endoscopic-system", facility: "endoscopy", name: "Endoscopic system with HD camera", manufacturer: "KARL STORZ", description: "Rigid endoscopes, light source, HD camera and monitor for diagnostic endoscopy and endoscopic sinus surgery.", usedFor: "Nasal, sinus, ear and laryngeal endoscopy; FESS", nameHi: "HD कैमरे वाला एंडोस्कोपी सिस्टम", descriptionHi: "जाँच वाली एंडोस्कोपी और साइनस के ऑपरेशन के लिए दूरबीन, रोशनी, HD कैमरा और स्क्रीन।", usedForHi: "नाक, साइनस, कान और वॉइस बॉक्स की एंडोस्कोपी; FESS", image: "/media/endoscopy-system.webp", sourceNote: "Listed as 'STORZ TOPLINE endoscopic system with monitor Spykar HD Camera System', camera model to be confirmed" },
  { slug: "microdebrider", facility: "operation-theatre", name: "Microdebrider for sinus surgery", manufacturer: "Medtronic", description: "A powered instrument that removes soft tissue such as polyps with precision during endoscopic sinus surgery.", usedFor: "Endoscopic sinus surgery, polypectomy", nameHi: "साइनस सर्जरी का माइक्रोडिब्राइडर", descriptionHi: "बिजली से चलने वाला बारीक औज़ार, जो साइनस ऑपरेशन में पॉलिप जैसा नरम हिस्सा सफ़ाई से निकालता है।", usedForHi: "साइनस का दूरबीन वाला ऑपरेशन, पॉलिप निकालना", image: "/media/ot-complete.webp", sourceNote: "Listed as 'Medtronic microdebrider for Sinus surgeries'" },
  { slug: "stroboscope", facility: "voice-clinic", name: "Stroboscope", manufacturer: "KARL STORZ", description: "Uses synchronised flashing light to show vocal fold vibration in slow motion for voice assessment.", usedFor: "Voice clinic evaluation", nameHi: "स्ट्रोबोस्कोप", descriptionHi: "तालमेल से चमकती रोशनी से वोकल कॉर्ड का हिलना धीमी गति में दिखाता है, ताकि आवाज़ की जाँच हो सके।", usedForHi: "वॉइस क्लिनिक में जाँच", image: "/media/photo-endoscopy-tower.webp", sourceNote: "Listed as 'STORZ Stroboscope'" },
  { slug: "coblator", facility: "operation-theatre", name: "Coblation units", manufacturer: null, description: "Radiofrequency-based coblation system used in selected tonsil, adenoid and airway procedures.", usedFor: "Selected throat and airway procedures", nameHi: "कोब्लेशन मशीन", descriptionHi: "रेडियोफ्रीक्वेंसी वाली मशीन, जो टॉन्सिल, एडेनॉइड और साँस की नली के कुछ ऑपरेशन में इस्तेमाल होती है।", usedForHi: "गले और साँस की नली के कुछ ऑपरेशन", image: "/media/ot-wide.webp", sourceNote: "Listed as 'System Coblator Units', manufacturer to be confirmed" },
  { slug: "co2-laser", facility: "operation-theatre", name: "CO₂ laser with micromanipulator", manufacturer: null, description: "Surgical CO₂ laser coupled to the operating microscope through a micromanipulator for precise laryngeal and selected nasal procedures.", usedFor: "Laser microlaryngeal surgery", nameHi: "माइक्रोमैनिपुलेटर वाला CO₂ लेज़र", descriptionHi: "ऑपरेटिंग माइक्रोस्कोप से जुड़ा सर्जिकल CO₂ लेज़र, वॉइस बॉक्स और नाक के कुछ बारीक ऑपरेशन के लिए।", usedForHi: "लेज़र से वोकल कॉर्ड की सर्जरी", image: "/media/laser-unit.webp", sourceNote: "Listed as 'LOKTAL radiofrequency CO2 Laser with micromanupulator', manufacturer/model to be confirmed" },
];

type FaqSeed = { category: string; q: string; a: string; qHi?: string; aHi?: string; keywords: string };
export const GENERAL_FAQS: FaqSeed[] = [
  { category: "appointment", q: "How do I book an appointment?", a: "Use the Book Appointment page: choose the consultation and an available date and time, log in or create a patient account, and confirm. Your appointment is confirmed at once and you receive a reference number and appointment slip. You can pay online or at the hospital. You can also call +91 86048 32357.", qHi: "अपॉइंटमेंट कैसे बुक करें?", aHi: "बुक अपॉइंटमेंट पेज पर कंसल्टेशन और खाली तारीख-समय चुनें, लॉग इन करें या पेशेंट अकाउंट बनाएँ, और कन्फ़र्म करें। अपॉइंटमेंट तुरंत पक्का हो जाता है और आपको रेफरेंस नंबर और अपॉइंटमेंट स्लिप मिलती है। फ़ीस ऑनलाइन या अस्पताल में दे सकते हैं। आप +91 86048 32357 पर कॉल भी कर सकते हैं।", keywords: "book appointment booking request opd reserve बुक अपॉइंटमेंट" },
  { category: "appointment", q: "Is my appointment confirmed when I book online?", a: "Yes. When you book an available time on the Book Appointment page, the appointment is confirmed at once with a reference number and appointment slip. You can check it anytime on the Appointment Status page using your reference number and mobile number.", qHi: "क्या ऑनलाइन बुक करते ही अपॉइंटमेंट पक्का हो जाता है?", aHi: "हाँ। बुक अपॉइंटमेंट पेज पर खाली समय चुनकर बुक करते ही अपॉइंटमेंट तुरंत पक्का हो जाता है और रेफरेंस नंबर व अपॉइंटमेंट स्लिप मिलती है। रेफरेंस नंबर और मोबाइल नंबर से अपॉइंटमेंट स्टेटस पेज पर कभी भी देख सकते हैं।", keywords: "confirm confirmation status pending पुष्टि" },
  { category: "appointment", q: "How can I cancel or reschedule my appointment?", a: "Open the Appointment Status page, enter your reference number and mobile number, and choose Cancel or Reschedule. You can also call the hospital.", qHi: "अपॉइंटमेंट रद्द या बदलें कैसे?", aHi: "अपॉइंटमेंट स्टेटस पेज पर रेफरेंस नंबर और मोबाइल नंबर डालें और रद्द करें या समय बदलें चुनें। आप अस्पताल को कॉल भी कर सकते हैं।", keywords: "cancel reschedule change date रद्द बदलें" },
  { category: "appointment", q: "What should I bring to my consultation?", a: "Bring any previous prescriptions, test reports, scans and hearing reports, a list of medicines you take, a photo ID, and your insurance card or scheme card if you plan to use one. Please do not upload medical reports on the website.", qHi: "कंसल्टेशन के लिए क्या लाएँ?", aHi: "पुराने पर्चे, जाँच रिपोर्ट, स्कैन और सुनने की रिपोर्ट, दवाइयों की सूची, फोटो पहचान पत्र और बीमा/योजना कार्ड साथ लाएँ। कृपया वेबसाइट पर मेडिकल रिपोर्ट अपलोड न करें।", keywords: "bring documents reports prepare visit what to carry दस्तावेज़" },
  { category: "timings", q: "What are the OPD timings?", a: "Dr. Pankaj Srivastava's OPD is Monday to Saturday, 11:00 AM to 6:00 PM, and closed on Sunday. The other doctors' OPD is Monday to Saturday, 11:00 AM to 9:00 PM, and Sunday, 11:00 AM to 2:00 PM. The hospital is open all days and emergency visits are welcome 24×7. Please call +91 86048 32357 if you are unsure.", qHi: "ओपीडी का समय क्या है?", aHi: "डॉ. पंकज श्रीवास्तव का ओपीडी सोमवार से शनिवार, सुबह 11:00 से शाम 6:00 बजे तक है और रविवार को बंद रहता है। बाकी डॉक्टरों का ओपीडी सोमवार से शनिवार, सुबह 11:00 से रात 9:00 बजे तक और रविवार को सुबह 11:00 से दोपहर 2:00 बजे तक है। अस्पताल सभी दिन खुला है और इमरजेंसी में 24×7 आ सकते हैं। असमंजस हो तो +91 86048 32357 पर कॉल करें।", keywords: "timing timings hours opd open time 24x7 समय" },
  { category: "location", q: "Where is Pankaj ENT Hospital located?", a: "56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005. Use the Get Directions button for Google Maps.", qHi: "पंकज ईएनटी अस्पताल कहाँ है?", aHi: "56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग, पूरन नगर चौराहे के पास, लखनऊ, उत्तर प्रदेश 226005। गूगल मैप्स के लिए 'रास्ता देखें' बटन दबाएँ।", keywords: "address location where directions map alambagh पता" },
  { category: "insurance", q: "Is cashless treatment available?", a: "The hospital states that it is empanelled with a range of insurance companies and TPAs for cashless and reimbursement-based services. Eligibility and approval are decided by your insurer or TPA. Contact the insurance desk with your policy details to check.", qHi: "क्या कैशलेस इलाज उपलब्ध है?", aHi: "अस्पताल के मुताबिक यह कई बीमा कंपनियों और टीपीए से कैशलेस और रीइम्बर्समेंट सेवाओं के लिए जुड़ा है। पात्रता और मंज़ूरी आपकी बीमा कंपनी/टीपीए तय करती है। जाँच के लिए पॉलिसी की जानकारी के साथ बीमा डेस्क से संपर्क करें।", keywords: "insurance cashless tpa mediclaim policy बीमा कैशलेस" },
  { category: "insurance", q: "Is treatment available under Ayushman Bharat (PM-JAY)?", a: "Yes. Pankaj ENT Hospital accepts Ayushman Bharat (PM-JAY) cards. Eligible beneficiaries receive cashless treatment for ENT procedures covered under the scheme. Please bring your Ayushman card and Aadhaar card.", qHi: "क्या आयुष्मान भारत (PM-JAY) के तहत इलाज होता है?", aHi: "हाँ। पंकज ईएनटी अस्पताल में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है। पात्र लाभार्थियों को योजना में शामिल ईएनटी प्रक्रियाओं का कैशलेस इलाज मिलता है। कृपया अपना आयुष्मान कार्ड और आधार कार्ड साथ लाएँ।", keywords: "ayushman pmjay pm-jay golden card government scheme आयुष्मान" },
  { category: "departments", q: "Which conditions are treated at the hospital?", a: "Ear, nose, throat and head & neck conditions, including chronic ear infection, hearing loss, sinus and nasal blockage, tonsil and voice problems, salivary gland blockage and neck lumps. Hearing tests, hearing aids, cochlear implant evaluation, speech therapy and vertigo evaluation are also available.", qHi: "अस्पताल में किन बीमारियों का इलाज होता है?", aHi: "कान, नाक, गला और सिर-गर्दन की समस्याएँ, जैसे कान बहना, कम सुनना, साइनस और नाक बंद होना, टॉन्सिल और आवाज़ की समस्या, लार ग्रंथि की रुकावट और गर्दन की गांठ। सुनने की जाँच, हियरिंग एड, कॉक्लियर इम्प्लांट चेकअप, स्पीच थेरेपी और वर्टिगो जाँच भी उपलब्ध है।", keywords: "treat conditions departments services specialities इलाज" },
  { category: "patient_care", q: "Is there a pharmacy at the hospital?", a: "The hospital website lists an on-site medical store. Please ask at reception for current timings.", qHi: "क्या अस्पताल में दवा की दुकान है?", aHi: "अस्पताल की वेबसाइट पर परिसर में मेडिकल स्टोर बताया गया है। मौजूदा समय के लिए रिसेप्शन से पूछें।", keywords: "pharmacy medical store medicine chemist दवा" },
  { category: "patient_care", q: "Is an ambulance available?", a: "Yes. The hospital is open 24×7, all days, with ambulance service. Please call +91 86048 32357. In a life-threatening emergency, call 112.", qHi: "क्या एम्बुलेंस उपलब्ध है?", aHi: "हाँ। अस्पताल सभी दिन 24×7 खुला है और एम्बुलेंस सेवा उपलब्ध है। +91 86048 32357 पर कॉल करें। जानलेवा इमरजेंसी में 112 पर कॉल करें।", keywords: "ambulance emergency transport एम्बुलेंस" },
  { category: "patient_care", q: "What should I do in an emergency?", a: "For a life-threatening emergency such as severe breathing difficulty, heavy bleeding or loss of consciousness, call 112 or go to the nearest emergency department immediately. For urgent ENT problems, the hospital is open 24×7, all days: call +91 86048 32357, 0522-4010637 or 0522-4071220.", qHi: "इमरजेंसी में क्या करें?", aHi: "साँस लेने में बहुत ज़्यादा दिक्कत, ज़्यादा खून बहना या बेहोशी जैसी जानलेवा स्थिति में तुरंत 112 पर कॉल करें या नज़दीकी इमरजेंसी डिपार्टमेंट जाएँ। तत्काल ईएनटी समस्या के लिए अस्पताल सभी दिन 24×7 खुला है: +91 86048 32357, 0522-4010637 या 0522-4071220 पर कॉल करें।", keywords: "emergency urgent bleeding breathing आपात" },
  { category: "patient_care", q: "Can I share my medical reports through the website?", a: "No. To protect your privacy, the website does not accept medical reports. Please bring them to your consultation.", qHi: "क्या मैं वेबसाइट पर मेडिकल रिपोर्ट भेज सकता हूँ?", aHi: "नहीं। आपकी प्राइवेसी के लिए वेबसाइट मेडिकल रिपोर्ट स्वीकार नहीं करती। कृपया कंसल्टेशन के समय साथ लाएँ।", keywords: "reports upload privacy data रिपोर्ट" },
  // Client-approved FAQ wording (Dec 2026 brief, Phase 5). Appended so existing ids stay stable; migration 0018 lists them first.
  { category: "departments", q: "Which doctor should I consult for ear, nose and throat problems?", a: "An ENT specialist evaluates and treats conditions affecting the ears, nose, throat and related structures.", qHi: "कान, नाक और गले की समस्याओं के लिए किस डॉक्टर को दिखाएँ?", aHi: "ईएनटी विशेषज्ञ कान, नाक, गले और उनसे जुड़ी संरचनाओं की समस्याओं की जाँच और इलाज करते हैं।", keywords: "which doctor ent specialist ear nose throat कौन सा डॉक्टर" },
  { category: "appointment", q: "Do I need an appointment?", a: "Contact the hospital to confirm appointment availability and consultation timings.", qHi: "क्या अपॉइंटमेंट ज़रूरी है?", aHi: "अपॉइंटमेंट और डॉक्टर के मिलने का समय पक्का करने के लिए अस्पताल से संपर्क करें।", keywords: "appointment needed walk in अपॉइंटमेंट ज़रूरी" },
  { category: "departments", q: "Does the hospital provide sinus treatment?", a: "Contact our ENT team for assessment and information about available treatment options.", qHi: "क्या अस्पताल में साइनस का इलाज होता है?", aHi: "जाँच और उपलब्ध इलाज विकल्पों की जानकारी के लिए हमारी ईएनटी टीम से संपर्क करें।", keywords: "sinus sinusitis treatment साइनस" },
  { category: "departments", q: "Does the hospital treat children?", a: "Please contact the hospital to confirm pediatric ENT consultation availability.", qHi: "क्या अस्पताल में बच्चों का इलाज होता है?", aHi: "बच्चों को दिखाने की सुविधा पक्की करने के लिए कृपया अस्पताल से संपर्क करें।", keywords: "children child kids pediatric paediatric बच्चे" },
];

export const BANNERS = [
  { eyebrow: "Pankaj Ear, Nose & Throat Hospital", eyebrowHi: "पंकज नाक, कान एवं गला अस्पताल", title: "Dedicated ENT Hospital in Alambagh, Lucknow", titleHi: "आलमबाग, लखनऊ में समर्पित ईएनटी अस्पताल", subtitle: "Ear, nose, throat and head & neck care with audiology, speech therapy, endoscopy and operation theatre facilities under one roof.", subtitleHi: "ऑडियोलॉजी, स्पीच थेरेपी, एंडोस्कोपी और ऑपरेशन थिएटर सुविधाओं के साथ कान, नाक, गला और सिर-गर्दन की देखभाल एक ही जगह पर।", image: "/media/photo-exterior.webp", imageMobile: "/media/photo-exterior.webp", alt: "Pankaj ENT Hospital building, Singar Nagar, Alambagh, Lucknow", cta: ["Book Appointment", "अपॉइंटमेंट बुक करें", "/book-appointment/"], cta2: ["Explore Specialities", "डिपार्टमेंट देखें", "/specialities/"] },
  { eyebrow: "Diagnosis & surgical care", eyebrowHi: "जाँच और सर्जरी", title: "ENT Diagnosis and Surgical Care", titleHi: "ईएनटी जाँच और सर्जरी", subtitle: "Microscope- and endoscope-assisted ear, nose and throat procedures, planned after careful evaluation and explained clearly before treatment.", subtitleHi: "माइक्रोस्कोप और एंडोस्कोप की मदद से कान, नाक और गले की प्रक्रियाएँ, सावधानीपूर्वक जाँच के बाद और इलाज से पहले साफ़ जानकारी के साथ।", image: "/media/ot-microscope-surgery.webp", imageMobile: "/media/ot-portrait.webp", alt: "ENT surgical team operating with an operating microscope at Pankaj ENT Hospital", cta: ["View Treatments", "इलाज देखें", "/specialities/"], cta2: ["Facilities & Diagnostics", "सुविधाएँ और जाँच", "/facilities-diagnostics/"] },
  { eyebrow: "Hearing care", eyebrowHi: "सुनने से जुड़ी देखभाल", title: "Hearing Care from Tests to Cochlear Implants", titleHi: "सुनने की जाँच से कॉक्लियर इम्प्लांट तक", subtitle: "Audiometry, OAE and BERA, hearing aids, speech therapy and cochlear implant evaluation for children and adults.", subtitleHi: "बच्चों और बड़ों के लिए ऑडियोमेट्री, OAE, BERA, हियरिंग एड, स्पीच थेरेपी और कॉक्लियर इम्प्लांट चेकअप।", image: "/media/audiometry-booth.webp", imageMobile: "/media/audiometry-booth.webp", alt: "Audiologist conducting a hearing test in the sound-treated audiometry booth", cta: ["Hearing Care", "सुनने से जुड़ी देखभाल", "/cochlear-implant-surgery-in-lucknow/"], cta2: ["Hearing Questionnaire", "सुनने से जुड़े सवाल", "/hearing-check/"] },
  { eyebrow: "Insurance guidance", eyebrowHi: "बीमा मार्गदर्शन", title: "Insurance, TPA & Ayushman Bharat Guidance", titleHi: "बीमा, टीपीए और आयुष्मान भारत मार्गदर्शन", subtitle: "Our insurance desk helps you understand cashless and reimbursement options. Coverage and eligibility are subject to insurer, TPA and scheme verification.", subtitleHi: "हमारी बीमा डेस्क कैशलेस और रीइम्बर्समेंट विकल्प समझने में मदद करती है। कवरेज और पात्रता बीमा कंपनी, टीपीए और योजना के वेरिफिकेशन पर निर्भर है।", image: "/media/hospital-entrance.webp", imageMobile: "/media/hospital-entrance-close.webp", alt: "Main entrance of Pankaj ENT Hospital", cta: ["Insurance & TPA", "बीमा और टीपीए", "/insurance-tpa/"], cta2: ["Ayushman Bharat", "आयुष्मान भारत", "/ayushman-bharat/"] },
];

export const INSURERS = [
  { name: "Ayushman Bharat PM-JAY", type: "government_scheme", logo: "/media/insurers/pmjay.svg" },
  { name: "Alankit Health Care TPA", type: "tpa", logo: "/media/insurers/alankit.svg" },
  { name: "Ericson TPA Healthcare", type: "tpa", logo: "/media/insurers/ericson-tpa.svg" },
  { name: "UnitedHealthcare Parekh TPA", type: "tpa", logo: "/media/insurers/unitedhealthcare-parekh.svg" },
  { name: "E-Meditek TPA Services", type: "tpa", logo: "/media/insurers/e-meditek.svg" },
  { name: "Cholamandalam MS General Insurance", type: "insurer", logo: "/media/insurers/chola-ms.svg" },
  { name: "Cigna TTK Health Insurance", type: "insurer", logo: "/media/insurers/cigna-ttk.svg" },
  { name: "IFFCO-Tokio General Insurance", type: "insurer", logo: "/media/insurers/iffco-tokio.svg" },
  { name: "Reliance General Insurance", type: "insurer", logo: "/media/insurers/reliance-general.svg" },
  { name: "Bajaj Allianz General Insurance", type: "insurer", logo: "/media/insurers/bajaj-allianz.svg" },
  { name: "ICICI Lombard General Insurance", type: "insurer", logo: "/media/insurers/icici-lombard.svg" },
  { name: "TPA partner", type: "tpa", logo: "/media/insurers/unidentified-v.svg" },
];

export const GALLERY: Array<{ url: string; alt: string; category: string; representative?: boolean; video?: string; title?: string; altHi?: string }> = [
  { url: "/media/hospital-exterior-wide.webp", alt: "Pankaj ENT Hospital building, front view", altHi: "पंकज ईएनटी अस्पताल की इमारत, सामने से", category: "hospital" },
  { url: "/media/hospital-exterior-dusk.webp", alt: "Hospital building at dusk with ambulance parked outside", altHi: "शाम के समय अस्पताल की इमारत, बाहर एम्बुलेंस", category: "hospital" },
  { url: "/media/hospital-entrance.webp", alt: "Main entrance with Hindi signage 'पंकज नाक, कान, गला अस्पताल'", altHi: "मुख्य दरवाज़ा, हिन्दी बोर्ड 'पंकज नाक, कान, गला अस्पताल' के साथ", category: "hospital" },
  { url: "/media/hospital-side-view.webp", alt: "Side view of the hospital building", altHi: "अस्पताल की इमारत, बगल से", category: "hospital" },
  { url: "/media/hospital-front-panorama.webp", alt: "Panoramic front view of the hospital", altHi: "अस्पताल का सामने से चौड़ा नज़ारा", category: "hospital" },
  { url: "/media/waiting-area.webp", alt: "Patient waiting area with information boards", altHi: "मरीज़ों के बैठने की जगह, सूचना बोर्ड के साथ", category: "facilities" },
  { url: "/media/procedure-room.webp", alt: "ENT procedure room with examination unit", altHi: "जाँच यूनिट वाला ईएनटी प्रोसीजर रूम", category: "facilities" },
  { url: "/media/audiometry-booth.webp", alt: "Sound-treated audiometry booth", altHi: "साउंड-प्रूफ़ ऑडियोमेट्री बूथ", category: "equipment" },
  { url: "/media/endoscopy-system.webp", alt: "Endoscopy display system with HD monitor", altHi: "HD स्क्रीन वाला एंडोस्कोपी सिस्टम", category: "equipment" },
  { url: "/media/laser-unit.webp", alt: "Surgical laser unit in the operation theatre", altHi: "ऑपरेशन थिएटर में सर्जिकल लेज़र मशीन", category: "equipment" },
  { url: "/media/vertigo-clinic-room.webp", alt: "Vertigo clinic examination room", altHi: "वर्टिगो क्लिनिक का जाँच रूम", category: "facilities" },
  { url: "/media/ot-wide.webp", alt: "Operation theatre with operating table and equipment", altHi: "ऑपरेशन टेबल और मशीनों वाला थिएटर", category: "operation_theatre" },
  { url: "/media/ot-equipment.webp", alt: "Anaesthesia and monitoring equipment in the operation theatre", altHi: "थिएटर में बेहोशी और निगरानी की मशीनें", category: "operation_theatre" },
  { url: "/media/ot-complete.webp", alt: "Operation theatre set up for ENT surgery", altHi: "ईएनटी ऑपरेशन के लिए तैयार थिएटर", category: "operation_theatre" },
  { url: "/media/ot-microscope-surgery.webp", alt: "Surgeons operating with an operating microscope", altHi: "माइक्रोस्कोप से ऑपरेशन करते सर्जन", category: "operation_theatre" },
  { url: "/media/ot-head-neck-surgery.webp", alt: "Surgeon using an operating microscope during a procedure", altHi: "ऑपरेशन के दौरान माइक्रोस्कोप इस्तेमाल करते सर्जन", category: "operation_theatre" },
  { url: "/media/surgical-team.webp", alt: "The surgical team of Pankaj ENT Hospital in the operation theatre", altHi: "ऑपरेशन थिएटर में पंकज ईएनटी अस्पताल की सर्जिकल टीम", category: "events" },
  { url: "/media/dr-pankaj-srivastava-desk.webp", alt: "Dr. Pankaj Srivastava in his consultation room", altHi: "डॉ. पंकज श्रीवास्तव अपने कंसल्टेशन रूम में", category: "doctors" },
  { url: "/media/dr-pankaj-srivastava-scrubs.webp", alt: "Dr. Pankaj Srivastava in surgical scrubs", altHi: "डॉ. पंकज श्रीवास्तव ऑपरेशन वाले कपड़ों में", category: "doctors" },
  { url: "/media/ot-portrait.webp", alt: "Dr. Pankaj Srivastava introduces the hospital (video)", altHi: "डॉ. पंकज श्रीवास्तव अस्पताल के बारे में बताते हुए (वीडियो)", category: "video", video: "/media/video/dr-pankaj-introduction.mp4", title: "Introduction by Dr. Pankaj Srivastava" },
  { url: "/media/vertigo-clinic-room.webp", alt: "Vertigo clinic walkthrough (video)", altHi: "वर्टिगो क्लिनिक की झलक (वीडियो)", category: "video", video: "/media/video/vertigo-clinic.mp4", title: "Vertigo clinic walkthrough" },
  { url: "/media/endoscopy-system.webp", alt: "ENT endoscopy view (video)", altHi: "ईएनटी एंडोस्कोपी (वीडियो)", category: "video", video: "/media/video/ent-endoscopy.mp4", title: "ENT endoscopy view" },
  { url: "/media/waiting-area.webp", alt: "OPD consultation (video)", altHi: "ओपीडी में डॉक्टर को दिखाना (वीडियो)", category: "video", video: "/media/video/opd-consultation.mp4", title: "OPD consultation" },
];

// November 2026 photo shoot (scripts/export-photos.mjs). One frame per subject; burst repeats and "- Copy" files are excluded.
// Patient-identifiable frames are listed in docs/photo-shoot-content.md and need written consent before publication.
export const SHOOT_GALLERY: Array<{ name: string; alt: string; altHi: string; category: string }> = [
  { name: "photo-exterior", alt: "Pankaj ENT Hospital building, Singar Nagar, Alambagh", altHi: "पंकज ईएनटी अस्पताल भवन, सिंगार नगर, आलमबाग", category: "hospital" },
  { name: "photo-entrance", alt: "Glass entrance doors leading into the hospital lobby", altHi: "अस्पताल लॉबी का काँच का प्रवेश द्वार", category: "hospital" },
  { name: "photo-reception", alt: "Reception desk of Pankaj ENT Hospital", altHi: "पंकज ईएनटी अस्पताल का रिसेप्शन", category: "hospital" },
  { name: "photo-lobby", alt: "Ground-floor lobby with the registration counter and seating", altHi: "ग्राउंड फ़्लोर लॉबी, रजिस्ट्रेशन काउंटर और बैठने की जगह", category: "facilities" },
  { name: "photo-waiting-hall", alt: "OPD waiting hall with patient seating", altHi: "ओपीडी वेटिंग रूम", category: "facilities" },
  { name: "photo-lounge", alt: "Lounge with the hospital's certificates and awards", altHi: "प्रमाणपत्रों और सम्मानों वाला लाउंज", category: "facilities" },
  { name: "photo-director", alt: "Dr. Pankaj Srivastava, Director, in his ENT consultation room", altHi: "डॉ. पंकज श्रीवास्तव, डायरेक्टर, अपने कंसल्टेशन रूम में", category: "doctors" },
  { name: "photo-ent-examination", alt: "Dr. Pankaj Srivastava examining a patient's ear with an otoscope", altHi: "डॉ. पंकज श्रीवास्तव ओटोस्कोप से कान की जाँच करते हुए", category: "doctors" },
  { name: "photo-consultation", alt: "Dr. Pankaj Srivastava explaining findings to a patient", altHi: "डॉ. पंकज श्रीवास्तव मरीज़ को जाँच के नतीजे समझाते हुए", category: "doctors" },
  { name: "photo-head-light-exam", alt: "ENT examination using an LED headlight", altHi: "एलईडी हेडलाइट से ईएनटी जाँच", category: "doctors" },
  { name: "photo-team", alt: "Dr. Pankaj Srivastava with members of the hospital team", altHi: "डॉ. पंकज श्रीवास्तव अस्पताल टीम के साथ", category: "events" },
  { name: "photo-audiometry", alt: "Hearing test in the sound-treated audiometry booth", altHi: "ध्वनि-रोधी ऑडियोमेट्री बूथ में सुनने की जाँच", category: "equipment" },
  { name: "photo-audiometer", alt: "Audiometer console used for hearing tests", altHi: "सुनने की जाँच के लिए ऑडियोमीटर", category: "equipment" },
  { name: "photo-hearing-aid-counselling", alt: "Hearing-aid counselling at the audiology desk", altHi: "ऑडियोलॉजी डेस्क पर हियरिंग एड कंसल्टेशन", category: "facilities" },
  { name: "photo-hearing-aid-fitting", alt: "Behind-the-ear hearing aid fitted on a patient", altHi: "मरीज़ को लगाया गया कान के पीछे वाला हियरिंग एड", category: "equipment" },
  { name: "photo-endoscopy-unit", alt: "ENT endoscopy unit with HD camera tower and examination chair", altHi: "एचडी कैमरा टावर और जाँच कुर्सी वाली ईएनटी एंडोस्कोपी यूनिट", category: "equipment" },
  { name: "photo-operation-theatre", alt: "Operation theatre with ceiling lights, a procedure chair, suction and anaesthesia equipment", altHi: "सीलिंग लाइट, प्रोसीजर चेयर, सक्शन और एनेस्थीसिया उपकरण वाला ऑपरेशन थिएटर", category: "operation_theatre" },
  { name: "photo-ward", alt: "In-patient room with electric beds and bedside monitoring", altHi: "इलेक्ट्रिक बेड और मॉनिटरिंग वाला भर्ती रूम", category: "facilities" },
];

export const NOTIFICATION_TEMPLATES = [
  { key: "appointment_requested", channel: "sms", locale: "en", body: "Pankaj ENT Hospital: request {{reference}} received for {{date}} ({{session}}). Our team will call to confirm. Status: {{status_url}}" },
  { key: "appointment_requested", channel: "email", locale: "en", subject: "Appointment request {{reference}} received", body: "Dear {{name}},\n\nWe have received your appointment request {{reference}} with {{doctor}} on {{date}} ({{session}}).\nThis is a request; our reception team will call you to confirm.\n\nCheck status: {{status_url}}\n\nPankaj ENT Hospital, Lucknow · {{phone}}" },
  { key: "appointment_confirmed", channel: "sms", locale: "en", body: "Pankaj ENT Hospital: appointment {{reference}} CONFIRMED for {{date}} {{time}} with {{doctor}}. Please bring previous reports. {{phone}}" },
  { key: "appointment_confirmed", channel: "whatsapp", locale: "en", body: "appointment_confirmation (Meta template placeholder: reference, date, time, doctor)" },
  { key: "appointment_reminder", channel: "whatsapp", locale: "en", body: "appointment_reminder (Meta template placeholder: name, date, time)" },
  { key: "appointment_cancelled", channel: "sms", locale: "en", body: "Pankaj ENT Hospital: appointment {{reference}} on {{date}} has been cancelled. To rebook call {{phone}}." },
  { key: "patient_login_otp", channel: "sms", locale: "en", body: "{{otp}} is your Pankaj ENT Hospital patient portal code. Valid for 10 minutes. Do not share it." },
  { key: "reception_new_request", channel: "email", locale: "en", subject: "New appointment request {{reference}}", body: "New request {{reference}} for {{date}} ({{session}}), doctor {{doctor}}. Open the admin dashboard to review. (Patient details are not included in email.)" },
  { key: "reception_new_enquiry", channel: "email", locale: "en", subject: "New {{type}} enquiry", body: "A new {{type}} enquiry was received. Open the admin dashboard to review. (Patient details are not included in email.)" },
];

export const ARTICLES = [
  {
    slug: "preparing-for-your-ent-visit", category: "patient_guide", status: "published",
    title: "Preparing for Your ENT Visit", titleHi: "ईएनटी कंसल्टेशन की तैयारी",
    excerpt: "A practical checklist of what to bring and what to expect at your consultation.",
    body: "## Before you come\n\n- Request an appointment online or call the hospital. Keep your **reference number**.\n- Note your symptoms: when they started, what makes them better or worse, and any previous treatment.\n- Make a list of the medicines you take, including any allergies.\n\n## What to bring\n\n- Previous prescriptions, test reports, scans and hearing reports\n- A photo ID\n- Insurance card, TPA card or scheme card, if you plan to use one\n- Hearing aids or speech processors, if you use them\n\n## At the hospital\n\n- Arrive a little before your session and check in at reception.\n- If the OPD token system is in use, you will receive a token number and can follow the queue on the token board.\n- Your doctor will examine you and may advise tests such as audiometry or endoscopy.\n\n## After your consultation\n\n- Follow the advice and prescriptions given by your doctor.\n- Book follow-up visits as advised.",
    excerptHi: "क्या साथ लाएँ और डॉक्टर को दिखाते समय क्या होगा, एक आसान सूची।",
    bodyHi: "## आने से पहले\n\n- ऑनलाइन अपॉइंटमेंट की रिक्वेस्ट भेजें या अस्पताल को कॉल करें। अपना **रेफरेंस नंबर** संभालकर रखें।\n- अपने लक्षण लिख लें: कब शुरू हुए, किससे बढ़ते या घटते हैं, और पहले क्या इलाज कराया।\n- जो दवाएँ लेते हैं उनकी सूची बनाएँ, और किसी चीज़ से एलर्जी हो तो वह भी लिखें।\n\n## क्या साथ लाएँ\n\n- पुराने पर्चे, टेस्ट रिपोर्ट, स्कैन और सुनने की रिपोर्ट\n- फोटो वाली पहचान (ID)\n- इंश्योरेंस, TPA या योजना का कार्ड, अगर इस्तेमाल करना हो\n- हियरिंग एड या स्पीच प्रोसेसर, अगर पहनते हैं\n\n## अस्पताल पहुँचकर\n\n- अपने समय से थोड़ा पहले आएँ और रिसेप्शन पर बताएँ।\n- अगर ओपीडी टोकन चल रहा हो, तो आपको टोकन नंबर मिलेगा और आप टोकन बोर्ड पर अपनी बारी देख सकते हैं।\n- डॉक्टर आपको देखेंगे और ज़रूरत हो तो ऑडियोमेट्री या एंडोस्कोपी जैसे टेस्ट बता सकते हैं।\n\n## डॉक्टर को दिखाने के बाद\n\n- डॉक्टर की सलाह मानें और दवाएँ पर्चे के अनुसार लें।\n- बताए अनुसार फॉलो-अप के लिए आएँ।",
    reviewer: null,
  },
  {
    slug: "using-health-insurance-at-the-hospital", category: "patient_guide", status: "published",
    title: "Using Health Insurance: Cashless and Reimbursement Basics", titleHi: "स्वास्थ्य बीमा का इस्तेमाल: कैशलेस और रीइम्बर्समेंट",
    excerpt: "How cashless pre-authorisation and reimbursement generally work, and the documents usually needed.",
    body: "## Two ways to use insurance\n\n**Cashless:** the hospital's insurance desk sends a pre-authorisation request to your insurer or TPA. If approved, the approved amount is settled directly between the insurer/TPA and the hospital. Amounts not covered by your policy are payable by you.\n\n**Reimbursement:** you pay the hospital and later submit the bills and documents to your insurer for reimbursement as per your policy.\n\n## Documents usually needed\n\n- Insurance/TPA card and policy number\n- Photo ID of the patient (and policy holder, if different)\n- Doctor's advice and relevant reports\n- For corporate policies: employee ID\n\n## Important\n\n- The insurance desk is a facilitator. **Approval, eligibility and the amount covered are decided by your insurer or TPA**, and a request can be declined or partially approved.\n- Contact the hospital before planned treatment so the desk can guide you on the current empanelment list.\n\n*General information only; your policy terms apply.*",
    excerptHi: "कैशलेस और रीइम्बर्समेंट आम तौर पर कैसे होते हैं, और कौन-से कागज़ लगते हैं।",
    bodyHi: "## बीमा इस्तेमाल करने के दो तरीके\n\n**कैशलेस:** अस्पताल की इंश्योरेंस डेस्क आपकी बीमा कंपनी या TPA को पहले से मंज़ूरी (प्री-ऑथराइज़ेशन) के लिए रिक्वेस्ट भेजती है। मंज़ूरी मिलने पर उतनी रकम बीमा कंपनी/TPA और अस्पताल के बीच सीधे चुकाई जाती है। जो रकम पॉलिसी में नहीं आती, वह आपको देनी होती है।\n\n**रीइम्बर्समेंट:** पहले आप अस्पताल को पैसे देते हैं, फिर पॉलिसी के अनुसार बिल और कागज़ बीमा कंपनी को भेजकर पैसे वापस माँगते हैं।\n\n## आम तौर पर लगने वाले कागज़\n\n- इंश्योरेंस/TPA कार्ड और पॉलिसी नंबर\n- मरीज़ की फोटो ID (और पॉलिसी धारक की, अगर अलग हो)\n- डॉक्टर की सलाह और जुड़ी रिपोर्ट\n- कंपनी वाली पॉलिसी के लिए कर्मचारी ID\n\n## ज़रूरी बात\n\n- इंश्योरेंस डेस्क सिर्फ़ मदद करती है। **मंज़ूरी, पात्रता और कितनी रकम मिलेगी, यह आपकी बीमा कंपनी या TPA तय करती है**, और रिक्वेस्ट नामंज़ूर या कुछ हिस्सा मंज़ूर भी हो सकती है।\n- इलाज की योजना हो तो पहले अस्पताल से बात कर लें, ताकि डेस्क आपको अभी की जुड़ी कंपनियों की सूची बता सके।\n\n*यह सामान्य जानकारी है; आपकी पॉलिसी की शर्तें लागू होंगी।*",
    reviewer: null,
  },
  { slug: "can-ear-wax-cause-pain", category: "ear", status: "in_review", title: "Can Ear Wax Cause Pain? Symptoms, Causes and When to See a Doctor", titleHi: null, excerpt: "Original post URL existed on pankajent.com but returned an empty page (PDF-A #2). Draft awaiting content recovery and clinical review.", body: "_Draft: original content not recoverable from the public site. To be written or restored and reviewed by a clinician before publication._", reviewer: null },
  { slug: "is-sinus-curable-without-surgery", category: "nose_sinus", status: "in_review", title: "Is Sinus Curable Without Surgery? ENT Treatments That Work", titleHi: null, excerpt: "Original post URL existed on pankajent.com but returned an empty page (PDF-A #2). Draft awaiting content recovery and clinical review.", body: "_Draft: original content not recoverable from the public site. To be written or restored and reviewed by a clinician before publication._", reviewer: null },
  { slug: "what-is-tympanoplasty", category: "ear", status: "draft", title: "Tympanoplasty: Why It Is Needed and How Recovery Works", titleHi: null, excerpt: "Topic from the former /tympanoplasty-in-lucknow/ page (blank on the live site).", body: "_Draft placeholder for clinician-written content._", reviewer: null },
  { slug: "voice-care-basics", category: "throat_voice", status: "draft", title: "Everyday Voice Care", titleHi: null, excerpt: "Practical voice-care habits for teachers, speakers and singers.", body: "_Draft placeholder for clinician-written content._", reviewer: null },
];
