import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Phone, MapPin, CalendarCheck, Stethoscope, Siren, ShieldCheck, BadgeCheck, Hospital, ScanEye, Microscope, ClipboardList, Clock, Mail, CreditCard, FileText, UserRound, Ear, Award, GraduationCap, Globe2, Users, Megaphone, Navigation, AudioLines, Orbit, MessagesSquare } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { LazyReviews } from "@/components/features/lazy-reviews";
import { LazyEnquiry } from "@/components/features/lazy-enquiry";
import { MapEmbed } from "@/components/features/map-embed";
import { googleReviewLinks, manualGoogleReviews, manualReviewSummary } from "@/content/google-reviews";
import { publishedWebsiteTestimonials } from "@/content/testimonials-website";
import { googleReviewsActive } from "@/lib/server/google-reviews";
import { getEnv, getDb } from "@/lib/server/db";
import { getDict, href, pick, type Lang } from "@/i18n/dictionaries";
import { whatsappUrl } from "@/lib/appointments";
import { getSettings } from "@/lib/server/context";
import * as C from "@/lib/server/content";
import { HomeHero } from "@/components/site/home-hero";
import { DoctorRail } from "@/components/features/doctor-rail";
import { ConditionsFinder } from "@/components/features/conditions-finder";
import { SpecialtyExplorer, type SpecialtyView, type SpecialtyLink } from "@/components/features/specialty-explorer";
import { Highlight247, JsonLd } from "@/components/site/blocks";
import { AyushmanCashlessStrip, InsurancePanel } from "@/components/site/insurance";
import { hospitalJsonLd, pageMetadata, siteUrl } from "@/lib/seo";
import { accreditationIsShown, accreditationLabel } from "@/lib/server/settings";
import { todayIST } from "@/lib/time";
import { CONCERNS } from "@/content/symptoms";
import { CENTRES } from "@/content/centres";
import { CONDITIONS, conditionForConcern } from "@/content/conditions";
import { HOSPITAL_FACTS, OPEN_24X7, UNCONFIRMED_PAGE_SLUGS as UNCONFIRMED_SLUGS } from "@/content/site";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/", absolute: true,
    title: lang === "hi" ? "लखनऊ का सर्वश्रेष्ठ ईएनटी अस्पताल | पंकज ईएनटी अस्पताल" : "Best ENT Hospital in Lucknow | Pankaj ENT Hospital",
    description: lang === "hi" ? "लखनऊ में ईएनटी विशेषज्ञ, ईएनटी सर्जन, ऑडियोलॉजिस्ट और स्पीच थेरेपी: सुनने की जाँच, वर्टिगो, साइनस, आवाज़ और गले की देखभाल, आलमबाग।" : "ENT specialist, ENT surgeon, audiologist and speech therapy in Alambagh, Lucknow: hearing test, vertigo, sinus, nosebleed, voice and sore throat care.",
    image: "/media/photo-exterior.webp",
  });
}

/** Section wrapper: one vertical rhythm for the page; `tone` sets the background band. */
function Sec({ id, tone, children, className, anchor }: { id: string; tone?: "tint" | "navy"; children: React.ReactNode; className?: string; anchor?: string }) {
  return (
    <section id={anchor} aria-labelledby={id} className={cn("scroll-mt-28 py-14 md:py-20", tone === "tint" && "bg-lavender", tone === "navy" && "bg-navy text-white")}>
      <div className={cn("container-x", className)}>{children}</div>
    </section>
  );
}
/** Section heading: title and optional lead, with an action aligned right on wide screens. */
function Head({ id, title, body, action, light }: { id: string; title: string; body?: string; action?: React.ReactNode; light?: boolean }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-5 md:mb-10 md:flex-row md:items-end">
      <div className="max-w-2xl">
        <h2 id={id} className={cn("h-section text-balance", light && "!text-white")}>{title}</h2>
        {body && <p className={cn("lead mt-3", light && "!text-white/85")}>{body}</p>}
      </div>
      {action}
    </div>
  );
}

export default async function Home({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const t = getDict(lang);
  const hi = lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const h = (p: string) => href(lang, p);
  const db = await getDb();
  const s = await getSettings();
  const env = await getEnv();
  const [specialities, treatments, doctors, faqs, announcements, insurers] = await Promise.all([
    C.getSpecialities(db), C.getPublishedTreatments(db), C.getDoctors(db), C.getFaqs(db), C.getAnnouncements(db), C.getInsurers(db),
  ]);
  const hosp = s.hospital;
  const director = doctors[0];
  const base = await siteUrl();
  const showAccreditation = accreditationIsShown(s);
  const listed = treatments.filter((tr) => !UNCONFIRMED_SLUGS.has(tr.slug));
  const trBySlug = new Map(listed.map((tr) => [tr.slug, tr]));
  const spBySlug = new Map(specialities.map((sp) => [sp.slug, sp]));
  const wa = whatsappUrl(hosp.whatsapp, L("Hello Pankaj ENT Hospital, I would like to book an appointment.", "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट बुक करना है।"));
  const reviewLinks = googleReviewLinks(env.GOOGLE_PLACE_ID);
  const book = (from: string, page?: string) => h(`/book-appointment/?from=${from}${page ? `&page=${page}` : ""}`);
  const address = hi ? `${hosp.addressLineHi}, ${hosp.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hosp.pincode}` : `${hosp.addressLine}, ${hosp.landmark}, ${hosp.city}, ${hosp.state} ${hosp.pincode}`;
  const trLink = (tr: (typeof listed)[number]): SpecialtyLink => ({ label: pick(tr, "short_title", lang), href: h(`/${tr.slug}/`) });
  const dedupe = (xs: SpecialtyLink[]) => xs.filter((x, i) => xs.findIndex((y) => y.href === x.href) === i);

  // 6 — Interactive specialties. Each list holds only published pages or existing facility anchors (src/content/centres.ts).
  const specialists = director ? [{ name: pick(director, "full_name", lang), role: pick(director, "designation", lang), href: h(`/doctors/${director.slug}/`), photo: null, photoAlt: "" }] : [];
  const specialtyItems: SpecialtyView[] = CENTRES.flatMap((c) => {
    const sp = spBySlug.get(c.specialitySlug);
    const svc = c.services.map((slug) => trBySlug.get(slug)).filter((x): x is NonNullable<typeof x> => Boolean(x));
    const extra = (kind: "clinic" | "diagnostic") => (c.extra ?? []).filter((e) => e.kind === kind).map((e) => ({ label: hi ? e.labelHi : e.label, href: h(e.path) }));
    const lead = svc[0];
    const intro = c.intro === "service" ? (lead ? pick(lead, "summary", lang) : "") : sp ? pick(sp, "summary", lang) : "";
    if (!sp || !svc.length || !intro) return [];
    const label = hi ? c.labelHi : c.label;
    return [{
      id: c.id, label, intro, image: c.image, imageAlt: photoAlt(c.image, lang, label),
      procedures: svc.filter((x) => x.kind === "treatment").map(trLink),
      clinics: dedupe([...svc.filter((x) => x.kind === "clinic").map(trLink), ...extra("clinic")]),
      diagnostics: dedupe([...svc.filter((x) => x.kind === "diagnostic").map(trLink), ...extra("diagnostic")]),
      conditions: c.concerns.map((id) => CONCERNS.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => Boolean(x)).map((x) => {
        const cond = conditionForConcern(x.id);
        return cond ? { label: hi ? x.labelHi : x.label, href: h(`/conditions/${cond.slug}/`) } : { label: hi ? x.labelHi : x.label };
      }),
      specialists,
      exploreHref: h(`/specialities/${sp.slug}/`),
      bookHref: book("home-specialty", `/specialities/${sp.slug}/`),
    }];
  });

  // 7 — Department-wise index: every published service of each department, grouped by kind, plus facility tests and clinics.
  const departments = specialities.map((sp) => {
    // The department's own pages, plus the pages its specialty centres share with it (e.g. endoscopy for throat and voice).
    const centres = CENTRES.filter((c) => c.specialitySlug === sp.slug);
    const shared = centres.flatMap((c) => c.services).map((slug) => trBySlug.get(slug)).filter((x): x is NonNullable<typeof x> => Boolean(x));
    const items = [...listed.filter((x) => x.speciality_id === sp.id), ...shared].filter((x, i, a) => a.findIndex((y) => y.slug === x.slug) === i);
    const extras = centres.flatMap((c) => c.extra ?? []);
    const ex = (kind: "clinic" | "diagnostic") => extras.filter((e) => e.kind === kind).map((e) => ({ label: hi ? e.labelHi : e.label, href: h(e.path) }));
    return {
      slug: sp.slug, name: pick(sp, "name", lang), summary: pick(sp, "summary", lang), href: h(`/specialities/${sp.slug}/`),
      cols: [
        { key: "treatment", list: items.filter((x) => x.kind === "treatment").map(trLink) },
        { key: "clinic", list: dedupe([...items.filter((x) => x.kind === "clinic").map(trLink), ...ex("clinic")]) },
        { key: "diagnostic", list: dedupe([...items.filter((x) => x.kind === "diagnostic").map(trLink), ...ex("diagnostic")]) },
      ],
    };
  }).filter((d) => d.cols.some((c) => c.list.length));
  const colTitle: Record<string, string> = { treatment: L("Procedures & treatments", "प्रक्रियाएँ और इलाज"), clinic: L("Clinics & therapy", "क्लिनिक और थेरेपी"), diagnostic: L("Diagnostic services", "जाँच सेवाएँ") };

  // 3 — Verified hospital highlights (about-us page, site.ts facts and hospital settings). No invented figures.
  const highlights = [
    { icon: UserRound, text: L(`${HOSPITAL_FACTS.experienceYears} years of ENT experience under Director Dr. Pankaj Srivastava`, `डायरेक्टर डॉ. पंकज श्रीवास्तव का ${HOSPITAL_FACTS.experienceYears} साल का ईएनटी अनुभव`) },
    ...(s.emergency.show_24x7 ? [{ icon: Siren, text: L("Open 24×7 – All Days, with emergency ENT care and ambulance", "24×7 खुला – सभी दिन, इमरजेंसी ईएनटी देखभाल और एम्बुलेंस के साथ") }] : []),
    ...(showAccreditation ? [{ icon: ShieldCheck, text: accreditationLabel(s, todayIST(), hi ? "hi" : "en") }] : []),
    { icon: AudioLines, text: L("In-house audiology, speech therapy and hearing-aid services", "अस्पताल में ही ऑडियोलॉजी, स्पीच थेरेपी और हियरिंग-एड सेवाएँ") },
    { icon: ScanEye, text: L("Endoscopy unit, allergy clinic and vertigo clinic", "एंडोस्कोपी यूनिट, एलर्जी क्लिनिक और वर्टिगो क्लिनिक") },
    { icon: Microscope, text: L("ENT operation theatre with operating microscopes, endoscopic systems and laser", "ऑपरेटिंग माइक्रोस्कोप, एंडोस्कोपिक सिस्टम और लेज़र वाला ईएनटी ऑपरेशन थिएटर") },
    { icon: BadgeCheck, text: L("Ayushman card accepted; cashless and insurance help desk", "आयुष्मान कार्ड स्वीकार; कैशलेस और बीमा हेल्प डेस्क") },
  ];

  // 9 — Equipment: approved hospital photographs only, one per card.
  const tech = [
    { img: "/media/photo-audiometry.webp", title: L("Audiology & hearing assessment", "ऑडियोलॉजी और सुनने की जाँच"), text: L("Sound-treated booth for pure tone audiometry, impedance, free-field audiometry, OAE and BERA.", "साउंड-प्रूफ़ बूथ में प्योर टोन ऑडियोमेट्री, इम्पीडेंस, फ्री-फ़ील्ड, OAE और BERA।"), href: h("/facilities-diagnostics/#audiology") },
    { img: "/media/photo-endoscopy-tower.webp", title: L("HD ENT endoscopy", "HD ईएनटी एंडोस्कोपी"), text: L("HD camera system to examine the nose, sinuses, ear, throat and voice box.", "नाक, साइनस, कान, गले और वॉइस बॉक्स की जाँच के लिए HD कैमरा सिस्टम।"), href: h("/endoscopy/") },
    { img: "/media/photo-operation-theatre.webp", title: L("ENT operation theatre", "ईएनटी ऑपरेशन थिएटर"), text: L("Operating microscopes, endoscopic systems, anaesthesia workstation and patient monitoring.", "ऑपरेटिंग माइक्रोस्कोप, एंडोस्कोपिक सिस्टम, बेहोशी की मशीन और मरीज़ की निगरानी।"), href: h("/facilities-diagnostics/#operation-theatre") },
    { img: "/media/laser-unit.webp", title: L("Laser surgery", "लेज़र सर्जरी"), text: L("Laser unit used for ENT procedures when your surgeon advises it.", "सर्जन की सलाह पर ईएनटी प्रक्रियाओं में उपयोग होने वाली लेज़र यूनिट।"), href: h("/laser-surgery-in-lucknow/") },
  ];

  // "Medical Facilities" list confirmed by the hospital (Dec 2026 brief; the last five confirmed on 11 Dec 2026). Wording unchanged.
  const svc = (slug: string, fallback: string) => (trBySlug.has(slug) ? h(`/${slug}/`) : h(fallback));
  const facilityList: [string, string][] = [
    [L("Ear and Hearing Care", "कान और सुनने से जुड़ी देखभाल"), h("/specialities/ear-hearing-balance/")],
    [L("Vertigo Clinic", "वर्टिगो क्लिनिक"), svc("vertigo-clinic", "/facilities-diagnostics/#vertigo-clinic")],
    [L("Endoscopy", "एंडोस्कोपी"), svc("endoscopy", "/facilities-diagnostics/#endoscopy")],
    [L("Sialendoscopy", "सायलेंडोस्कोपी"), svc("sialendoscopy-in-lucknow", "/specialities/head-neck/")],
    [L("Audiometry", "ऑडियोमेट्री"), svc("audiometry-in-lucknow", "/facilities-diagnostics/#audiology")],
    [L("Impedance Audiometry", "इम्पीडेंस ऑडियोमेट्री"), svc("audiometry-in-lucknow", "/facilities-diagnostics/#audiology")],
    [L("OAE Testing", "OAE जाँच"), svc("audiometry-in-lucknow", "/facilities-diagnostics/#audiology")],
    [L("Hearing Aid Trial", "हियरिंग एड ट्रायल"), h("/facilities-diagnostics/#hearing-aid-trial")],
    [L("Hearing Aid Programming", "हियरिंग एड प्रोग्रामिंग"), h("/facilities-diagnostics/#hearing-aid-programming")],
    [L("Laser Surgery", "लेज़र सर्जरी"), svc("laser-surgery-in-lucknow", "/specialities/throat-voice-speech/")],
    [L("Sleep Lab for Snoring", "खर्राटों के लिए स्लीप लैब"), svc("snoring-sleep-apnea-treatment-in-lucknow", "/facilities-diagnostics/#sleep-lab")],
    [L("Ear CT & Diagnostic Testing", "कान का सीटी स्कैन और जाँच"), h("/facilities-diagnostics/#ear-ct-diagnostics")],
    [L("Ear & Nose Piercing", "कान और नाक छिदवाना"), h("/facilities-diagnostics/#ear-nose-piercing")],
    [L("Pediatric ENT Care", "बच्चों की ईएनटी देखभाल"), svc("paediatric-ent-in-lucknow", "/specialities/")],
    [L("ENT Diagnostic Tests & Treatments", "ईएनटी जाँच और इलाज"), h("/ent-diagnostic-services/")],
    [L("24×7 Emergency Care & Ambulance", "24×7 इमरजेंसी देखभाल और एम्बुलेंस"), h("/facilities-diagnostics/#ambulance")],
  ];

  // Figures for the "why choose" tiles: confirmed facts and counts of what the site publishes. No estimates.
  const rating = manualReviewSummary();
  const stats = [
    { icon: UserRound, value: HOSPITAL_FACTS.experienceYears, label: L("Years", "साल"), text: L("ENT experience of Director Dr. Pankaj Srivastava", "डायरेक्टर डॉ. पंकज श्रीवास्तव का ईएनटी अनुभव") },
    ...(s.emergency.show_24x7 ? [{ icon: Siren, value: "24×7", label: L("Emergency", "इमरजेंसी"), text: L("Emergency ENT care and ambulance, all days", "इमरजेंसी ईएनटी देखभाल और एम्बुलेंस, सभी दिन") }] : []),
    ...(rating ? [{ icon: BadgeCheck, value: rating.rating.toFixed(1), label: L("Google rating", "गूगल रेटिंग"), text: L(`From ${rating.count} patient reviews on Google`, `गूगल पर ${rating.count} मरीज़ों के रिव्यू से`) }] : []),
    { icon: Users, value: String(doctors.length), label: L("Doctors", "डॉक्टर"), text: L("ENT, anaesthesia and dental care", "ईएनटी, एनेस्थीसिया और दाँतों का इलाज") },
    { icon: Hospital, value: String(specialities.length), label: L("ENT departments", "ईएनटी विभाग"), text: L("Ear, nose, throat and head & neck care", "कान, नाक, गला और सिर-गर्दन की देखभाल") },
    { icon: ScanEye, value: String(facilityList.length), label: L("Medical facilities", "चिकित्सा सुविधाएँ"), text: L("From audiometry and endoscopy to the sleep lab", "ऑडियोमेट्री और एंडोस्कोपी से स्लीप लैब तक") },
  ];

  // 10 — Specialised clinics: the four the brief names lead (each a published page), the rest follow as links.
  const featuredClinics = ([
    ["cochlear-implant-surgery-in-lucknow", AudioLines], ["vertigo-clinic", Orbit], ["audiometry-in-lucknow", Ear], ["speech-therapy", MessagesSquare],
  ] as const).map(([slug, icon]) => ({ tr: trBySlug.get(slug), icon })).filter((x): x is { tr: NonNullable<typeof x.tr>; icon: typeof x.icon } => Boolean(x.tr));
  const moreClinics = ["hearing-aids", "voice-clinic", "allergy-clinic", "snoring-sleep-apnea-treatment-in-lucknow", "paediatric-ent-in-lucknow"].map((slug) => trBySlug.get(slug)).filter((x): x is NonNullable<typeof x> => Boolean(x));

  // 12 — Achievements: the Director's record and accreditation as published on the About and doctor profile pages.
  const achievements = [
    ...(showAccreditation ? [{ icon: ShieldCheck, title: accreditationLabel(s, todayIST(), hi ? "hi" : "en"), text: L("Hospital accreditation, shown while the certificate is current.", "अस्पताल की मान्यता, जो प्रमाणपत्र मान्य रहने तक दिखाई जाती है।") }] : []),
    { icon: GraduationCap, title: L("Best Postgraduate Student, 1997", "1997 के सबसे अच्छे पोस्टग्रेजुएट छात्र"), text: L("Dr. Pankaj Srivastava, M.S. (ENT), King George's Medical College, Lucknow; later Chief Resident, ENT Department.", "डॉ. पंकज श्रीवास्तव, एम.एस. (ईएनटी), किंग जॉर्ज मेडिकल कॉलेज, लखनऊ; बाद में ईएनटी डिपार्टमेंट में चीफ़ रेज़िडेंट।") },
    { icon: Globe2, title: L("International ENT training", "अंतरराष्ट्रीय ईएनटी प्रशिक्षण"), text: L("Cochlear implant (Würzburg), laser ENT surgery (Seoul), micro-ear surgery (Singapore, House Ear Institute USA, Zurich) and digital hearing aids (Copenhagen).", "कॉक्लियर इम्प्लांट (वुर्ज़बर्ग), लेज़र ईएनटी सर्जरी (सियोल), माइक्रो ईयर सर्जरी (सिंगापुर, हाउस ईयर इंस्टिट्यूट अमेरिका, ज़्यूरिख) और डिजिटल हियरिंग एड (कोपेनहेगन)।") },
    { icon: Award, title: L("Cochlear implant programme", "कॉक्लियर इम्प्लांट कार्यक्रम"), text: L("Started a private-sector cochlear implant programme in Uttar Pradesh; organised national workshops on cochlear implants and sialendoscopy.", "उत्तर प्रदेश में निजी क्षेत्र में कॉक्लियर इम्प्लांट कार्यक्रम शुरू किया; कॉक्लियर इम्प्लांट और सायलेंडोस्कोपी पर राष्ट्रीय वर्कशॉप आयोजित कीं।") },
    { icon: Users, title: L("AOI Lucknow", "एओआई लखनऊ"), text: L("Secretary of the Association of Otolaryngologists of India, Lucknow (2014), and later Vice President.", "एसोसिएशन ऑफ़ ओटोलैरिंगोलॉजिस्ट्स ऑफ़ इंडिया, लखनऊ के सेक्रेटरी (2014) और बाद में वाइस प्रेसिडेंट।") },
  ];
  // One large and four small frames fill the grid exactly (2 columns on phones, 4 on wider screens).
  const gallery = ["/media/photo-lobby.webp", "/media/photo-reception.webp", "/media/photo-waiting-hall.webp", "/media/photo-team.webp", "/media/photo-lounge.webp"];
  const homeFaqs = [...faqs].sort((a, b) => a.sort_order - b.sort_order).slice(0, 7);
  const update = announcements[0];

  return (
    <>
      <JsonLd data={hospitalJsonLd(hosp, base, s.emergency.show_24x7)} />

      {/* 2 — Hero: full-width building photograph, hospital details panel, call and booking, Google rating, 24x7 status and search. */}
      <HomeHero
        lang={lang}
        hospital={{ phone: hosp.phone, phoneDisplay: hosp.phoneDisplay, email: hosp.email, mapUrl: hosp.mapUrl }}
        address={address}
        open24x7={s.emergency.show_24x7 ? OPEN_24X7[lang] : null}
        nabh={showAccreditation}
        rating={manualReviewSummary()}
        reviews={reviewLinks}
        bookHref={book("hero")}
        searchHref={h("/search/")}
      />

      {/* Hospital update: shown only while the admin has published an announcement. */}
      {update && (
        <div className="border-b border-amber/40 bg-[#fff8e6]">
          <p className="container-x flex items-start gap-3 py-3.5 text-[15px] font-medium text-navy"><Megaphone className="mt-0.5 size-5 shrink-0 text-amber-deep" aria-hidden /><span><span className="sr-only">{L("Hospital update: ", "अस्पताल की सूचना: ")}</span>{hi && update.message_hi ? update.message_hi : update.message}{update.link && <Link href={update.link} className="ml-2 font-bold text-teal-strong underline">{L("Read more", "और पढ़ें")}</Link>}</span></p>
        </div>
      )}

      {/* 3 — About the hospital */}
      <Sec id="about-title">
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-panel)] bg-lavender lg:mt-2 lg:aspect-[5/4]">
            <Image src="/media/photo-exterior.webp" alt={photoAlt("/media/photo-exterior.webp", lang, L("Pankaj ENT Hospital building", "पंकज ईएनटी अस्पताल भवन"))} fill sizes="(min-width:1024px) 600px, 100vw" className="object-cover" />
          </div>
          <div>
            <Head id="about-title" title={L("About Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल के बारे में")} />
            <div className="-mt-4 space-y-3 text-[16px] leading-7">
              <p>{L("Pankaj ENT Hospital is a complete Ear, Nose and Throat hospital in Lucknow for the diagnosis and treatment of diseases of the ear, nose and throat. It has its own Audiology department, Speech Therapy, Medical Store, Endoscopy unit, Allergy clinic, Vertigo clinic and hearing-aid services.", "पंकज ईएनटी अस्पताल लखनऊ का कान, नाक और गले का पूरा अस्पताल है, जहाँ जाँच से लेकर इलाज तक होता है, जिसमें ऑडियोलॉजी डिपार्टमेंट, स्पीच थेरेपी, मेडिकल स्टोर, एंडोस्कोपी यूनिट, एलर्जी क्लिनिक, वर्टिगो क्लिनिक और हियरिंग-एड सेवाएँ हैं।")}</p>
            </div>
            <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {highlights.map((x) => <li key={x.text} className="flex items-start gap-3 text-[14.5px] font-medium leading-6 text-navy"><span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-lavender text-teal-strong"><x.icon className="size-4" aria-hidden /></span>{x.text}</li>)}
            </ul>
            <Link href={h("/about-us/")} className="btn-pill outline mt-7">{L("More about the hospital", "अस्पताल के बारे में और जानें")}<ArrowRight className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </Sec>

      {/* 4 — Location, address, directions and contact */}
      <Sec id="contact-title" tone="tint" anchor="location">
        <Head id="contact-title" title={L("Visit Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल आएँ")} body={L("Singar Nagar, Alambagh, near Puran Nagar Chauraha. Use Google Maps for directions to the entrance.", "सिंगार नगर, आलमबाग, पूरन नगर चौराहे के पास। प्रवेश द्वार तक पहुँचने के लिए गूगल मैप्स देखें।")} />
        <div className="grid overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white lg:grid-cols-[1fr_1.15fr]">
          <div className="p-5 md:p-8">
            <dl className="grid gap-5 text-[15px]">
              <div className="flex gap-3.5"><MapPin className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden /><div><dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{L("Address", "पता")}</dt><dd><address className="mt-0.5 font-medium not-italic text-navy">{address}</address></dd></div></div>
              <div className="flex gap-3.5"><Phone className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden /><div><dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{L("Phone", "फ़ोन")}</dt><dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1"><a href={`tel:${hosp.phone}`} className="font-semibold text-navy hover:text-teal-strong">{hosp.phoneDisplay}</a>{hosp.landlineDisplay && <a href={`tel:${hosp.landline}`} className="font-semibold text-navy hover:text-teal-strong">{hosp.landlineDisplay}</a>}{hosp.landline2Display && <a href={`tel:${hosp.landline2}`} className="font-semibold text-navy hover:text-teal-strong">{hosp.landline2Display}</a>}</dd></div></div>
              <div className="flex gap-3.5"><Mail className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden /><div><dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{L("Email", "ईमेल")}</dt><dd className="mt-0.5"><a href={`mailto:${hosp.email}`} className="font-semibold text-navy hover:text-teal-strong">{hosp.email}</a></dd></div></div>
              <div className="flex gap-3.5"><Siren className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden /><div><dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{L("Emergency", "इमरजेंसी")}</dt><dd className="mt-0.5 leading-6"><Highlight247 text={hi ? s.emergency.hi : s.emergency.en} /></dd></div></div>
              <div className="flex gap-3.5"><Clock className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden /><div><dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{L("OPD timings", "ओपीडी समय")}</dt><dd className="mt-0.5 leading-6">{hi ? s.opdHours.hi : s.opdHours.en}</dd></div></div>
            </dl>
            <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
              <a href={hosp.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary"><Navigation className="size-4" aria-hidden />{t.cta.directions}</a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-pill outline"><WhatsAppIcon className="size-4" />WhatsApp</a>
              <Link href={h("/contact-us/")} className="btn-pill outline">{t.cta.contact}</Link>
            </div>
          </div>
          <div className="flex min-h-[320px] flex-col border-t border-lavender-2 lg:border-l lg:border-t-0">
            <MapEmbed title={L("Map showing Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का नक्शा")} src={`https://www.google.com/maps?q=${encodeURIComponent(`${hosp.geo.lat},${hosp.geo.lng}`)}&z=16&output=embed`} mapUrl={hosp.mapUrl} address={address} labels={{ show: L("Show map", "नक्शा दिखाएँ"), open: L("Open in Google Maps", "गूगल मैप्स में खोलें") }} />
          </div>
        </div>
      </Sec>

      {/* 5 — Diseases and conditions by first letter, above the doctors */}
      <Sec id="cond-title">
        <Head id="cond-title" title={L("Diseases & Conditions", "बीमारियाँ और समस्याएँ")} body={L("Find a condition by its first letter or by name, and see which department looks after it.", "पहले अक्षर या नाम से कोई बीमारी खोजें और जानें कि कौन-सा विभाग उसे देखता है।")} />
        <ConditionsFinder items={CONDITIONS.map((c) => ({ name: hi ? c.nameHi : c.name, sort: c.name, href: h(`/conditions/${c.slug}/`) })).sort((x, y) => x.sort.localeCompare(y.sort))}
          labels={{ byLetter: L("Find diseases & conditions by first letter", "पहले अक्षर से बीमारी और समस्या खोजें"), search: L("Search diseases and conditions", "बीमारी और समस्या खोजें"), placeholder: L("Search", "खोजें"), help: L("Find clear information on common ear, nose and throat conditions: symptoms, causes, tests and treatment options.", "कान, नाक और गले की आम बीमारियों की साफ़ जानकारी पाएँ: लक्षण, कारण, जाँच और इलाज के विकल्प।"), empty: L("No condition matches. Try another word or call the hospital.", "कोई बीमारी नहीं मिली। दूसरा शब्द आज़माएँ या अस्पताल को कॉल करें।"), emptyLetter: L("No ENT condition in our library starts with {l}. Try another letter or the search box.", "हमारी सूची में {l} से शुरू होने वाली कोई ईएनटी बीमारी नहीं है। दूसरा अक्षर या खोज आज़माएँ।"), all: L("View all conditions", "सभी बीमारियाँ देखें"), allHref: h("/conditions/") }} />
      </Sec>

      {/* 5 — Doctors: cards with booking and call actions */}
      {director && (
        <Sec id="doc-title" tone="tint">
          <Head id="doc-title" title={doctors.length > 1 ? L("Meet Our Doctors", "हमारे डॉक्टरों से मिलें") : L("Meet Our ENT Specialist", "हमारे ईएनटी विशेषज्ञ से मिलें")} body={L("The doctors of Pankaj ENT Hospital, from ENT surgery and anaesthesia to dental care.", "पंकज ईएनटी अस्पताल के डॉक्टर: ईएनटी सर्जरी और एनेस्थीसिया से लेकर दाँतों के इलाज तक।")} action={<Link href={h("/doctors/")} className="btn-pill primary shrink-0">{L("View all doctors", "सभी डॉक्टर देखें")}<ArrowRight className="size-4" aria-hidden /></Link>} />
          <DoctorRail phone={hosp.phone} labels={{ call: L("Call Now", "कॉल करें"), location: L("Pankaj ENT Hospital, Alambagh", "पंकज ईएनटी अस्पताल, आलमबाग"), prev: L("Previous doctors", "पिछले डॉक्टर"), next: L("More doctors", "और डॉक्टर"), profile: t.cta.viewProfile }}
            doctors={doctors.map((d) => ({
              slug: d.slug, name: pick(d, "full_name", lang), role: pick(d, "designation", lang).split(" · ").pop() ?? "",
              meta: d.slug === "dr-pankaj-srivastava" ? `${d.qualifications} · ${L(`${HOSPITAL_FACTS.experienceYears} years`, `${HOSPITAL_FACTS.experienceYears} साल`)}` : d.qualifications || null,
              photo: d.photo, photoAlt: lang === "hi" ? pick(d, "full_name", lang) : (d.photo_alt ?? d.full_name), profileHref: h(`/doctors/${d.slug}/`),
              action: d.accepts_online_booking === 1 ? { label: L("Book Appointment", "अपॉइंटमेंट बुक करें"), href: book("home-doctor", `/doctors/${d.slug}/`) }
                : d.slug === "dr-sunny-kumar" ? { label: L("Book Dental Visit", "डेंटल अपॉइंटमेंट"), href: h("/dental-care/#dental-appointment") }
                : { label: L("Request Callback", "कॉल बैक"), href: "#callback" },
            }))} />
        </Sec>
      )}

      {/* 6 — Interactive ENT specialties */}
      {specialtyItems.length > 0 && (
        <Sec id="sp-title">
          <Head id="sp-title" title={L("Explore Our ENT Specialties", "हमारी ईएनटी विशेषताएँ देखें")} body={L("Choose a specialty to see what it covers: the conditions it evaluates, available procedures, clinics, tests and who to consult.", "कोई विशेषता चुनें और देखें कि उसमें क्या शामिल है: कौन-सी समस्याएँ देखी जाती हैं, उपलब्ध प्रक्रियाएँ, क्लिनिक, जाँच और किससे मिलें।")} action={<Link href={h("/specialities/")} className="btn-pill outline shrink-0">{t.nav.allSpecialities}<ArrowRight className="size-4" aria-hidden /></Link>} />
          <SpecialtyExplorer items={specialtyItems} labels={{ tabs: L("ENT specialties", "ईएनटी विशेषताएँ"), procedures: L("Procedures & treatments", "प्रक्रियाएँ और इलाज"), clinics: L("Clinics & therapy", "क्लिनिक और थेरेपी"), diagnostics: L("Diagnostic services", "जाँच सेवाएँ"), conditions: L("Conditions evaluated", "जिन समस्याओं की जाँच होती है"), specialists: L("Consult", "परामर्श"), explore: L("View department", "विभाग देखें"), book: t.cta.book, profile: L("Profile", "प्रोफ़ाइल"), count: L("{n} services", "{n} सेवाएँ") }} />
        </Sec>
      )}

      {/* 7 — Department-wise procedures, treatments and diagnostic services */}
      {departments.length > 0 && (
        <Sec id="dept-title" tone="tint">
          <Head id="dept-title" title={L("Procedures, Treatments & Diagnostic Services", "प्रक्रियाएँ, इलाज और जाँच सेवाएँ")} body={L("The hospital's services organised by department, so you can see where each procedure, clinic and test belongs.", "अस्पताल की सेवाएँ विभाग के अनुसार, ताकि आप देख सकें कि कौन-सी प्रक्रिया, क्लिनिक और जाँच किस विभाग में आती है।")} />
          <div className="overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2">
            <div className="hidden grid-cols-[1.2fr_1fr_1fr_1fr] bg-navy text-[13px] font-bold uppercase tracking-[0.08em] text-white lg:grid" aria-hidden>
              <span className="px-5 py-3.5">{L("Department", "विभाग")}</span>{["treatment", "clinic", "diagnostic"].map((k) => <span key={k} className="border-l border-white/15 px-5 py-3.5">{colTitle[k]}</span>)}
            </div>
            {departments.map((d, i) => (
              <section key={d.slug} aria-labelledby={`dept-${d.slug}`} className={cn("grid lg:grid-cols-[1.2fr_1fr_1fr_1fr]", i > 0 && "border-t border-lavender-2", i % 2 === 1 && "bg-lavender/50")}>
                <div className="p-5">
                  <h3 id={`dept-${d.slug}`} className="text-[18px] font-bold text-navy">{d.name}</h3>
                  <p className="mt-1.5 line-clamp-3 text-[14px] leading-6">{d.summary}</p>
                  <Link href={d.href} className="mt-2.5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong hover:underline">{L(`${d.name} department`, `${d.name} विभाग`)}<ArrowRight className="size-3.5" aria-hidden /></Link>
                </div>
                {d.cols.map((c) => (
                  <div key={c.key} className="border-t border-lavender-2 px-5 py-4 lg:border-l lg:border-t-0 lg:py-5">
                    <h4 className="mb-2 text-[12.5px] font-bold uppercase tracking-[0.08em] text-teal-strong lg:sr-only">{colTitle[c.key]}</h4>
                    {c.list.length ? (
                      <ul className="space-y-1.5">{c.list.map((x) => <li key={x.href + x.label}><Link href={x.href} className="flex items-start gap-2 text-[14.5px] font-medium leading-snug text-navy hover:text-teal-strong"><Check className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden />{x.label}</Link></li>)}</ul>
                    ) : <p className="text-[14px] text-muted"><span className="sr-only">{L("None listed", "कोई सूचीबद्ध नहीं")}</span></p>}
                  </div>
                ))}
              </section>
            ))}
          </div>
          {/* Common concerns: every item goes to the page that handles it (confirmed pages only). */}
          <div className="mt-10">
            <h3 className="text-[1.25rem] font-bold text-navy">{L("Common ENT Concerns We Care For", "आम ईएनटी समस्याएँ जिनकी हम देखभाल करते हैं")}</h3>
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {([
                [L("ENT Specialist & ENT Surgeon", "ईएनटी विशेषज्ञ और सर्जन"), h("/doctors/")],
                [L("Ear, Nose & Throat Doctors", "कान, नाक और गले के डॉक्टर"), h("/doctors/")],
                [L("Otolaryngologist", "ओटोलैरिंगोलॉजिस्ट"), h("/doctors/dr-pankaj-srivastava/")],
                [L("Ear Specialist (Otologist)", "कान के विशेषज्ञ (ओटोलॉजिस्ट)"), h("/specialities/ear-hearing-balance/")],
                [L("Hearing Test", "सुनने की जाँच"), h("/audiometry-in-lucknow/")],
                [L("Audiologist", "ऑडियोलॉजिस्ट"), h("/audiometry-in-lucknow/")],
                [L("Hearing Aids & Solutions", "हियरिंग एड और समाधान"), h("/hearing-aids/")],
                [L("Tinnitus", "टिनिटस (कान में आवाज़)"), h("/specialities/ear-hearing-balance/")],
                [L("Vertigo Treatment", "वर्टिगो का इलाज"), h("/vertigo-clinic/")],
                [L("Voice Clinic", "वॉइस क्लिनिक"), h("/voice-clinic/")],
                [L("Speech Therapy", "स्पीच थेरेपी"), h("/speech-therapy/")],
                [L("Sinusitis", "साइनसाइटिस"), h("/sinus-surgery-in-lucknow/")],
                [L("Nosebleed", "नकसीर"), h("/specialities/nose-sinus/")],
                [L("Allergy", "एलर्जी"), h("/allergy-clinic/")],
                [L("Sore Throat & Throat Pain", "गले में दर्द"), h("/specialities/throat-voice-speech/")],
                [L("Acid Reflux & Throat", "एसिड रिफ्लक्स और गला"), h("/specialities/throat-voice-speech/")],
                [L("Foreign Body in Ear, Nose or Throat", "कान, नाक या गले में कुछ फँसना"), h("/patient-information/#emergency")],
                [L("Ear Problems & Ear Care", "कान की समस्याएँ और देखभाल"), h("/specialities/ear-hearing-balance/")],
                [L("Tonsils & Adenoids", "टॉन्सिल और एडेनॉइड"), h("/throat-surgery-in-lucknow/")],
                [L("Deviated Septum & Septoplasty", "टेढ़ी नाक की हड्डी और सेप्टोप्लास्टी"), h("/nose-surgery-in-lucknow/")],
                [L("Rhinoplasty", "राइनोप्लास्टी"), h("/rhinoplasty-in-lucknow/")],
                [L("Ear Wax & Ear Cleaning", "कान का मैल और सफ़ाई"), h("/specialities/ear-hearing-balance/#more-procedures")],
                [L("Ear Surgery (Tympanoplasty, Mastoidectomy)", "कान की सर्जरी (टिम्पैनोप्लास्टी, मास्टॉयडेक्टॉमी)"), h("/ear-surgery-in-lucknow/")],
                [L("Thyroid & Neck Lump", "थायरॉयड और गर्दन की गाँठ"), h("/neck-cancer-surgery-in-lucknow/")],
                [L("Head & Neck Surgery", "सिर और गर्दन की सर्जरी"), h("/neck-cancer-surgery-in-lucknow/")],
                [L("Snoring & Sleep Apnea", "खर्राटे और स्लीप एपनिया"), h("/snoring-sleep-apnea-treatment-in-lucknow/")],
                [L("Children's ENT Care", "बच्चों की ईएनटी देखभाल"), h("/paediatric-ent-in-lucknow/")],
              ] as const).map(([label, link]) => <li key={label}><Link href={link} className="inline-flex items-center gap-1.5 rounded-full border border-lavender-2 bg-white px-4 py-2 text-[14px] font-semibold text-navy hover:border-teal hover:bg-lavender">{label}<ArrowRight className="size-3.5 text-teal-strong" aria-hidden /></Link></li>)}
            </ul>
          </div>
        </Sec>
      )}

      {/* 7b — Ayushman card and cashless insurance, highlighted just above the Insurance & TPA panel */}
      <AyushmanCashlessStrip lang={lang} ayushmanHref={h("/ayushman-bharat/")} insuranceHref={h("/insurance-tpa/")} />

      {/* 7b — Insurance & TPA panel: the empanelled insurers' logos, as on the hospital's earlier website */}
      {insurers.length > 0 && (
        <section aria-labelledby="tpa-title" className="scroll-mt-28 py-14 md:py-20">
          <div className="container-x">
            <InsurancePanel lang={lang} items={insurers} headingId="tpa-title" body={L("Cashless treatment and reimbursement help for patients covered by these insurers and TPAs. Our insurance desk helps with the paperwork.", "इन बीमा कंपनियों और टीपीए के मरीज़ों के लिए कैशलेस इलाज और रीइम्बर्समेंट में मदद। हमारा बीमा डेस्क कागज़ी काम में मदद करता है।")}>
              <p className="mt-8 text-center"><Link href={h("/insurance-tpa/")} className="btn-pill amber">{L("View all empanelments", "सभी पैनल देखें")}<ArrowRight className="size-4" aria-hidden /></Link></p>
            </InsurancePanel>
          </div>
        </section>
      )}

      {/* 8 — Why choose the hospital, with figures the hospital has confirmed */}
      <Sec id="why-title">

        <div>
          <Head id="why-title" title={L("Why Choose Pankaj ENT Hospital?", "पंकज ईएनटी अस्पताल क्यों?")} />
          <p className="-mt-4 max-w-4xl text-[15.5px] leading-7">{L(`Pankaj ENT Hospital in Alambagh, Lucknow is a dedicated ear, nose and throat hospital with its own audiology department, speech therapy, endoscopy unit, allergy and vertigo clinics and an ENT operation theatre. Led by Director Dr. Pankaj Srivastava with ${HOSPITAL_FACTS.experienceYears} years of ENT experience, the hospital explains each diagnosis and treatment plan in plain language.`, `आलमबाग, लखनऊ का पंकज ईएनटी अस्पताल कान, नाक और गले का समर्पित अस्पताल है, जहाँ ऑडियोलॉजी डिपार्टमेंट, स्पीच थेरेपी, एंडोस्कोपी यूनिट, एलर्जी और वर्टिगो क्लिनिक और ईएनटी ऑपरेशन थिएटर हैं। डायरेक्टर डॉ. पंकज श्रीवास्तव के ${HOSPITAL_FACTS.experienceYears} साल के ईएनटी अनुभव के साथ, हर जाँच और इलाज की योजना आसान भाषा में समझाई जाती है।`)}</p>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((x) => (
              <li key={x.label} className="flex items-center gap-4 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card)]">
                <span className="grid size-14 shrink-0 place-items-center rounded-[12px] bg-amber-soft text-amber-text"><x.icon className="size-7" aria-hidden /></span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2"><span className="text-[1.7rem] font-bold leading-none text-amber-text">{x.value}</span><span className="text-[14px] font-bold text-navy">{x.label}</span></span>
                  <span className="mt-1.5 block text-[13.5px] leading-5 text-muted">{x.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Sec>

      {/* 9 — Facilities, infrastructure and equipment */}
      <Sec id="tech-title" tone="tint">
        <Head id="tech-title" title={L("Hospital Facilities & Advanced Equipment", "अस्पताल की सुविधाएँ और आधुनिक उपकरण")} body={L("The equipment and facilities available at the hospital, from hearing tests to the operation theatre.", "सुनने की जाँच से ऑपरेशन थिएटर तक, अस्पताल में उपलब्ध उपकरण और सुविधाएँ।")} action={<Link href={h("/facilities-diagnostics/")} className="btn-pill outline shrink-0">{t.nav.facilities}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {tech.map((x) => (
            <li key={x.title}>
              <Link href={x.href} className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white transition-shadow hover:shadow-[var(--shadow-card)]">
                <span className="relative block aspect-[4/3] overflow-hidden bg-lavender"><Image src={x.img} alt={photoAlt(x.img, lang, x.title)} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /></span>
                <span className="flex flex-1 flex-col p-3 sm:p-4"><span className="text-[15px] font-bold leading-snug text-navy sm:text-[16.5px]">{x.title}</span><span className="mt-1.5 hidden flex-1 text-[14px] leading-6 sm:block">{x.text}</span><span className="flex-1 sm:hidden" /><span className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong"><span className="sr-only">{x.title}: </span>{L("Details", "विवरण")}<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></span></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 rounded-[var(--radius-panel)] border border-lavender-2 bg-lavender p-5 md:p-7">
          <h3 className="text-[17px] font-bold text-navy">{L("Medical facilities at the hospital", "अस्पताल की चिकित्सा सुविधाएँ")}</h3>
          <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            {facilityList.map(([label, link]) => <li key={label}><Link href={link} className="flex items-start gap-2 text-[14.5px] font-medium text-navy hover:text-teal-strong"><Check className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><span>{label}</span></Link></li>)}
          </ul>
        </div>
      </Sec>

      {/* 10 — Specialised clinics */}
      {featuredClinics.length > 0 && (
        <Sec id="clinics-title">
          <Head id="clinics-title" title={L("Specialised ENT Clinics", "विशेष ईएनटी क्लिनिक")} body={L("Focused clinics for hearing, balance and speech, with tests, rehabilitation and follow-up at the hospital.", "सुनने, बैलेंस और बोलने के लिए विशेष क्लिनिक, अस्पताल में ही जाँच, रिहैबिलिटेशन और फ़ॉलो-अप के साथ।")} />
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.4fr] lg:gap-10">
            <div className="flex flex-col gap-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-panel)] bg-white"><Image src="/media/photo-hearing-aid-counselling.webp" alt={photoAlt("/media/photo-hearing-aid-counselling.webp", lang, L("Hearing aid counselling", "हियरिंग एड काउंसलिंग"))} fill sizes="(min-width:1024px) 460px, 100vw" className="object-cover" /></div>
              <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap"><Link href={book("home-hearing", "/audiometry-in-lucknow/")} className="btn-pill amber">{L("Book a hearing assessment", "सुनने की जाँच बुक करें")}</Link><Link href={h("/hearing-check/")} className="btn-pill outline"><Ear className="size-4" aria-hidden />{t.nav.hearingCheck}</Link></div>
            </div>
            <div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {featuredClinics.map(({ tr, icon: Icon }) => (
                  <li key={tr.slug}>
                    <Link href={h(`/${tr.slug}/`)} className="group flex h-full flex-col rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card)]">
                      <span className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-md bg-teal-deep text-white"><Icon className="size-5" aria-hidden /></span><span className="text-[17px] font-bold leading-snug text-navy group-hover:text-teal-strong">{pick(tr, "short_title", lang)}</span></span>
                      <span className="mt-3 line-clamp-3 flex-1 text-[14.5px] leading-6">{pick(tr, "summary", lang)}</span>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong">{L("View details", "विवरण देखें")}<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                    </Link>
                  </li>
                ))}
              </ul>
              {moreClinics.length > 0 && (
                <div className="mt-5 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4">
                  <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-teal-strong">{L("Also at the hospital", "अस्पताल में यह भी")}</h3>
                  <ul className="mt-2.5 flex flex-wrap gap-2">{moreClinics.map((tr) => <li key={tr.slug}><Link href={h(`/${tr.slug}/`)} className="inline-flex items-center gap-1.5 rounded-full border border-lavender-2 px-3.5 py-1.5 text-[14px] font-semibold text-navy hover:border-teal hover:bg-lavender">{pick(tr, "short_title", lang)}<ArrowRight className="size-3.5 text-teal-strong" aria-hidden /></Link></li>)}</ul>
                </div>
              )}
            </div>
          </div>
        </Sec>
      )}

      {/* 11 — Patient services, insurance and Ayushman */}
      <Sec id="svc-title" tone="tint">
        <Head id="svc-title" title={L("Patient Services, Insurance & Ayushman", "मरीज़ सेवाएँ, बीमा और आयुष्मान")} body={L("What to expect when you visit: how to book, what to bring, insurance support and follow-up.", "आने पर क्या होगा: बुकिंग, क्या साथ लाएँ, बीमा सहायता और फ़ॉलो-अप।")} />
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <ol className="grid gap-3 sm:grid-cols-2">
            {[
              [CalendarCheck, L("Request an appointment", "अपॉइंटमेंट का अनुरोध"), L("Online, by phone or on WhatsApp. This is a request; reception confirms the time.", "ऑनलाइन, फ़ोन या व्हाट्सऐप से। यह रिक्वेस्ट है; समय रिसेप्शन पक्का करता है।")],
              [FileText, L("Prepare for your visit", "आने की तैयारी"), L("Bring earlier reports, prescriptions and an ID. Please call if unsure.", "पुरानी रिपोर्ट, पर्चे और पहचान पत्र लाएँ। असमंजस हो तो कॉल करें।")],
              [Stethoscope, L("Consult and test", "परामर्श और जाँच"), L("Examination and, where advised, in-house tests such as audiometry or endoscopy.", "जाँच और ज़रूरत पड़ने पर अस्पताल में ही ऑडियोमेट्री या एंडोस्कोपी जैसी जाँचें।")],
              [ClipboardList, L("Plan and follow up", "योजना और फ़ॉलो-अप"), L("Your options and next steps are explained, with follow-up as your doctor advises.", "आपके विकल्प और अगले कदम समझाए जाते हैं, फ़ॉलो-अप डॉक्टर की सलाह से।")],
            ].map(([Icon, title, text], i) => { const I = Icon as typeof Hospital; return (
              <li key={String(title)} className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-navy text-[15px] font-bold text-white">{i + 1}</span><I className="size-5 text-teal-strong" aria-hidden /></span><h3 className="mt-3 text-[16.5px] font-bold text-navy">{String(title)}</h3><p className="mt-1.5 text-[14.5px] leading-6">{String(text)}</p></li>
            ); })}
          </ol>
          <div className="grid content-start gap-3">
            <Link href={h("/ayushman-bharat/")} className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 hover:border-teal">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-amber text-navy"><BadgeCheck className="size-7" aria-hidden /></span>
              <span><span className="block text-[16.5px] font-bold text-navy">{L("Ayushman Bharat (PM-JAY)", "आयुष्मान भारत (PM-JAY)")}</span><span className="block text-[14px]">{L("Ayushman card accepted. Check your eligibility with the help desk.", "आयुष्मान कार्ड स्वीकार। पात्रता के लिए हेल्प डेस्क से पूछें।")}</span></span>
              <ArrowRight className="ml-auto size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            {[
              [CreditCard, L("Insurance & TPA", "बीमा और टीपीए"), L("Cashless and reimbursement help desk", "कैशलेस और रीइम्बर्समेंट हेल्प डेस्क"), h("/insurance-tpa/")],
              [Siren, L("Patient information", "मरीज़ों के लिए जानकारी"), L("Visiting, emergency and ambulance details", "आने, इमरजेंसी और एम्बुलेंस की जानकारी"), h("/patient-information/")],
              [FileText, L("Appointment status", "अपॉइंटमेंट की स्थिति"), L("Check a request with your reference number", "रेफ़रेंस नंबर से अपनी रिक्वेस्ट देखें"), h("/appointment-status/")],
            ].map(([Icon, a, b, link]) => { const I = Icon as typeof Hospital; return (
              <Link key={String(a)} href={String(link)} className="group flex items-center gap-4 rounded-[var(--radius-card)] bg-lavender p-4 hover:bg-lavender-2/60"><span className="grid size-11 shrink-0 place-items-center rounded-md bg-white text-teal-strong"><I className="size-5" aria-hidden /></span><span><span className="block font-bold text-navy">{String(a)}</span><span className="block text-[14px]">{String(b)}</span></span><ArrowRight className="ml-auto size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden /></Link>
            ); })}
          </div>
        </div>
      </Sec>

      {/* 12 — Gallery, achievements and patient reviews */}
      <Sec id="gal-title">
        <Head id="gal-title" title={L("Inside Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल के अंदर")} body={L("Photographs taken at the hospital, and recognitions recorded on the hospital's About and doctor profile pages.", "अस्पताल में ली गई तस्वीरें, और अस्पताल के 'हमारे बारे में' और डॉक्टर प्रोफ़ाइल पेज पर दर्ज उपलब्धियाँ।")} action={<Link href={h("/gallery/")} className="btn-pill outline shrink-0">{t.nav.gallery}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {gallery.map((src, i) => (
            <li key={src} className={cn("relative overflow-hidden rounded-[var(--radius-card)] bg-white", i === 0 ? "col-span-2 row-span-2 aspect-[4/3] md:aspect-auto" : "aspect-[4/3]")}>
              <Image src={src} alt={photoAlt(src, lang, L("Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल"))} fill sizes={i === 0 ? "(min-width:768px) 50vw, 100vw" : "(min-width:768px) 25vw, 50vw"} className="object-cover" />
            </li>
          ))}
        </ul>
        <h3 className="mt-12 text-[1.25rem] font-bold text-navy">{L("Achievements & recognition", "उपलब्धियाँ और सम्मान")}</h3>
        <ul className={cn("mt-4 grid gap-4 sm:grid-cols-2", achievements.length === 5 ? "xl:grid-cols-5" : "lg:grid-cols-4")}>
          {achievements.map((a) => (
            <li key={a.title} className="rounded-[var(--radius-card)] border-t-4 border-amber bg-white p-5">
              <a.icon className="size-6 text-teal-strong" aria-hidden />
              <p className="mt-3 text-[16px] font-bold leading-snug text-navy">{a.title}</p>
              <p className="mt-1.5 text-[14px] leading-6">{a.text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h3 id="reviews-title" className="text-[1.25rem] font-bold text-navy">{L("What Our Patients Say", "हमारे मरीज़ क्या कहते हैं")}</h3>
          <Link href={h("/patient-testimonials/")} className="btn-pill outline shrink-0">{L("Reviews & testimonials", "रिव्यू और अनुभव")}<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="mt-5">
          <LazyReviews placeholder={
            // Shown until the carousel loads near the screen: the Google buttons always work, even without JavaScript.
            <div className="flex flex-col items-start gap-4 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 md:flex-row md:items-center md:justify-between">
              <p className="text-[15px]">{L("Read what patients say about Pankaj ENT Hospital on Google.", "Google पर पढ़ें कि मरीज़ पंकज ईएनटी अस्पताल के बारे में क्या कहते हैं।")}</p>
              <div className="flex flex-wrap gap-3">
                <a href={reviewLinks.reviewsUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary">{L("View All Google Reviews", "सभी गूगल रिव्यू देखें")}</a>
                <a href={reviewLinks.writeReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-pill outline">{L("Write a Review", "रिव्यू लिखें")}</a>
              </div>
            </div>} lang={lang} fallbackLinks={reviewLinks} active={googleReviewsActive(env, Boolean(s.flags.google_reviews))} manual={manualGoogleReviews()} manualSummary={manualReviewSummary()} testimonials={publishedWebsiteTestimonials().map(({ name, photo, title, text }) => ({ name, photo, title, text }))} />
        </div>
      </Sec>

      {/* 13 — FAQs: plus-circle accordion */}
      <Sec id="faq-title" tone="tint">
        <Head id="faq-title" title={L("Frequently Asked Questions", "अक्सर पूछे जाने वाले सवाल")} body={L("Answers to common questions about our services, treatments, appointments and patient care.", "हमारी सेवाओं, इलाज, अपॉइंटमेंट और मरीज़ों की देखभाल से जुड़े आम सवालों के जवाब।")} action={<Link href={h("/faqs/")} className="btn-pill amber shrink-0">{L("Explore more", "और सवाल देखें")}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <div className="space-y-3">
          {homeFaqs.map((f) => (
            <details key={f.id} className="group rounded-[var(--radius-card)] border border-lavender-2 bg-white transition-shadow open:border-teal/50 open:shadow-[var(--shadow-card)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15.5px] font-semibold text-navy marker:hidden md:px-6">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-teal-deep text-[20px] font-medium leading-none text-teal-deep transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
              <p className="px-5 pb-5 text-[15px] leading-7 md:px-6">{pick(f, "answer", lang)}</p>
            </details>
          ))}
        </div>
      </Sec>

      {/* 14 — Request a callback: teal banner with a short form and the doctors team photograph */}
      <section id="callback" aria-labelledby="callback-title" className="scroll-mt-28 py-10 md:py-12">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[var(--radius-panel)] bg-gradient-to-br from-teal-deep via-[#0b4f63] to-navy text-white">
            <span className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full border-[40px] border-white/5" aria-hidden />
            <div className="relative grid lg:grid-cols-[1.35fr_1fr]">
              <div className="p-5 md:p-8">
                <h2 id="callback-title" className="text-[clamp(1.6rem,1.2rem+1.4vw,2.3rem)] font-bold italic leading-tight !text-white">{L("Request a Callback", "कॉल बैक का अनुरोध करें")}</h2>
                <p className="mt-1.5 max-w-xl text-[14.5px] leading-6 text-white/85">{L("Leave your name and mobile number. The hospital will call you back to help with your appointment.", "अपना नाम और मोबाइल नंबर दें। अस्पताल आपको अपॉइंटमेंट में मदद के लिए वापस कॉल करेगा।")}</p>
                <div className="mt-4 max-w-xl text-ink">
                  <LazyEnquiry compact lang={lang} type="callback" submitLabel={L("Submit", "भेजें")} placeholder={
                    <div className="card flex min-h-[230px] flex-col items-start justify-center gap-4 p-6">
                      <p className="text-[15px]">{L("The callback form opens here. You can also use the contact page.", "कॉल बैक फ़ॉर्म यहाँ खुलता है। आप संपर्क पेज का भी उपयोग कर सकते हैं।")}</p>
                      <Link href={h("/contact-us/?topic=callback#enquiry")} className="btn-pill primary">{L("Open the callback form", "कॉल बैक फ़ॉर्म खोलें")}</Link>
                    </div>} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Link href={book("home-callback")} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-amber px-4 text-[14px] font-bold text-navy hover:bg-amber-light"><CalendarCheck className="size-4" aria-hidden />{t.cta.book}</Link>
                  <a href={`tel:${hosp.phone}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-full border-2 border-white/60 px-4 text-[14px] font-bold text-white hover:bg-white hover:text-navy"><Phone className="size-4" aria-hidden />{hosp.phoneDisplay}</a>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-full border-2 border-white/60 px-4 text-[14px] font-bold text-white hover:bg-white hover:text-navy"><WhatsAppIcon className="size-4" />WhatsApp</a>
                </div>
              </div>
              <div className="relative h-[220px] sm:h-[260px] lg:h-auto">
                <Image src="/media/photo-head-light-exam.webp" alt={photoAlt("/media/photo-head-light-exam.webp", lang, L("ENT examination with an LED headlight", "एलईडी हेडलाइट से ईएनटी जाँच"))} fill sizes="(min-width:1024px) 520px, 100vw" className="object-cover object-[50%_30%]" />
                <span className="absolute inset-0 bg-gradient-to-r from-[#0b4f63] via-transparent to-transparent max-lg:bg-gradient-to-b" aria-hidden />
                {s.emergency.show_24x7 && (
                  <div className="absolute bottom-4 left-4 right-4 rounded-[var(--radius-card)] bg-navy/75 p-3.5 backdrop-blur-md lg:left-6 lg:right-auto">
                    <p className="text-[clamp(1.05rem,0.95rem+0.5vw,1.3rem)] font-bold uppercase leading-tight">{L("Unwell at night?", "रात में तबीयत बिगड़ी?")}</p>
                    <p className="mt-1 text-[15px] font-bold uppercase text-amber-light">{L("We are open 24×7, all days", "हम 24×7, सभी दिन खुले हैं")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
