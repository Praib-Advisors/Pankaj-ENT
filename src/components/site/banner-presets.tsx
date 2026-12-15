import {
  Activity, Ambulance, AudioLines, BadgeCheck, BedDouble, BookOpen, Building2, CalendarCheck, CalendarClock, CircleHelp, ClipboardList, Clock, Ear, FileText, GraduationCap,
  HeartPulse, Hospital, Images, Info, Languages, Mail, Map, MapPin, MessageSquareHeart, MicVocal, Microscope, Phone, Pill, ScanEye, Scale, ShieldCheck, Siren, Stethoscope, Ticket, Video, Wallet, Wind,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { EducationArt } from "./banner-art";
import { href, type Lang } from "@/i18n/dictionaries";
import type { BannerAction, BannerStyle } from "./page-banner";

type Contact = { phone: string; phoneDisplay: string; whatsapp: string; mapUrl: string };

/** Banner colour, highlights and buttons for each navigation page. Highlights name only what the page itself covers. */
export function pageBanner(page: keyof ReturnType<typeof presets>, lang: Lang, contact?: Contact): BannerStyle {
  return presets(lang, contact)[page];
}

function presets(lang: Lang, c?: Contact) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const h = (p: string) => href(lang, p);
  const book: BannerAction = { label: L("Book Appointment", "अपॉइंटमेंट बुक करें"), href: h("/book-appointment/"), icon: <CalendarCheck aria-hidden /> };
  const call = (label?: string, tone: BannerAction["tone"] = "outline"): BannerAction[] => (c ? [{ label: label ?? `${L("Call", "कॉल करें")} ${c.phoneDisplay}`, href: `tel:${c.phone}`, icon: <Phone aria-hidden />, tone }] : []);
  const outline = (label: string, path: string, icon?: React.ReactNode): BannerAction => ({ label, href: path.startsWith("#") ? path : h(path), icon, tone: "outline" });

  return {
    about: {
      theme: "navy", eyebrow: L("Our Hospital", "हमारा अस्पताल"), icon: <Hospital />,
      chips: [
        { label: L("Director: Dr. Pankaj Srivastava, M.S. (ENT)", "डायरेक्टर: डॉ. पंकज श्रीवास्तव, एमएस (ईएनटी)"), icon: <GraduationCap />, href: "#dir-h" },
        { label: L("Audiology & speech therapy", "ऑडियोलॉजी और स्पीच थेरेपी"), icon: <AudioLines /> },
        { label: L("Endoscopy unit", "एंडोस्कोपी यूनिट"), icon: <ScanEye /> },
        { label: L("Vertigo & allergy clinics", "वर्टिगो और एलर्जी क्लिनिक"), icon: <Activity /> },
      ],
      actions: [book, outline(L("Our Journey", "हमारी यात्रा"), "#journey")],
    },
    specialities: {
      theme: "blue", eyebrow: L("Departments & Services", "डिपार्टमेंट और सेवाएँ"), icon: <Stethoscope />,
      chips: [
        { label: L("Ear, Hearing & Balance", "कान, सुनना और बैलेंस"), icon: <Ear />, href: "#ear-hearing-balance" },
        { label: L("Nose & Sinus", "नाक और साइनस"), icon: <Wind />, href: "#nose-sinus" },
        { label: L("Throat, Voice & Speech", "गला, आवाज़ और स्पीच"), icon: <MicVocal />, href: "#throat-voice-speech" },
        { label: L("Head & Neck", "सिर और गर्दन"), icon: <HeartPulse />, href: "#head-neck" },
      ],
      actions: [book, outline(L("Symptom Guide", "लक्षण गाइड"), "/symptom-guide/", <CircleHelp aria-hidden />)],
    },
    doctors: {
      theme: "teal", eyebrow: L("Our Doctors", "हमारे डॉक्टर"), icon: <Stethoscope />,
      chips: [
        { label: L("Doctor profiles", "डॉक्टर प्रोफ़ाइल"), icon: <GraduationCap /> },
        { label: L("OPD schedule", "ओपीडी समय"), icon: <CalendarClock /> },
        { label: L("Online appointment request", "ऑनलाइन अपॉइंटमेंट रिक्वेस्ट"), icon: <CalendarCheck /> },
      ],
      actions: [book, ...call()],
    },
    facilities: {
      theme: "indigo", eyebrow: L("Diagnostics & Technology", "जाँच और तकनीक"), icon: <Microscope />,
      chips: [
        { label: L("Audiometry: PTA, OAE, BERA", "ऑडियोमेट्री: PTA, OAE, BERA"), icon: <AudioLines /> },
        { label: L("ENT endoscopy", "ईएनटी एंडोस्कोपी"), icon: <ScanEye /> },
        { label: L("Vertigo clinic", "वर्टिगो क्लिनिक"), icon: <Activity /> },
        { label: L("Operation theatre equipment", "ऑपरेशन थिएटर उपकरण"), icon: <Microscope />, href: "#equipment" },
      ],
      actions: [book, outline(L("ENT Tests", "ईएनटी जाँचें"), "/ent-diagnostic-services/", <ClipboardList aria-hidden />)],
    },
    diagnostics: {
      theme: "indigo", eyebrow: L("Tests at the Hospital", "अस्पताल में जाँचें"), icon: <ScanEye />,
      chips: [
        { label: L("Hearing & ear", "कान और सुनना"), icon: <Ear /> },
        { label: L("Balance (VNG / ENG)", "बैलेंस (VNG / ENG)"), icon: <Activity /> },
        { label: L("Nose, sinus & sleep", "नाक, साइनस और नींद"), icon: <Wind /> },
        { label: L("Throat & voice", "गला और आवाज़"), icon: <MicVocal /> },
      ],
      actions: [book, ...call()],
    },
    book: {
      theme: "navy", compact: true, eyebrow: L("Patient Care", "मरीज़ सेवा"), icon: <CalendarCheck />,
      chips: [
        { label: L("Reference number straight away", "तुरंत रेफरेंस नंबर"), icon: <Ticket /> },
        { label: L("Reception calls to confirm", "रिसेप्शन कन्फ़र्म करने के लिए कॉल करता है"), icon: <Phone /> },
        { label: L("No reports needed online", "ऑनलाइन रिपोर्ट की ज़रूरत नहीं"), icon: <ShieldCheck /> },
      ],
      actions: [...call(undefined, "light"), outline(L("Check status", "स्थिति देखें"), "/appointment-status/", <FileText aria-hidden />)],
    },
    status: {
      theme: "navy", compact: true, eyebrow: L("Your Appointment", "आपका अपॉइंटमेंट"), icon: <FileText />,
      chips: [{ label: L("Check status", "स्थिति देखें"), icon: <Info /> }, { label: L("Reschedule", "समय बदलें"), icon: <CalendarClock /> }, { label: L("Cancel", "रद्द करें"), icon: <CalendarCheck /> }],
      actions: [book, ...call()],
    },
    queue: {
      theme: "teal", compact: true, eyebrow: L("OPD Today", "आज की ओपीडी"), icon: <Ticket />,
      chips: [{ label: L("Token numbers only", "सिर्फ़ टोकन नंबर"), icon: <Ticket /> }, { label: L("No personal details shown", "कोई निजी जानकारी नहीं"), icon: <ShieldCheck /> }],
      actions: [book, ...call()],
    },
    insurance: {
      theme: "blue", eyebrow: L("Cashless & TPA", "कैशलेस और टीपीए"), icon: <ShieldCheck />,
      chips: [
        { label: L("Pre-authorisation help", "प्री-ऑथराइज़ेशन मदद"), icon: <BadgeCheck /> },
        { label: L("Reimbursement guidance", "रीइम्बर्समेंट मार्गदर्शन"), icon: <Wallet /> },
        { label: L("Document checklist", "दस्तावेज़ सूची"), icon: <FileText /> },
        { label: L("TPA office on ground floor", "ग्राउंड फ़्लोर पर टीपीए कार्यालय"), icon: <Building2 /> },
      ],
      actions: [...call(c && `${L("Insurance desk", "बीमा डेस्क")}: ${c.phoneDisplay}`, "light"), outline(L("Ayushman Bharat", "आयुष्मान भारत"), "/ayushman-bharat/", <BadgeCheck aria-hidden />)],
    },
    ayushman: {
      theme: "green", eyebrow: L("Ayushman Bharat – PM-JAY", "आयुष्मान भारत – PM-JAY"), icon: <BadgeCheck />,
      chips: [
        { label: L("Cashless ENT treatment", "कैशलेस ईएनटी इलाज"), icon: <Wallet /> },
        { label: L("Up to ₹5 lakh per family per year", "प्रति परिवार प्रति साल ₹5 लाख तक"), icon: <ShieldCheck /> },
        { label: L("Card verified at the hospital", "अस्पताल में कार्ड वेरिफिकेशन"), icon: <BadgeCheck /> },
      ],
      actions: [
        book,
        ...call(L("Call Now", "अभी कॉल करें"), "outline"),
        ...(c ? [{ label: "WhatsApp", href: `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(L("Hello, I have an Ayushman Bharat card and would like ENT treatment at Pankaj ENT Hospital.", "नमस्ते, मेरे पास आयुष्मान भारत कार्ड है और मैं पंकज ईएनटी अस्पताल में ईएनटी इलाज कराना चाहता/चाहती हूँ।"))}`, icon: <WhatsAppIcon />, tone: "whatsapp" as const }] : []),
        outline(L("Send enquiry", "पूछताछ भेजें"), "#ayushman-enquiry", <Mail aria-hidden />),
      ],
    },
    patientInfo: {
      theme: "teal", eyebrow: L("Plan Your Visit", "अपनी विज़िट की योजना"), icon: <ClipboardList />,
      chips: [
        { label: L("What to bring", "क्या लाएँ"), icon: <FileText />, href: "#bring" },
        { label: L("OPD process", "ओपीडी प्रक्रिया"), icon: <CalendarCheck />, href: "#opd" },
        { label: L("Admission & discharge", "भर्ती और डिस्चार्ज"), icon: <BedDouble />, href: "#admission" },
        { label: L("Medical store", "मेडिकल स्टोर"), icon: <Pill />, href: "#pharmacy" },
        { label: L("Ambulance", "एम्बुलेंस"), icon: <Ambulance />, href: "#ambulance" },
      ],
      actions: [book, outline(L("Emergency guidance", "इमरजेंसी मार्गदर्शन"), "#emergency", <Siren aria-hidden />)],
    },
    testimonials: {
      theme: "plum", eyebrow: L("Patient Experiences", "मरीज़ों के अनुभव"), icon: <MessageSquareHeart />,
      chips: [{ label: L("Shared only with consent", "सिर्फ़ सहमति से साझा"), icon: <ShieldCheck /> }],
      actions: [{ label: L("Share your experience", "अपना अनुभव शेयर करें"), href: h("/contact-us/"), icon: <MessageSquareHeart aria-hidden /> }, ...(c ? [{ label: L("Reviews on Google", "गूगल पर रिव्यू"), href: c.mapUrl, icon: <MapPin aria-hidden />, tone: "outline" as const }] : [])],
    },
    gallery: {
      theme: "plum", eyebrow: L("See Our Hospital", "हमारा अस्पताल देखें"), icon: <Images />,
      chips: [
        { label: L("Building", "भवन"), icon: <Hospital /> },
        { label: L("Facilities", "सुविधाएँ"), icon: <Building2 /> },
        { label: L("Equipment", "उपकरण"), icon: <Microscope /> },
        { label: L("Operation theatre", "ऑपरेशन थिएटर"), icon: <HeartPulse /> },
        { label: L("Videos", "वीडियो"), icon: <Video /> },
      ],
      actions: [book, ...(c ? [{ label: L("Get directions", "रास्ता देखें"), href: c.mapUrl, icon: <MapPin aria-hidden />, tone: "outline" as const }] : [])],
    },
    education: {
      theme: "teal", eyebrow: L("Learn About ENT Health", "ईएनटी स्वास्थ्य जानें"), icon: <BookOpen />, art: <EducationArt lang={lang} />,
      chips: [
        { label: L("Patient guides", "मरीज़ गाइड"), icon: <BookOpen /> },
        { label: L("ENT anatomy", "ईएनटी शरीर रचना"), icon: <Ear />, href: h("/ent-anatomy/") },
        { label: L("Symptom guide", "लक्षण गाइड"), icon: <CircleHelp />, href: h("/symptom-guide/") },
        { label: L("FAQs", "आम सवाल"), icon: <Info />, href: h("/faqs/") },
      ],
      actions: [book],
    },
    faqs: {
      theme: "blue", eyebrow: L("Questions & Answers", "सवाल और उत्तर"), icon: <CircleHelp />,
      chips: [
        { label: L("Appointments", "अपॉइंटमेंट"), icon: <CalendarCheck />, href: "#appointment" },
        { label: L("Timings", "समय"), icon: <Clock />, href: "#timings" },
        { label: L("Location", "पता"), icon: <MapPin />, href: "#location" },
        { label: L("Insurance", "बीमा"), icon: <ShieldCheck />, href: "#insurance" },
        { label: L("Treatments", "इलाज"), icon: <Stethoscope />, href: "#treatments" },
      ],
      actions: [{ label: L("Ask us", "हमसे पूछें"), href: h("/contact-us/"), icon: <Mail aria-hidden /> }, ...call()],
    },
    symptoms: {
      theme: "indigo", eyebrow: L("Find the Right Service", "सही सेवा खोजें"), icon: <CircleHelp />,
      chips: [{ label: L("Ear", "कान"), icon: <Ear /> }, { label: L("Nose", "नाक"), icon: <Wind /> }, { label: L("Throat", "गला"), icon: <MicVocal /> }, { label: L("Head & neck", "सिर और गर्दन"), icon: <HeartPulse /> }],
      actions: [book, ...call()],
    },
    anatomy: {
      theme: "blue", eyebrow: L("Educational Explorer", "समझाने वाली एक्सप्लोरर"), icon: <Ear />,
      chips: [{ label: L("Ear", "कान"), icon: <Ear /> }, { label: L("Nose", "नाक"), icon: <Wind /> }, { label: L("Throat", "गला"), icon: <MicVocal /> }],
      actions: [{ label: L("Symptom Guide", "लक्षण गाइड"), href: h("/symptom-guide/"), icon: <CircleHelp aria-hidden /> }, outline(L("Book Appointment", "अपॉइंटमेंट बुक करें"), "/book-appointment/", <CalendarCheck aria-hidden />)],
    },
    hearing: {
      theme: "teal", eyebrow: L("Hearing Awareness", "सुनने का ध्यान"), icon: <AudioLines />,
      chips: [{ label: L("Short questionnaire", "छोटी सवाल"), icon: <ClipboardList /> }, { label: L("Not a hearing test", "यह सुनने का टेस्ट नहीं है"), icon: <Info /> }],
      actions: [book, outline(L("Audiometry tests", "ऑडियोमेट्री जाँच"), "/audiometry-in-lucknow/", <AudioLines aria-hidden />)],
    },
    contact: {
      theme: "navy", eyebrow: L("Reach Us", "हम तक पहुँचें"), icon: <MapPin />,
      chips: [
        { label: L("Singar Nagar, Alambagh, Lucknow", "सिंगार नगर, आलमबाग, लखनऊ"), icon: <MapPin /> },
        { label: L("Phone & email", "फ़ोन और ईमेल"), icon: <Phone /> },
        { label: L("Languages: Hindi & English", "भाषाएँ: हिन्दी और अंग्रेज़ी"), icon: <Languages /> },
      ],
      actions: [
        book,
        ...call(L("Call Now", "अभी कॉल करें"), "outline"),
        ...(c ? [{ label: "WhatsApp", href: `https://wa.me/${c.whatsapp}`, icon: <WhatsAppIcon />, tone: "whatsapp" as const }, { label: L("Directions", "रास्ता देखें"), href: c.mapUrl, icon: <MapPin aria-hidden />, tone: "outline" as const }] : []),
      ],
    },
    sitemap: { theme: "navy", compact: true, eyebrow: L("All Pages", "सभी पेज"), icon: <Map /> },
    legal: { theme: "navy", compact: true, eyebrow: L("Hospital Policies", "अस्पताल की नीतियाँ"), icon: <Scale /> },
  } satisfies Record<string, BannerStyle>;
}
