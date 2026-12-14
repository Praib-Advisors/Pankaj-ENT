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

/** Services the hospital has not confirmed yet (docs/website-update-dec-2026.md §11). Pages describe them as general information
    and ENT AI neither offers nor denies them. Remove an entry once the hospital confirms it. */
export const UNCONFIRMED_SERVICES = [
  "thyroid surgery", "laser ear procedures", "rhinoplasty", "cosmetic ear surgery (otoplasty)", "head and neck cancer surgery", "myringoplasty",
  "adenoidectomy", "turbinate reduction", "surgery for fungal sinusitis", "nasal fracture treatment",
];

/** 24x7 emergency and ambulance wording, confirmed by the hospital on 11 Dec 2026 (migration 0019; updated in 0020). */
export const EMERGENCY = {
  show_24x7: true,
  en: "Open 24×7 – All Days. Emergency ENT care and ambulance service are available at the hospital. Call +91 86048 32357. Doctors' OPD timings are separate. In a life-threatening emergency you can also call 112.",
  hi: "24×7 खुला – सभी दिन। अस्पताल में आपातकालीन ईएनटी देखभाल और एम्बुलेंस सेवा उपलब्ध है। +91 86048 32357 पर कॉल करें। डॉक्टरों का ओपीडी समय अलग है। जानलेवा आपात स्थिति में 112 पर भी कॉल कर सकते हैं।",
};

/**
 * Figures the hospital has confirmed for public display. `null` = not supplied yet; the UI shows nothing for it
 * (never an estimate). Experience: "over 30 years" for Dr. Pankaj Srivastava on pankajent.com, confirmed 11 Dec 2026.
 */
export const HOSPITAL_FACTS: { experienceYears: string; happyPatients: string | null } = {
  experienceYears: "30+",
  happyPatients: null, // confirmed as a requirement, but the figure itself has not been supplied
};

export const SETTINGS: Array<{ key: string; value: unknown; description: string; verified: boolean }> = [
  { key: "hospital", value: HOSPITAL, description: "Name, contact numbers, email, address, map and social links (single source of truth).", verified: true },
  { key: "opd_hours", value: { verified: false, en: "Please call +91 86048 32357 for current OPD timings before visiting.", hi: "वर्तमान ओपीडी समय के लिए आने से पहले +91 86048 32357 पर कॉल करें।", schedule_text: [] }, description: "Public OPD hours text. Not published on pankajent.com; awaiting hospital confirmation.", verified: false },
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
  { key: "google_reviews", enabled: false, description: "Show the hospital's Google rating and the reviews Google returns (Places API, max 5) on the home and Patient Testimonials pages. OFF = links to Google only.", requires: "GOOGLE_PLACES_API_KEY + GOOGLE_PLACE_ID, Google Cloud billing approval, and the hospital's sign-off on showing reviews (NMC advertising rules)" },
];

export const SPECIALITIES = [
  { slug: "ear-hearing-balance", name: "Ear, Hearing & Balance", nameHi: "कान, श्रवण एवं संतुलन", icon: "ear", image: "/media/photo-ent-examination.webp", summary: "Ear pain, infection and discharge, hearing loss, tinnitus and vertigo, with hearing tests, hearing aids, ear surgery and cochlear implants.", summaryHi: "कान दर्द, संक्रमण, कान बहना, कम सुनाई देना, टिनिटस और वर्टिगो की देखभाल — श्रवण जाँच, हियरिंग एड, कान की सर्जरी और कॉक्लियर इम्प्लांट सहित।" },
  { slug: "nose-sinus", name: "Nose & Sinus", nameHi: "नाक एवं साइनस", icon: "wind", image: "/media/photo-allergy-exam.webp", summary: "Nasal blockage, sinusitis, allergy, DNS, polyps, nosebleeds and loss of smell, with nasal endoscopy, septoplasty and sinus surgery (FESS).", summaryHi: "नाक बंद रहना, साइनसाइटिस, एलर्जी, DNS, पॉलिप, नकसीर और सूँघने की क्षमता कम होना — नेज़ल एंडोस्कोपी, सेप्टोप्लास्टी और साइनस सर्जरी (FESS) सहित।" },
  { slug: "throat-voice-speech", name: "Throat, Voice & Speech", nameHi: "गला, आवाज़ एवं वाणी", icon: "mic-vocal", image: "/media/web-throat-examination.webp", summary: "Sore throat, tonsils, adenoids, acid reflux, hoarseness and swallowing difficulty, with laryngoscopy, laser procedures, voice clinic and speech therapy.", summaryHi: "गले में दर्द, टॉन्सिल, एडेनॉइड, एसिड रिफ्लक्स, आवाज़ बैठना और निगलने में कठिनाई — लैरिंगोस्कोपी, लेज़र प्रक्रियाएँ, वॉइस क्लिनिक और स्पीच थेरेपी सहित।" },
  { slug: "head-neck", name: "Head & Neck", nameHi: "सिर एवं गर्दन", icon: "shield-plus", image: "/media/web-neck-examination.webp", summary: "Assessment of neck lumps, thyroid swelling, salivary gland disorders and head and neck tumours, with sialendoscopy for blocked salivary ducts.", summaryHi: "गर्दन की गांठ, थायरॉयड की सूजन, लार ग्रंथि विकार और सिर-गर्दन के ट्यूमर की जाँच; लार नली की रुकावट हेतु सायलेंडोस्कोपी।" },
];

export const DOCTORS = [
  {
    slug: "dr-pankaj-srivastava",
    fullName: "Dr. Pankaj Srivastava",
    fullNameHi: "डॉ. पंकज श्रीवास्तव",
    designation: "Director, Pankaj ENT Hospital · Senior Consultant ENT & Head and Neck Surgeon",
    designationHi: "निदेशक, पंकज ईएनटी अस्पताल · वरिष्ठ परामर्शदाता ईएनटी एवं सिर-गर्दन सर्जन",
    qualifications: "M.B.B.S., M.S. (ENT)",
    languages: "Hindi, English",
    photo: "/media/photo-director.webp",
    photoAlt: "Dr. Pankaj Srivastava, Director, in his ENT consultation room",
    status: "active" as const,
    specialities: ["ear-hearing-balance", "nose-sinus", "throat-voice-speech", "head-neck"],
    verificationNote: "Medical registration (SMR/NMR) number, OPD days/timings and the single spelling of the surname (Srivastava/Shrivastava) to be confirmed by the hospital (PDF-A #6, PDF-B p.4). Experience: 30+ years, confirmed by the hospital (11 Dec 2026).",
    bio: "Dr. Pankaj Srivastava is the Director of Pankaj ENT Hospital and a Senior Consultant ENT and Head & Neck Surgeon in Lucknow. He completed his MBBS and MS (ENT) at King George's Medical College, Lucknow, where he was awarded Best Postgraduate Student of the Year (1997) and later served as Chief Resident in the ENT Department. His clinical work covers ear, nose and throat surgery, hearing care including cochlear implantation, sialendoscopy and head and neck surgery.",
    bioHi: "डॉ. पंकज श्रीवास्तव पंकज ईएनटी अस्पताल के निदेशक तथा लखनऊ में वरिष्ठ परामर्शदाता ईएनटी एवं सिर-गर्दन सर्जन हैं। उन्होंने किंग जॉर्ज मेडिकल कॉलेज, लखनऊ से एमबीबीएस और एमएस (ईएनटी) किया।",
    profile: {
      education: [
        { degree: "M.B.B.S.", institution: "King George's Medical College, Lucknow", note: "Four silver medals and one gold medal during MBBS" },
        { degree: "M.S. (ENT)", institution: "King George's Medical College, Lucknow", year: 1997, note: "Best Postgraduate Student of the Year, 1997; subsequently Chief Resident, ENT Department" },
      ],
      training: [
        "Cochlear Implant – University of Würzburg, Germany",
        "Laser ENT Surgery – Seoul, Korea",
        "Micro Ear Surgery – Singapore",
        "Micro Ear Surgery – House Ear Institute, USA",
        "Digital Hearing Aid – Copenhagen, Denmark",
        "Micro Ear Surgery – Zurich, Switzerland",
      ],
      memberships: [
        "Association of Otolaryngologists of India (AOI)",
        "Indian Medical Association (IMA)",
        "Cochlear Implant Group of India",
        "Neuro-Equilibriometric Society of India",
        "AOI Lucknow – Secretary (2014), later Vice President",
      ],
      academic: [
        "Presented 12 research papers at conferences",
        "More than 30 scientific articles published in national journals",
        "Faculty and speaker at national workshops on cochlear implants and sialendoscopy",
        "Participated in over 100 national and international workshops and conferences",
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
    slug: "dr-ayush-agrawal",
    fullName: "Dr. Ayush Agrawal",
    fullNameHi: "डॉ. आयुष अग्रवाल",
    designation: "",
    designationHi: "",
    qualifications: "",
    languages: "Hindi, English",
    photo: "/media/dr-ayush-agrawal.webp",
    photoAlt: "Dr. Ayush Agrawal",
    status: "draft" as const,
    specialities: [] as string[],
    verificationNote: "Photographs supplied in the client asset folder, but no qualifications, role or registration details are published on pankajent.com. Keep as DRAFT (not public) until the hospital provides verified details.",
    bio: "",
    bioHi: "",
    profile: {},
    source: "Client asset folder: assets/originals/doctors/479-dr-ayush.webp",
  },
];

export const FACILITIES = [
  { slug: "audiology", name: "Audiology & Hearing Assessment", nameHi: "ऑडियोलॉजी एवं श्रवण जाँच", category: "diagnostic", image: "/media/photo-audiometry.webp", summary: "Sound-treated testing for Pure Tone Audiometry, impedance, free-field audiometry, OAE and BERA, including hearing assessment of newborn infants." },
  { slug: "vertigo-clinic", name: "Vertigo Clinic", nameHi: "वर्टिगो क्लिनिक", category: "clinic", image: "/media/photo-vertigo-clinic.webp", summary: "A complete work-up for patients with vertigo and balance problems." },
  { slug: "endoscopy", name: "Endoscopy Unit", nameHi: "एंडोस्कोपी यूनिट", category: "diagnostic", image: "/media/photo-endoscopy-unit.webp", summary: "Diagnostic ENT endoscopy with an HD camera system for the nose, sinuses, ear, throat and voice box." },
  { slug: "operation-theatre", name: "Operation Theatre", nameHi: "ऑपरेशन थिएटर", category: "surgical", image: "/media/photo-operation-theatre.webp", summary: "ENT operation theatre with operating microscopes, endoscopic systems, anaesthesia workstation and patient monitoring." },
  { slug: "speech-therapy", name: "Speech Therapy & AVT", nameHi: "स्पीच थेरेपी एवं AVT", category: "clinic", image: "/media/illus-ent-exam-child.webp", summary: "Speech therapist and auditory verbal trainer for speech, language and post-implant rehabilitation." },
  { slug: "voice-clinic", name: "Voice Clinic", nameHi: "वॉइस क्लिनिक", category: "clinic", image: "/media/photo-voice-clinic.webp", summary: "Evaluation of voice and vocal cord disorders including stroboscopy." },
  { slug: "allergy-clinic", name: "Allergy Clinic", nameHi: "एलर्जी क्लिनिक", category: "clinic", image: "/media/photo-allergy-exam.webp", summary: "Evaluation and management of nasal allergy." },
  { slug: "medical-store", name: "Medical Store / Dispensary", nameHi: "मेडिकल स्टोर", category: "support", image: null, summary: "An on-site medical store is listed on the hospital website and dispensary is included in the NABH scope listing." },
  { slug: "ambulance", name: "Ambulance", nameHi: "एम्बुलेंस", category: "support", image: "/media/hospital-exterior-dusk.webp", summary: "Open 24×7 – All Days. Ambulance service and emergency ENT care are available at the hospital. Call +91 86048 32357.", summaryHi: "24×7 खुला – सभी दिन। अस्पताल में एम्बुलेंस सेवा और आपातकालीन ईएनटी देखभाल उपलब्ध है। +91 86048 32357 पर कॉल करें।" },
  // Added Dec 2026 after the hospital confirmed them (migration 0019).
  { slug: "hearing-aid-trial", name: "Hearing Aid Trial", nameHi: "हियरिंग एड ट्रायल", category: "clinic", image: "/media/photo-hearing-aid-fitting.webp", summary: "After your hearing test, try a hearing aid with guidance from the audiology team before you decide.", summaryHi: "श्रवण जाँच के बाद, निर्णय लेने से पहले ऑडियोलॉजी टीम के मार्गदर्शन में हियरिंग एड आज़माएँ।" },
  { slug: "hearing-aid-programming", name: "Hearing Aid Programming", nameHi: "हियरिंग एड प्रोग्रामिंग", category: "clinic", image: "/media/photo-hearing-aid-counselling.webp", summary: "Digital hearing aids are programmed to your hearing test results and fine-tuned at follow-up visits.", summaryHi: "डिजिटल हियरिंग एड को आपकी श्रवण जाँच के परिणामों के अनुसार प्रोग्राम किया जाता है और फॉलो-अप में समायोजित किया जाता है।" },
  { slug: "sleep-lab", name: "Sleep Lab for Snoring", nameHi: "खर्राटों के लिए स्लीप लैब", category: "diagnostic", image: null, summary: "Sleep study for snoring and suspected sleep apnea, recording breathing and oxygen levels during sleep to guide treatment.", summaryHi: "खर्राटे और स्लीप एपनिया की आशंका में स्लीप स्टडी: नींद के दौरान साँस और ऑक्सीजन रिकॉर्ड कर उपचार तय करने में मदद।" },
  { slug: "ear-ct-diagnostics", name: "Ear CT & Diagnostic Testing", nameHi: "कान का सीटी स्कैन एवं जाँच", category: "diagnostic", image: null, summary: "CT scan of the ear (temporal bone) and related diagnostic tests when the ENT specialist advises them, for example before ear surgery.", summaryHi: "ईएनटी विशेषज्ञ की सलाह पर कान (टेम्पोरल बोन) का सीटी स्कैन और संबंधित जाँचें, जैसे कान की सर्जरी से पहले।" },
  { slug: "ear-nose-piercing", name: "Ear & Nose Piercing", nameHi: "कान एवं नाक छिदवाना", category: "clinic", image: null, summary: "Ear and nose piercing done at the hospital by the clinical team, with aftercare advice.", summaryHi: "अस्पताल में क्लिनिकल टीम द्वारा कान व नाक छिदवाना, बाद की देखभाल की सलाह के साथ।" },
  { slug: "insurance-desk", name: "Insurance & TPA Desk", nameHi: "बीमा एवं टीपीए डेस्क", category: "support", image: "/media/photo-tpa-desk.webp", summary: "Guidance on cashless and reimbursement processes with empanelled insurers and TPAs." },
];

export const EQUIPMENT = [
  { slug: "anaesthesia-workstation", facility: "operation-theatre", name: "Anaesthesia workstation", manufacturer: "GE", description: "Anaesthesia delivery and ventilation workstation used during surgery under general anaesthesia.", usedFor: "General anaesthesia for ENT surgery", image: "/media/ot-equipment.webp", sourceNote: "Listed as 'GE Latest Anesthesia Station' on pankajent.com/case-details/" },
  { slug: "multipara-monitors", facility: "operation-theatre", name: "Multi-parameter patient monitors", manufacturer: "L&T", description: "Continuous monitoring of vital signs such as ECG, oxygen saturation and blood pressure during procedures.", usedFor: "Intra-operative and recovery monitoring", image: "/media/ot-portrait.webp", sourceNote: "Listed as 'L&T Multi-Para monitors'" },
  { slug: "operating-microscopes", facility: "operation-theatre", name: "Operating microscopes with multiple display units", manufacturer: "Carl Zeiss", description: "Surgical microscopes providing magnified, illuminated views for microscopic ear and laryngeal surgery, with display units for the surgical team.", usedFor: "Micro-ear surgery, microlaryngeal surgery", image: "/media/ot-microscope-surgery.webp", sourceNote: "Listed as 'Carl Zeis sensara operating microscopes with multiple display unit' — exact model to be confirmed" },
  { slug: "endoscopic-system", facility: "endoscopy", name: "Endoscopic system with HD camera", manufacturer: "KARL STORZ", description: "Rigid endoscopes, light source, HD camera and monitor for diagnostic endoscopy and endoscopic sinus surgery.", usedFor: "Nasal, sinus, ear and laryngeal endoscopy; FESS", image: "/media/endoscopy-system.webp", sourceNote: "Listed as 'STORZ TOPLINE endoscopic system with monitor Spykar HD Camera System' — camera model to be confirmed" },
  { slug: "microdebrider", facility: "operation-theatre", name: "Microdebrider for sinus surgery", manufacturer: "Medtronic", description: "A powered instrument that removes soft tissue such as polyps with precision during endoscopic sinus surgery.", usedFor: "Endoscopic sinus surgery, polypectomy", image: "/media/ot-complete.webp", sourceNote: "Listed as 'Medtronic microdebrider for Sinus surgeries'" },
  { slug: "stroboscope", facility: "voice-clinic", name: "Stroboscope", manufacturer: "KARL STORZ", description: "Uses synchronised flashing light to show vocal fold vibration in slow motion for voice assessment.", usedFor: "Voice clinic evaluation", image: "/media/photo-endoscopy-tower.webp", sourceNote: "Listed as 'STORZ Stroboscope'" },
  { slug: "coblator", facility: "operation-theatre", name: "Coblation units", manufacturer: null, description: "Radiofrequency-based coblation system used in selected tonsil, adenoid and airway procedures.", usedFor: "Selected throat and airway procedures", image: null, sourceNote: "Listed as 'System Coblator Units' — manufacturer to be confirmed" },
  { slug: "co2-laser", facility: "operation-theatre", name: "CO₂ laser with micromanipulator", manufacturer: null, description: "Surgical CO₂ laser coupled to the operating microscope through a micromanipulator for precise laryngeal and selected nasal procedures.", usedFor: "Laser microlaryngeal surgery", image: "/media/laser-unit.webp", sourceNote: "Listed as 'LOKTAL radiofrequency CO2 Laser with micromanupulator' — manufacturer/model to be confirmed" },
];

type FaqSeed = { category: string; q: string; a: string; qHi?: string; aHi?: string; keywords: string };
export const GENERAL_FAQS: FaqSeed[] = [
  { category: "appointment", q: "How do I book an appointment?", a: "Use the Book Appointment page to choose a speciality, doctor, date and session, and submit your request. You will receive a reference number immediately. The reception team then calls you to confirm. You can also call +91 86048 32357.", qHi: "अपॉइंटमेंट कैसे बुक करें?", aHi: "बुक अपॉइंटमेंट पेज पर विभाग, डॉक्टर, तारीख और सत्र चुनकर अनुरोध भेजें। आपको तुरंत एक रेफरेंस नंबर मिलेगा। इसके बाद रिसेप्शन टीम पुष्टि के लिए आपको कॉल करेगी। आप +91 86048 32357 पर कॉल भी कर सकते हैं।", keywords: "book appointment booking request opd reserve बुक अपॉइंटमेंट" },
  { category: "appointment", q: "Is my appointment confirmed when I submit the form?", a: "No. Submitting the form creates an appointment request. It is confirmed only after the hospital team contacts you. You can check the current status anytime on the Appointment Status page using your reference number and mobile number.", qHi: "क्या फॉर्म भेजते ही अपॉइंटमेंट पक्का हो जाता है?", aHi: "नहीं। फॉर्म भेजने से अपॉइंटमेंट अनुरोध बनता है। अस्पताल टीम के संपर्क करने के बाद ही इसकी पुष्टि होती है। रेफरेंस नंबर और मोबाइल नंबर से अपॉइंटमेंट स्टेटस पेज पर स्थिति देखें।", keywords: "confirm confirmation status pending पुष्टि" },
  { category: "appointment", q: "How can I cancel or reschedule my appointment?", a: "Open the Appointment Status page, enter your reference number and mobile number, and choose Cancel or Reschedule. You can also call the hospital.", qHi: "अपॉइंटमेंट रद्द या बदलें कैसे?", aHi: "अपॉइंटमेंट स्टेटस पेज पर रेफरेंस नंबर और मोबाइल नंबर डालें और रद्द करें या समय बदलें चुनें। आप अस्पताल को कॉल भी कर सकते हैं।", keywords: "cancel reschedule change date रद्द बदलें" },
  { category: "appointment", q: "What should I bring to my consultation?", a: "Bring any previous prescriptions, test reports, scans and hearing reports, a list of medicines you take, a photo ID, and your insurance card or scheme card if you plan to use one. Please do not upload medical reports on the website.", qHi: "परामर्श के लिए क्या लाएँ?", aHi: "पुराने पर्चे, जाँच रिपोर्ट, स्कैन व श्रवण रिपोर्ट, दवाइयों की सूची, फोटो पहचान पत्र और बीमा/योजना कार्ड साथ लाएँ। कृपया वेबसाइट पर मेडिकल रिपोर्ट अपलोड न करें।", keywords: "bring documents reports prepare visit what to carry दस्तावेज़" },
  { category: "timings", q: "What are the OPD timings?", a: "The hospital is open 24×7, all days, for emergency ENT care. Each doctor's OPD timings are separate, so please call +91 86048 32357 for current OPD timings before visiting.", qHi: "ओपीडी का समय क्या है?", aHi: "अस्पताल आपातकालीन ईएनटी देखभाल के लिए सभी दिन 24×7 खुला है। हर डॉक्टर का ओपीडी समय अलग है, इसलिए वर्तमान ओपीडी समय के लिए आने से पहले +91 86048 32357 पर कॉल करें।", keywords: "timing timings hours opd open time 24x7 समय" },
  { category: "location", q: "Where is Pankaj ENT Hospital located?", a: "56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Near Puran Nagar Chauraha, Lucknow, Uttar Pradesh 226005. Use the Get Directions button for Google Maps.", qHi: "पंकज ईएनटी अस्पताल कहाँ है?", aHi: "56-सी, सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग, पूरन नगर चौराहे के पास, लखनऊ, उत्तर प्रदेश 226005। गूगल मैप्स के लिए 'रास्ता देखें' बटन दबाएँ।", keywords: "address location where directions map alambagh पता" },
  { category: "insurance", q: "Is cashless treatment available?", a: "The hospital states that it is empanelled with a range of insurance companies and TPAs for cashless and reimbursement-based services. Eligibility and approval are decided by your insurer or TPA. Contact the insurance desk with your policy details to check.", qHi: "क्या कैशलेस इलाज उपलब्ध है?", aHi: "अस्पताल के अनुसार यह कई बीमा कंपनियों और टीपीए से कैशलेस व प्रतिपूर्ति सेवाओं हेतु जुड़ा है। पात्रता और स्वीकृति आपकी बीमा कंपनी/टीपीए तय करती है। जाँच के लिए पॉलिसी विवरण के साथ बीमा डेस्क से संपर्क करें।", keywords: "insurance cashless tpa mediclaim policy बीमा कैशलेस" },
  { category: "insurance", q: "Is treatment available under Ayushman Bharat (PM-JAY)?", a: "Yes. Pankaj ENT Hospital accepts Ayushman Bharat (PM-JAY) cards. Eligible beneficiaries receive cashless treatment for ENT procedures covered under the scheme. Please bring your Ayushman card and Aadhaar card.", qHi: "क्या आयुष्मान भारत (PM-JAY) के तहत इलाज होता है?", aHi: "हाँ। पंकज ईएनटी अस्पताल में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है। पात्र लाभार्थियों को योजना में शामिल ईएनटी प्रक्रियाओं का कैशलेस इलाज मिलता है। कृपया अपना आयुष्मान कार्ड और आधार कार्ड साथ लाएँ।", keywords: "ayushman pmjay pm-jay golden card government scheme आयुष्मान" },
  { category: "departments", q: "Which conditions are treated at the hospital?", a: "Ear, nose, throat and head & neck conditions, including chronic ear infection, hearing loss, sinus and nasal blockage, tonsil and voice problems, salivary gland blockage and neck lumps. Hearing tests, hearing aids, cochlear implant evaluation, speech therapy and vertigo evaluation are also available.", qHi: "अस्पताल में किन बीमारियों का इलाज होता है?", aHi: "कान, नाक, गला और सिर-गर्दन की समस्याएँ — जैसे कान बहना, कम सुनना, साइनस व नाक बंद होना, टॉन्सिल व आवाज़ की समस्या, लार ग्रंथि की रुकावट और गर्दन की गांठ। श्रवण जाँच, हियरिंग एड, कॉक्लियर इम्प्लांट मूल्यांकन, स्पीच थेरेपी और वर्टिगो जाँच भी उपलब्ध है।", keywords: "treat conditions departments services specialities इलाज" },
  { category: "patient_care", q: "Is there a pharmacy at the hospital?", a: "The hospital website lists an on-site medical store. Please ask at reception for current timings.", qHi: "क्या अस्पताल में दवा की दुकान है?", aHi: "अस्पताल की वेबसाइट पर परिसर में मेडिकल स्टोर दर्शाया गया है। वर्तमान समय के लिए रिसेप्शन से पूछें।", keywords: "pharmacy medical store medicine chemist दवा" },
  { category: "patient_care", q: "Is an ambulance available?", a: "Yes. The hospital is open 24×7, all days, with ambulance service. Please call +91 86048 32357. In a life-threatening emergency, call 112.", qHi: "क्या एम्बुलेंस उपलब्ध है?", aHi: "हाँ। अस्पताल सभी दिन 24×7 खुला है और एम्बुलेंस सेवा उपलब्ध है। +91 86048 32357 पर कॉल करें। जानलेवा आपात स्थिति में 112 पर कॉल करें।", keywords: "ambulance emergency transport एम्बुलेंस" },
  { category: "patient_care", q: "What should I do in an emergency?", a: "For a life-threatening emergency such as severe breathing difficulty, heavy bleeding or loss of consciousness, call 112 or go to the nearest emergency department immediately. For urgent ENT problems, the hospital is open 24×7, all days: call +91 86048 32357, 0522-4010637 or 0522-4071220.", qHi: "आपात स्थिति में क्या करें?", aHi: "साँस लेने में गंभीर कठिनाई, अधिक खून बहना या बेहोशी जैसी जानलेवा स्थिति में तुरंत 112 पर कॉल करें या नज़दीकी आपातकालीन विभाग जाएँ। तत्काल ईएनटी समस्या के लिए अस्पताल सभी दिन 24×7 खुला है: +91 86048 32357, 0522-4010637 या 0522-4071220 पर कॉल करें।", keywords: "emergency urgent bleeding breathing आपात" },
  { category: "patient_care", q: "Can I share my medical reports through the website?", a: "No. To protect your privacy, the website does not accept medical reports. Please bring them to your consultation.", qHi: "क्या मैं वेबसाइट पर मेडिकल रिपोर्ट भेज सकता हूँ?", aHi: "नहीं। आपकी गोपनीयता के लिए वेबसाइट मेडिकल रिपोर्ट स्वीकार नहीं करती। कृपया परामर्श के समय साथ लाएँ।", keywords: "reports upload privacy data रिपोर्ट" },
  // Client-approved FAQ wording (Dec 2026 brief, Phase 5). Appended so existing ids stay stable; migration 0018 lists them first.
  { category: "departments", q: "Which doctor should I consult for ear, nose and throat problems?", a: "An ENT specialist evaluates and treats conditions affecting the ears, nose, throat and related structures.", qHi: "कान, नाक और गले की समस्याओं के लिए किस डॉक्टर से परामर्श लें?", aHi: "ईएनटी विशेषज्ञ कान, नाक, गले और उनसे जुड़ी संरचनाओं की समस्याओं की जाँच और इलाज करते हैं।", keywords: "which doctor ent specialist ear nose throat कौन सा डॉक्टर" },
  { category: "appointment", q: "Do I need an appointment?", a: "Contact the hospital to confirm appointment availability and consultation timings.", qHi: "क्या अपॉइंटमेंट ज़रूरी है?", aHi: "अपॉइंटमेंट की उपलब्धता और परामर्श समय की पुष्टि के लिए अस्पताल से संपर्क करें।", keywords: "appointment needed walk in अपॉइंटमेंट ज़रूरी" },
  { category: "departments", q: "Does the hospital provide sinus treatment?", a: "Contact our ENT team for assessment and information about available treatment options.", qHi: "क्या अस्पताल में साइनस का इलाज होता है?", aHi: "जाँच और उपलब्ध उपचार विकल्पों की जानकारी के लिए हमारी ईएनटी टीम से संपर्क करें।", keywords: "sinus sinusitis treatment साइनस" },
  { category: "departments", q: "Does the hospital treat children?", a: "Please contact the hospital to confirm pediatric ENT consultation availability.", qHi: "क्या अस्पताल में बच्चों का इलाज होता है?", aHi: "बच्चों के ईएनटी परामर्श की उपलब्धता की पुष्टि के लिए कृपया अस्पताल से संपर्क करें।", keywords: "children child kids pediatric paediatric बच्चे" },
];

export const BANNERS = [
  { eyebrow: "Pankaj Ear, Nose & Throat Hospital", eyebrowHi: "पंकज नाक, कान एवं गला अस्पताल", title: "Dedicated ENT Hospital in Alambagh, Lucknow", titleHi: "आलमबाग, लखनऊ में समर्पित ईएनटी अस्पताल", subtitle: "Ear, nose, throat and head & neck care with audiology, speech therapy, endoscopy and operation theatre facilities under one roof.", subtitleHi: "ऑडियोलॉजी, स्पीच थेरेपी, एंडोस्कोपी और ऑपरेशन थिएटर सुविधाओं के साथ कान, नाक, गला व सिर-गर्दन की देखभाल एक ही स्थान पर।", image: "/media/photo-exterior.webp", imageMobile: "/media/photo-exterior.webp", alt: "Pankaj ENT Hospital building, Singar Nagar, Alambagh, Lucknow", cta: ["Book Appointment", "अपॉइंटमेंट बुक करें", "/book-appointment/"], cta2: ["Explore Specialities", "विभाग देखें", "/specialities/"] },
  { eyebrow: "Diagnosis & surgical care", eyebrowHi: "निदान एवं सर्जिकल देखभाल", title: "ENT Diagnosis and Surgical Care", titleHi: "ईएनटी निदान एवं सर्जिकल देखभाल", subtitle: "Microscope- and endoscope-assisted ear, nose and throat procedures, planned after careful evaluation and explained clearly before treatment.", subtitleHi: "माइक्रोस्कोप व एंडोस्कोप की सहायता से कान, नाक व गले की प्रक्रियाएँ — सावधानीपूर्वक जाँच के बाद और इलाज से पहले स्पष्ट जानकारी के साथ।", image: "/media/ot-microscope-surgery.webp", imageMobile: "/media/ot-portrait.webp", alt: "ENT surgical team operating with an operating microscope at Pankaj ENT Hospital", cta: ["View Treatments", "उपचार देखें", "/specialities/"], cta2: ["Facilities & Diagnostics", "सुविधाएँ एवं जाँच", "/facilities-diagnostics/"] },
  { eyebrow: "Hearing care", eyebrowHi: "श्रवण देखभाल", title: "Hearing Care from Tests to Cochlear Implants", titleHi: "श्रवण जाँच से कॉक्लियर इम्प्लांट तक", subtitle: "Audiometry, OAE and BERA, hearing aids, speech therapy and cochlear implant evaluation for children and adults.", subtitleHi: "बच्चों व वयस्कों के लिए ऑडियोमेट्री, OAE, BERA, हियरिंग एड, स्पीच थेरेपी और कॉक्लियर इम्प्लांट मूल्यांकन।", image: "/media/audiometry-booth.webp", imageMobile: "/media/audiometry-booth.webp", alt: "Audiologist conducting a hearing test in the sound-treated audiometry booth", cta: ["Hearing Care", "श्रवण देखभाल", "/cochlear-implant-surgery-in-lucknow/"], cta2: ["Hearing Questionnaire", "श्रवण प्रश्नावली", "/hearing-check/"] },
  { eyebrow: "Insurance guidance", eyebrowHi: "बीमा मार्गदर्शन", title: "Insurance, TPA & Ayushman Bharat Guidance", titleHi: "बीमा, टीपीए एवं आयुष्मान भारत मार्गदर्शन", subtitle: "Our insurance desk helps you understand cashless and reimbursement options. Coverage and eligibility are subject to insurer, TPA and scheme verification.", subtitleHi: "हमारी बीमा डेस्क कैशलेस व प्रतिपूर्ति विकल्प समझने में मदद करती है। कवरेज व पात्रता बीमा कंपनी, टीपीए और योजना के सत्यापन पर निर्भर है।", image: "/media/hospital-entrance.webp", imageMobile: "/media/hospital-entrance-close.webp", alt: "Main entrance of Pankaj ENT Hospital", cta: ["Insurance & TPA", "बीमा एवं टीपीए", "/insurance-tpa/"], cta2: ["Ayushman Bharat", "आयुष्मान भारत", "/ayushman-bharat/"] },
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

export const GALLERY: Array<{ url: string; alt: string; category: string; representative?: boolean; video?: string; title?: string }> = [
  { url: "/media/hospital-exterior-wide.webp", alt: "Pankaj ENT Hospital building, front view", category: "hospital" },
  { url: "/media/hospital-exterior-dusk.webp", alt: "Hospital building at dusk with ambulance parked outside", category: "hospital" },
  { url: "/media/hospital-entrance.webp", alt: "Main entrance with Hindi signage 'पंकज नाक, कान, गला अस्पताल'", category: "hospital" },
  { url: "/media/hospital-side-view.webp", alt: "Side view of the hospital building", category: "hospital" },
  { url: "/media/hospital-front-panorama.webp", alt: "Panoramic front view of the hospital", category: "hospital" },
  { url: "/media/waiting-area.webp", alt: "Patient waiting area with information boards", category: "facilities" },
  { url: "/media/procedure-room.webp", alt: "ENT procedure room with examination unit", category: "facilities" },
  { url: "/media/audiometry-booth.webp", alt: "Sound-treated audiometry booth", category: "equipment" },
  { url: "/media/endoscopy-system.webp", alt: "Endoscopy display system with HD monitor", category: "equipment" },
  { url: "/media/laser-unit.webp", alt: "Surgical laser unit in the operation theatre", category: "equipment" },
  { url: "/media/vertigo-clinic-room.webp", alt: "Vertigo clinic examination room", category: "facilities" },
  { url: "/media/ot-wide.webp", alt: "Operation theatre with operating table and equipment", category: "operation_theatre" },
  { url: "/media/ot-equipment.webp", alt: "Anaesthesia and monitoring equipment in the operation theatre", category: "operation_theatre" },
  { url: "/media/ot-complete.webp", alt: "Operation theatre set up for ENT surgery", category: "operation_theatre" },
  { url: "/media/ot-microscope-surgery.webp", alt: "Surgeons operating with an operating microscope", category: "operation_theatre" },
  { url: "/media/ot-head-neck-surgery.webp", alt: "Surgeon using an operating microscope during a procedure", category: "operation_theatre" },
  { url: "/media/surgical-team.webp", alt: "The surgical team of Pankaj ENT Hospital in the operation theatre", category: "events" },
  { url: "/media/dr-pankaj-srivastava-desk.webp", alt: "Dr. Pankaj Srivastava in his consultation room", category: "doctors" },
  { url: "/media/dr-pankaj-srivastava-scrubs.webp", alt: "Dr. Pankaj Srivastava in surgical scrubs", category: "doctors" },
  { url: "/media/ot-portrait.webp", alt: "Dr. Pankaj Srivastava introduces the hospital (video)", category: "video", video: "/media/video/dr-pankaj-introduction.mp4", title: "Introduction by Dr. Pankaj Srivastava" },
  { url: "/media/vertigo-clinic-room.webp", alt: "Vertigo clinic walkthrough (video)", category: "video", video: "/media/video/vertigo-clinic.mp4", title: "Vertigo clinic walkthrough" },
  { url: "/media/endoscopy-system.webp", alt: "ENT endoscopy view (video)", category: "video", video: "/media/video/ent-endoscopy.mp4", title: "ENT endoscopy view" },
  { url: "/media/waiting-area.webp", alt: "OPD consultation (video)", category: "video", video: "/media/video/opd-consultation.mp4", title: "OPD consultation" },
];

// November 2026 photo shoot (scripts/export-photos.mjs). One frame per subject; burst repeats and "- Copy" files are excluded.
// Patient-identifiable frames are listed in docs/photo-shoot-content.md and need written consent before publication.
export const SHOOT_GALLERY: Array<{ name: string; alt: string; altHi: string; category: string }> = [
  { name: "photo-exterior", alt: "Pankaj ENT Hospital building, Singar Nagar, Alambagh", altHi: "पंकज ईएनटी अस्पताल भवन, सिंगार नगर, आलमबाग", category: "hospital" },
  { name: "photo-entrance", alt: "Glass entrance doors leading into the hospital lobby", altHi: "अस्पताल लॉबी का काँच का प्रवेश द्वार", category: "hospital" },
  { name: "photo-reception", alt: "Reception desk of Pankaj ENT Hospital", altHi: "पंकज ईएनटी अस्पताल का रिसेप्शन", category: "hospital" },
  { name: "photo-lobby", alt: "Ground-floor lobby with the registration counter and seating", altHi: "भूतल लॉबी, पंजीकरण काउंटर व बैठने की जगह", category: "facilities" },
  { name: "photo-waiting-hall", alt: "OPD waiting hall with patient seating", altHi: "ओपीडी प्रतीक्षा कक्ष", category: "facilities" },
  { name: "photo-lounge", alt: "Lounge with the hospital's certificates and awards", altHi: "प्रमाणपत्रों व सम्मानों वाला लाउंज", category: "facilities" },
  { name: "photo-director", alt: "Dr. Pankaj Srivastava, Director, in his ENT consultation room", altHi: "डॉ. पंकज श्रीवास्तव, निदेशक, अपने परामर्श कक्ष में", category: "doctors" },
  { name: "photo-ent-examination", alt: "Dr. Pankaj Srivastava examining a patient's ear with an otoscope", altHi: "डॉ. पंकज श्रीवास्तव ओटोस्कोप से कान की जाँच करते हुए", category: "doctors" },
  { name: "photo-consultation", alt: "Dr. Pankaj Srivastava explaining findings to a patient", altHi: "डॉ. पंकज श्रीवास्तव मरीज़ को जाँच के परिणाम समझाते हुए", category: "doctors" },
  { name: "photo-head-light-exam", alt: "ENT examination using an LED headlight", altHi: "एलईडी हेडलाइट से ईएनटी जाँच", category: "doctors" },
  { name: "photo-team", alt: "Dr. Pankaj Srivastava with members of the hospital team", altHi: "डॉ. पंकज श्रीवास्तव अस्पताल टीम के साथ", category: "events" },
  { name: "photo-audiometry", alt: "Hearing test in the sound-treated audiometry booth", altHi: "ध्वनि-रोधी ऑडियोमेट्री बूथ में श्रवण जाँच", category: "equipment" },
  { name: "photo-audiometer", alt: "Audiometer console used for hearing tests", altHi: "श्रवण जाँच हेतु ऑडियोमीटर", category: "equipment" },
  { name: "photo-hearing-aid-counselling", alt: "Hearing-aid counselling at the audiology desk", altHi: "ऑडियोलॉजी डेस्क पर हियरिंग एड परामर्श", category: "facilities" },
  { name: "photo-hearing-aid-fitting", alt: "Behind-the-ear hearing aid fitted on a patient", altHi: "मरीज़ को लगाया गया कान के पीछे वाला हियरिंग एड", category: "equipment" },
  { name: "photo-endoscopy-unit", alt: "ENT endoscopy unit with HD camera tower and examination chair", altHi: "एचडी कैमरा टावर व जाँच कुर्सी वाली ईएनटी एंडोस्कोपी यूनिट", category: "equipment" },
  { name: "photo-operation-theatre", alt: "Operation theatre with operating table and ceiling lights", altHi: "ऑपरेशन टेबल व सीलिंग लाइट वाला ऑपरेशन थिएटर", category: "operation_theatre" },
  { name: "photo-ward", alt: "In-patient room with electric beds and bedside monitoring", altHi: "इलेक्ट्रिक बेड व मॉनिटरिंग वाला भर्ती कक्ष", category: "facilities" },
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
    title: "Preparing for Your ENT Visit", titleHi: "ईएनटी परामर्श की तैयारी",
    excerpt: "A practical checklist of what to bring and what to expect at your consultation.",
    body: "## Before you come\n\n- Request an appointment online or call the hospital. Keep your **reference number**.\n- Note your symptoms: when they started, what makes them better or worse, and any previous treatment.\n- Make a list of the medicines you take, including any allergies.\n\n## What to bring\n\n- Previous prescriptions, test reports, scans and hearing reports\n- A photo ID\n- Insurance card, TPA card or scheme card, if you plan to use one\n- Hearing aids or speech processors, if you use them\n\n## At the hospital\n\n- Arrive a little before your session and check in at reception.\n- If the OPD token system is in use, you will receive a token number and can follow the queue on the token board.\n- Your doctor will examine you and may advise tests such as audiometry or endoscopy.\n\n## After your consultation\n\n- Follow the advice and prescriptions given by your doctor.\n- Book follow-up visits as advised.",
    reviewer: null,
  },
  {
    slug: "using-health-insurance-at-the-hospital", category: "patient_guide", status: "published",
    title: "Using Health Insurance: Cashless and Reimbursement Basics", titleHi: "स्वास्थ्य बीमा का उपयोग: कैशलेस व प्रतिपूर्ति",
    excerpt: "How cashless pre-authorisation and reimbursement generally work, and the documents usually needed.",
    body: "## Two ways to use insurance\n\n**Cashless:** the hospital's insurance desk sends a pre-authorisation request to your insurer or TPA. If approved, the approved amount is settled directly between the insurer/TPA and the hospital. Amounts not covered by your policy are payable by you.\n\n**Reimbursement:** you pay the hospital and later submit the bills and documents to your insurer for reimbursement as per your policy.\n\n## Documents usually needed\n\n- Insurance/TPA card and policy number\n- Photo ID of the patient (and policy holder, if different)\n- Doctor's advice and relevant reports\n- For corporate policies: employee ID\n\n## Important\n\n- The insurance desk is a facilitator. **Approval, eligibility and the amount covered are decided by your insurer or TPA**, and a request can be declined or partially approved.\n- Contact the hospital before planned treatment so the desk can guide you on the current empanelment list.\n\n*General information only; your policy terms apply.*",
    reviewer: null,
  },
  { slug: "can-ear-wax-cause-pain", category: "ear", status: "in_review", title: "Can Ear Wax Cause Pain? Symptoms, Causes and When to See a Doctor", titleHi: null, excerpt: "Original post URL existed on pankajent.com but returned an empty page (PDF-A #2). Draft awaiting content recovery and clinical review.", body: "_Draft: original content not recoverable from the public site. To be written or restored and reviewed by a clinician before publication._", reviewer: null },
  { slug: "is-sinus-curable-without-surgery", category: "nose_sinus", status: "in_review", title: "Is Sinus Curable Without Surgery? ENT Treatments That Work", titleHi: null, excerpt: "Original post URL existed on pankajent.com but returned an empty page (PDF-A #2). Draft awaiting content recovery and clinical review.", body: "_Draft: original content not recoverable from the public site. To be written or restored and reviewed by a clinician before publication._", reviewer: null },
  { slug: "what-is-tympanoplasty", category: "ear", status: "draft", title: "Tympanoplasty: Why It Is Needed and How Recovery Works", titleHi: null, excerpt: "Topic from the former /tympanoplasty-in-lucknow/ page (blank on the live site).", body: "_Draft placeholder for clinician-written content._", reviewer: null },
  { slug: "voice-care-basics", category: "throat_voice", status: "draft", title: "Everyday Voice Care", titleHi: null, excerpt: "Practical voice-care habits for teachers, speakers and singers.", body: "_Draft placeholder for clinician-written content._", reviewer: null },
];
