import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Phone, MapPin, CalendarCheck, Stethoscope, Search, PhoneCall, Sparkles, Siren, ShieldCheck, BadgeCheck, Hospital, ScanEye, Microscope, ClipboardList, Clock, Mail, CreditCard, FileText, UserRound, Ear } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { LazyReviews } from "@/components/features/lazy-reviews";
import { googleReviewLinks, manualGoogleReviews, manualReviewSummary } from "@/content/google-reviews";
import { publishedWebsiteTestimonials } from "@/content/testimonials-website";
import { googleReviewsActive } from "@/lib/server/google-reviews";
import { getEnv, getDb } from "@/lib/server/db";
import { getDict, href, pick, type Lang } from "@/i18n/dictionaries";
import { whatsappUrl } from "@/lib/appointments";
import { getSettings } from "@/lib/server/context";
import * as C from "@/lib/server/content";
import { HeroVideo } from "@/components/site/hero-video";
import { AssistantTrigger } from "@/components/site/assistant-trigger";
import { CentresExplorer, type CentreView } from "@/components/features/centres-explorer";
import { ConditionsDirectory, type ConditionItem } from "@/components/features/conditions-directory";
import { Highlight247, JsonLd } from "@/components/site/blocks";
import { hospitalJsonLd, pageMetadata, siteUrl } from "@/lib/seo";
import { accreditationIsShown, accreditationLabel } from "@/lib/server/settings";
import { todayIST } from "@/lib/time";
import { OpdSchedule } from "@/components/site/opd-schedule";
import { CONCERNS } from "@/content/symptoms";
import { CENTRES } from "@/content/centres";
import { conditionForConcern } from "@/content/conditions";
import { HOSPITAL_FACTS, UNCONFIRMED_PAGE_SLUGS as UNCONFIRMED_SLUGS } from "@/content/site";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/", absolute: true,
    title: lang === "hi" ? "पंकज ईएनटी अस्पताल लखनऊ | ईएनटी विशेषज्ञ और अस्पताल" : "Pankaj ENT Hospital Lucknow | ENT Specialist & Hospital",
    description: lang === "hi" ? "लखनऊ में ईएनटी देखभाल चाहिए? पंकज ईएनटी अस्पताल कान, नाक और गले की समस्याओं के लिए स्पेशलिस्ट डॉक्टर की सलाह, जाँच और इलाज देता है।" : "Looking for ENT care in Lucknow? Pankaj ENT Hospital provides specialized consultation, diagnosis and treatment for ear, nose and throat conditions.",
    image: "/media/photo-exterior.webp",
  });
}

/** Section wrapper: consistent vertical rhythm; `tint` alternates the soft blue-grey background. */
function Sec({ id, tint, flush, children, className }: { id: string; tint?: boolean; flush?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn(flush ? "py-8 md:py-10" : "py-12 md:py-20", tint && "bg-lavender")}>
      <div className={cn("container-x", className)}>{children}</div>
    </section>
  );
}
function Head({ id, title, body, action }: { id: string; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 md:mb-10 md:flex-row md:items-end">
      <div className="max-w-2xl"><h2 id={id} className="h-section text-balance">{title}</h2>{body && <p className="lead mt-3">{body}</p>}</div>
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
  const [specialities, treatments, doctors, schedules, faqs, articles, testimonials, announcements] = await Promise.all([
    C.getSpecialities(db), C.getPublishedTreatments(db), C.getDoctors(db), C.getDoctorSchedules(db),
    C.getFaqs(db), C.getArticles(db),
    s.flags.testimonials_public ? C.getTestimonials(db) : Promise.resolve([]),
    C.getAnnouncements(db),
  ]);
  const hosp = s.hospital;
  const director = doctors[0];
  const base = await siteUrl();
  const showAccreditation = accreditationIsShown(s);
  const trBySlug = new Map(treatments.map((tr) => [tr.slug, tr]));
  const spBySlug = new Map(specialities.map((sp) => [sp.slug, sp]));
  const wa = whatsappUrl(hosp.whatsapp, L("Hello Pankaj ENT Hospital, I would like to book an appointment.", "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट बुक करना है।"));
  const reviewLinks = googleReviewLinks(env.GOOGLE_PLACE_ID);
  const book = (from: string, page?: string) => h(`/book-appointment/?from=${from}${page ? `&page=${page}` : ""}`);

  // Centres of ENT expertise: only centres whose pages exist in the published content are shown.
  const centres: CentreView[] = CENTRES.flatMap((c) => {
    const sp = spBySlug.get(c.specialitySlug);
    const services = [
      ...c.services.map((slug) => trBySlug.get(slug)).filter((x): x is NonNullable<typeof x> => Boolean(x)).map((tr) => ({ label: pick(tr, "short_title", lang), href: h(`/${tr.slug}/`) })),
      ...(c.extra ?? []).map((e) => ({ label: hi ? e.labelHi : e.label, href: h(e.path) })),
    ];
    // The first listed service page supplies the verified introduction; the department summary is the fallback.
    const lead = c.services.map((slug) => trBySlug.get(slug)).find(Boolean);
    const intro = c.intro === "service" ? (lead ? pick(lead, "summary", lang) : "") : sp ? pick(sp, "summary", lang) : "";
    if (!sp || !services.length || !intro) return [];
    const conditions = c.concerns.map((id) => CONCERNS.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => Boolean(x)).map((x) => (hi ? x.labelHi : x.label));
    const label = hi ? c.labelHi : c.label;
    return [{
      id: c.id, label, intro, image: c.image, imageAlt: photoAlt(c.image, lang, label), conditions, services,
      specialist: director ? { name: pick(director, "full_name", lang), role: pick(director, "designation", lang), href: h(`/doctors/${director.slug}/`) } : null,
      exploreHref: h(`/specialities/${sp.slug}/`),
      bookHref: book("home-centre", `/specialities/${sp.slug}/`),
    }];
  });

  const conditionItems: ConditionItem[] = CONCERNS.map((c) => {
    const sp = spBySlug.get(c.speciality);
    const cond = conditionForConcern(c.id);
    return {
      page: cond ? { href: h(`/conditions/${cond.slug}/`), label: hi ? `${cond.nameHi} के बारे में पढ़ें` : `Read about ${cond.name}` } : undefined,
      id: c.id, label: hi ? c.labelHi : c.label, guidance: hi ? c.guidanceHi : c.guidance,
      speciality: { label: sp ? pick(sp, "name", lang) : L("All departments", "सभी विभाग"), href: h(sp ? `/specialities/${sp.slug}/` : "/specialities/") },
      services: c.services.filter((slug) => !UNCONFIRMED_SLUGS.has(slug)).map((slug) => trBySlug.get(slug)).filter((x): x is NonNullable<typeof x> => Boolean(x)).slice(0, 3).map((tr) => ({ label: pick(tr, "short_title", lang), href: h(`/${tr.slug}/`) })),
    };
  });

  const quick: { icon: typeof Hospital; title: string; text: string; href?: string }[] = [
    { icon: CalendarCheck, title: L("Book an Appointment", "अपॉइंटमेंट बुक करें"), text: L("Request a consultation online", "ऑनलाइन परामर्श का अनुरोध"), href: book("quick") },
    { icon: UserRound, title: L("Find a Doctor", "डॉक्टर खोजें"), text: L("Profiles, qualifications, OPD", "प्रोफ़ाइल, योग्यता, ओपीडी"), href: h("/doctors/") },
    { icon: Stethoscope, title: L("Explore ENT Treatments", "ईएनटी इलाज देखें"), text: L("Departments and procedures", "विभाग और प्रक्रियाएँ"), href: h("/specialities/") },
    { icon: PhoneCall, title: L("Request a Callback", "कॉल बैक का अनुरोध"), text: L("We will call you back", "हम आपको वापस कॉल करेंगे"), href: h("/contact-us/?topic=callback#enquiry") },
    { icon: Sparkles, title: L("Ask ENT Assistant", "ENT असिस्टेंट से पूछें"), text: L("Timings, services, appointments", "समय, सेवाएँ, अपॉइंटमेंट") },
    { icon: Search, title: L("Search", "खोजें"), text: L("Doctors, treatments, conditions", "डॉक्टर, इलाज, समस्याएँ"), href: h("/search/") },
    { icon: Phone, title: L("Contact Hospital", "अस्पताल से संपर्क"), text: hosp.phoneDisplay, href: `tel:${hosp.phone}` },
  ];

  const why = [
    { icon: Hospital, title: L("Dedicated ENT speciality care", "समर्पित ईएनटी विशेषज्ञ देखभाल"), text: L("A hospital focused on ear, nose, throat and head & neck conditions.", "कान, नाक, गला और सिर-गर्दन की समस्याओं पर केंद्रित अस्पताल।") },
    { icon: Stethoscope, title: L("Patient-focused consultations", "मरीज़-केंद्रित कंसल्टेशन"), text: L("Time to listen to your concerns and examine you carefully.", "आपकी पूरी बात सुनना और ध्यान से जाँच करना।") },
    { icon: ScanEye, title: L("Appropriate diagnostic facilities", "सही जाँच सुविधाएँ"), text: L("In-house audiometry, OAE, impedance testing and HD endoscopy.", "अस्पताल में ही ऑडियोमेट्री, OAE, इम्पीडेंस जाँच और HD एंडोस्कोपी।") },
    { icon: Microscope, title: L("Comprehensive treatment options", "व्यापक इलाज विकल्प"), text: L("Medical and surgical care, with operating microscopes, endoscopic systems and laser.", "दवा और सर्जरी द्वारा इलाज — ऑपरेटिंग माइक्रोस्कोप, एंडोस्कोपिक सिस्टम और लेज़र के साथ।") },
    { icon: ClipboardList, title: L("Clear explanation of treatment plans", "इलाज योजना की साफ़ जानकारी"), text: L("Your diagnosis, options and next steps explained in plain language.", "डायग्नोसिस, विकल्प और अगले कदम आसान भाषा में।") },
    { icon: CalendarCheck, title: L("Convenient appointment assistance", "आसान अपॉइंटमेंट मदद"), text: L("Request online, call us or message us on WhatsApp.", "ऑनलाइन रिक्वेस्ट, फ़ोन या व्हाट्सऐप से।") },
  ];

  // Technology: approved hospital photographs only, one per card.
  const tech = [
    { img: "/media/photo-audiometry.webp", title: L("Audiology & hearing assessment", "ऑडियोलॉजी और सुनने की जाँच"), text: L("Sound-treated testing for pure tone audiometry, impedance, free-field audiometry, OAE and BERA.", "साउंड-प्रूफ़ बूथ में प्योर टोन ऑडियोमेट्री, इम्पीडेंस, फ्री-फ़ील्ड, OAE और BERA।"), href: h("/facilities-diagnostics/#audiology") },
    { img: "/media/photo-endoscopy-tower.webp", title: L("HD ENT endoscopy", "HD ईएनटी एंडोस्कोपी"), text: L("Diagnostic endoscopy with an HD camera system for the nose, sinuses, ear, throat and voice box.", "HD कैमरा सिस्टम से नाक, साइनस, कान, गले और वॉइस बॉक्स की एंडोस्कोपी।"), href: h("/endoscopy/") },
    { img: "/media/photo-operation-theatre.webp", title: L("Operation theatre", "ऑपरेशन थिएटर"), text: L("ENT operation theatre with operating microscopes, endoscopic systems, anaesthesia workstation and patient monitoring.", "ऑपरेटिंग माइक्रोस्कोप, एंडोस्कोपिक सिस्टम, बेहोशी की मशीन और मरीज़ की निगरानी वाला ईएनटी ऑपरेशन थिएटर।"), href: h("/facilities-diagnostics/#operation-theatre") },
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

  const gallery = ["/media/photo-lobby.webp", "/media/photo-waiting-hall.webp", "/media/photo-ward.webp", "/media/photo-team.webp", "/media/photo-lounge.webp", "/media/photo-exterior.webp"];
  const homeFaqs = [...faqs].sort((a, b) => a.sort_order - b.sort_order).slice(0, 7);
  const update = announcements[0];
  const trust = [
    ...(showAccreditation ? [{ icon: ShieldCheck, label: accreditationLabel(s, todayIST(), hi ? "hi" : "en") }] : []),
    ...(s.emergency.show_24x7 ? [{ icon: Siren, label: L("Open 24×7 – All Days", "24×7 खुला – सभी दिन") }] : []),
    { icon: BadgeCheck, label: L("Ayushman card accepted", "आयुष्मान कार्ड स्वीकार") },
    { icon: CreditCard, label: L("Cashless & insurance help desk", "कैशलेस और बीमा मदद") },
  ];

  return (
    <>
      <JsonLd data={hospitalJsonLd(hosp, base, s.emergency.show_24x7)} />

      {/* 1 — Hero: full-width video. No text on the video; headline and actions sit directly below it. */}
      <section aria-labelledby="hero-title">
        <HeroVideo
          poster={{ base: "/media/hero-loop-poster", widths: [640, 828, 1280, 1920] }}
          src={{ small: "/media/video/hero-loop-720.mp4", large: "/media/video/hero-loop-1280.mp4" }}
          alt={L("The entrance of Pankaj ENT Hospital on Seth Ghannumal Road, Alambagh, Lucknow", "पंकज ईएनटी अस्पताल का प्रवेश द्वार, सेठ घन्नूमल रोड, आलमबाग, लखनऊ")}
          labels={{ pause: L("Pause video", "वीडियो रोकें"), play: L("Play video", "वीडियो चलाएँ") }}
        />
        <div className="border-b border-lavender-2 bg-white">
          <div className="container-x grid gap-6 py-8 md:py-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-12">
            <div>
              <h1 id="hero-title" className="text-balance text-[clamp(1.9rem,1.2rem+2.6vw,3.2rem)] font-bold leading-[1.1] tracking-[-0.015em] text-navy">{L("Welcome to Pankaj ENT Hospital, Lucknow", "पंकज ईएनटी अस्पताल, लखनऊ में आपका स्वागत है")}</h1>
              <p className="mt-4 max-w-xl text-[16.5px] leading-7">{L("Committed to compassionate ENT care with expertise, trust and personalised treatment.", "अनुभव, भरोसे और हर मरीज़ पर ध्यान के साथ कान, नाक और गले की देखभाल।")}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={book("hero")} className="btn-pill amber !h-12 !px-6"><CalendarCheck className="size-4" aria-hidden />{t.cta.book}</Link>
                <Link href={h("/specialities/")} className="btn-pill outline !h-12 !px-6">{L("Explore ENT Specialties", "ईएनटी विशेषताएँ देखें")}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
            </div>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {trust.map((x) => <li key={x.label} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-lavender-2 bg-lavender px-4 py-3 text-[14.5px] font-semibold text-navy"><x.icon className="size-5 shrink-0 text-teal-strong" aria-hidden />{x.label}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 2 — Quick patient services */}
      <Sec id="quick-title" tint flush>
        <div>
          <h2 id="quick-title" className="sr-only">{L("Quick patient services", "मरीज़ों के लिए त्वरित सेवाएँ")}</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
            {quick.map((q) => {
              const inner = (
                <>
                  <span className="grid size-12 place-items-center rounded-md bg-lavender text-teal-strong transition-colors group-hover:bg-teal-deep group-hover:text-white"><q.icon className="size-6" aria-hidden /></span>
                  <span className="mt-3 block text-[14.5px] font-bold leading-snug text-navy">{q.title}</span>
                  <span className="mt-1 block text-[12.5px] leading-5 text-muted">{q.text}</span>
                </>
              );
              const cls = "group flex h-full flex-col items-start rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 text-left transition-shadow hover:shadow-[var(--shadow-card)]";
              return <li key={q.title}>{q.href ? (q.href.startsWith("tel:") ? <a href={q.href} className={cls}>{inner}</a> : <Link href={q.href} className={cls}>{inner}</Link>) : <AssistantTrigger className={cn(cls, "w-full")}>{inner}</AssistantTrigger>}</li>;
            })}
          </ul>
        </div>
      </Sec>

      {/* 3 — Centres of ENT expertise */}
      {centres.length > 0 && (
        <Sec id="centres-title">
          <Head id="centres-title" title={L("Centres of ENT Expertise", "ईएनटी विशेषज्ञता के केंद्र")} body={L("Choose an area of care to see what we evaluate, the services available and who to consult.", "देखभाल का क्षेत्र चुनें और जानें कि हम क्या देखते हैं, कौन-सी सेवाएँ हैं और किससे मिलें।")} action={<Link href={h("/specialities/")} className="btn-pill outline shrink-0">{t.nav.allSpecialities}<ArrowRight className="size-4" aria-hidden /></Link>} />
          <CentresExplorer centres={centres} labels={{ conditions: L("Conditions we evaluate", "जिन समस्याओं की जाँच होती है"), services: L("Available services", "उपलब्ध सेवाएँ"), specialist: L("Consult", "परामर्श"), explore: L("Explore more", "और जानें"), book: t.cta.book, tabs: L("Centres of ENT expertise", "ईएनटी विशेषज्ञता के केंद्र") }} />
        </Sec>
      )}

      {/* 4 — Conditions directory */}
      <Sec id="cond-title" tint>
        <Head id="cond-title" title={L("Diseases & Conditions", "बीमारियाँ और समस्याएँ")} body={L("Find a condition, see which department evaluates it and which services may be involved. This is general guidance, not a diagnosis.", "कोई समस्या खोजें और जानें कि कौन-सा विभाग उसे देखता है। यह सामान्य जानकारी है, निदान नहीं।")} action={<div className="flex shrink-0 flex-wrap gap-2.5"><Link href={h("/conditions/")} className="btn-pill primary">{L("All conditions", "सभी बीमारियाँ")}<ArrowRight className="size-4" aria-hidden /></Link><Link href={h("/symptom-guide/")} className="btn-pill outline">{t.nav.symptomGuide}</Link></div>} />
        <ConditionsDirectory items={conditionItems} lang={lang} labels={{ search: L("Search conditions", "समस्या खोजें"), all: L("All", "सभी"), empty: L("No condition matches your search. Try a shorter word or call the hospital.", "कोई समस्या नहीं मिली। छोटा शब्द आज़माएँ या अस्पताल को कॉल करें।"), department: L("Department", "विभाग"), services: L("Related services", "संबंधित सेवाएँ"), count: L("{n} conditions", "{n} समस्याएँ"), showAll: L("Show all {n} conditions", "सभी {n} समस्याएँ दिखाएँ") }} />
      </Sec>

      {/* 5 — Why choose */}
      <Sec id="why-title">
        <Head id="why-title" title={L("Why Choose Pankaj ENT Hospital?", "पंकज ईएनटी अस्पताल क्यों?")} body={L("Services and equipment documented by the hospital, explained plainly and without exaggerated claims.", "अस्पताल द्वारा दर्ज सेवाएँ और उपकरण, सीधी भाषा में और बिना बढ़ा-चढ़ाकर बताए।")} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {why.map((w) => (
            <li key={w.title} className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5">
              <span className="grid size-11 place-items-center rounded-md bg-teal-deep text-white"><w.icon className="size-5" aria-hidden /></span>
              <h3 className="mt-4 text-[17px] font-bold text-navy">{w.title}</h3>
              <p className="mt-1.5 text-[14.5px] leading-6">{w.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[14.5px]">{HOSPITAL_FACTS.experienceYears}{L(" years of ENT experience under Director Dr. Pankaj Srivastava.", " साल का ईएनटी अनुभव, डायरेक्टर डॉ. पंकज श्रीवास्तव के साथ।")}</p>
      </Sec>

      {/* 6 — Doctors */}
      {director && (
        <Sec id="doc-title" tint>
          <Head id="doc-title" title={doctors.length > 1 ? L("Meet Our Doctors", "हमारे डॉक्टरों से मिलें") : L("Meet Our ENT Specialist", "हमारे ईएनटी विशेषज्ञ से मिलें")} action={<Link href={h("/doctors/")} className="btn-pill outline shrink-0">{L("All doctors", "सभी डॉक्टर")}<ArrowRight className="size-4" aria-hidden /></Link>} />
          <ul className="grid gap-5 lg:grid-cols-2">
            {doctors.map((d) => (
              <li key={d.id} className="grid overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white sm:grid-cols-[220px_1fr]">
                <div className="relative aspect-[4/5] bg-lavender sm:aspect-auto sm:min-h-[280px]">
                  {d.photo ? <Image src={d.photo} alt={lang === "hi" ? pick(d, "full_name", lang) : (d.photo_alt ?? d.full_name)} fill sizes="(min-width:640px) 220px, 100vw" className="object-cover object-[50%_20%]" /> : <span className="absolute inset-0 grid place-items-center text-teal-strong"><UserRound className="size-16" aria-hidden /></span>}
                </div>
                <div className="p-5">
                  <h3 className="text-[1.3rem] font-bold text-navy">{pick(d, "full_name", lang)}</h3>
                  <p className="mt-1 text-[14.5px] font-semibold text-teal-strong">{d.qualifications}</p>
                  <p className="mt-1 text-[14.5px]">{pick(d, "designation", lang)}</p>
                  {d.slug === "dr-pankaj-srivastava" && <p className="mt-2 inline-block rounded bg-lavender px-2.5 py-1 text-[13px] font-semibold text-navy">{HOSPITAL_FACTS.experienceYears}{L(" years of experience", " साल का अनुभव")}</p>}
                  <div className="mt-3 rounded-md bg-lavender px-3 py-2.5 text-[14px]"><OpdSchedule lang={lang} schedules={schedules.filter((x) => x.doctor_id === d.id)} /></div>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Link href={book("home-doctor", `/doctors/${d.slug}/`)} className="btn-pill amber !h-10">{t.cta.book}</Link>
                    <Link href={h(`/doctors/${d.slug}/`)} className="btn-pill outline !h-10">{t.cta.viewProfile}</Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Sec>
      )}

      {/* 7 — Advanced treatments and technology */}
      <Sec id="tech-title">
        <Head id="tech-title" title={L("Advanced Diagnostics & Technology", "उन्नत जाँच और तकनीक")} body={L("The equipment and facilities available at the hospital, from hearing tests to the operation theatre.", "सुनने की जाँच से ऑपरेशन थिएटर तक, अस्पताल में उपलब्ध उपकरण और सुविधाएँ।")} action={<Link href={h("/facilities-diagnostics/")} className="btn-pill outline shrink-0">{t.nav.facilities}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {tech.map((x) => (
            <li key={x.title}>
              <Link href={x.href} className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white transition-shadow hover:shadow-[var(--shadow-card)]">
                <span className="relative block aspect-[4/3] overflow-hidden bg-lavender"><Image src={x.img} alt={photoAlt(x.img, lang, x.title)} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /></span>
                <span className="flex flex-1 flex-col p-4"><span className="text-[16.5px] font-bold text-navy">{x.title}</span><span className="mt-1.5 flex-1 text-[14px] leading-6">{x.text}</span><span className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong">{L("Learn more", "और जानें")}<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></span></span>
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

      {/* 8 — Hearing care and specialised clinics */}
      <Sec id="hear-title" tint>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-panel)] bg-white"><Image src="/media/photo-hearing-aid-counselling.webp" alt={photoAlt("/media/photo-hearing-aid-counselling.webp", lang, L("Hearing aid counselling", "हियरिंग एड काउंसलिंग"))} fill sizes="(min-width:1024px) 560px, 100vw" className="object-cover" /></div>
          <div>
            <h2 id="hear-title" className="h-section text-balance">{L("Hearing Care & Specialised Clinics", "सुनने की देखभाल और विशेष क्लिनिक")}</h2>
            <p className="lead mt-3">{L("From a hearing test to hearing aid trial, programming and rehabilitation, the audiology team guides each step.", "सुनने की जाँच से हियरिंग एड ट्रायल, प्रोग्रामिंग और रिहैबिलिटेशन तक, ऑडियोलॉजी टीम हर कदम पर साथ है।")}</p>
            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {[
                [L("Hearing test (Audiometry)", "सुनने की जाँच (ऑडियोमेट्री)"), h("/audiometry-in-lucknow/")],
                [L("Hearing aid trial", "हियरिंग एड ट्रायल"), h("/facilities-diagnostics/#hearing-aid-trial")],
                [L("Hearing aid programming", "हियरिंग एड प्रोग्रामिंग"), h("/facilities-diagnostics/#hearing-aid-programming")],
                [L("Speech therapy & AVT", "स्पीच थेरेपी और AVT"), h("/speech-therapy/")],
                [L("Vertigo & balance clinic", "वर्टिगो और बैलेंस क्लिनिक"), h("/vertigo-clinic/")],
                [L("Allergy clinic", "एलर्जी क्लिनिक"), h("/allergy-clinic/")],
              ].map(([label, link]) => <li key={label}><Link href={link!} className="flex items-center gap-2.5 rounded-md border border-lavender-2 bg-white px-3.5 py-3 text-[14.5px] font-semibold text-navy hover:bg-lavender-2/50"><Check className="size-4 shrink-0 text-teal-strong" aria-hidden />{label}</Link></li>)}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3"><Link href={h("/hearing-check/")} className="btn-pill primary"><Ear className="size-4" aria-hidden />{t.nav.hearingCheck}</Link><Link href={book("home-hearing", "/audiometry-in-lucknow/")} className="btn-pill amber">{L("Book a hearing assessment", "सुनने की जाँच बुक करें")}</Link></div>
          </div>
        </div>
      </Sec>

      {/* 9 — Patient services */}
      <Sec id="svc-title">
        <Head id="svc-title" title={L("Patient Services", "मरीज़ सेवाएँ")} body={L("What to expect when you visit: how to book, what to bring, insurance support and follow-up.", "आने पर क्या होगा: बुकिंग, क्या साथ लाएँ, बीमा सहायता और फ़ॉलो-अप।")} />
        <ol className="grid gap-4 md:grid-cols-4">
          {[
            [CalendarCheck, L("Request an appointment", "अपॉइंटमेंट का अनुरोध"), L("Online, by phone or on WhatsApp. This is a request; reception confirms the time.", "ऑनलाइन, फ़ोन या व्हाट्सऐप से। यह रिक्वेस्ट है; समय रिसेप्शन पक्का करता है।")],
            [FileText, L("Prepare for your visit", "आने की तैयारी"), L("Bring earlier reports, prescriptions and an ID. Please call if unsure.", "पुरानी रिपोर्ट, पर्चे और पहचान पत्र लाएँ। असमंजस हो तो कॉल करें।")],
            [Stethoscope, L("Consult and test", "परामर्श और जाँच"), L("Examination and, where advised, in-house tests such as audiometry or endoscopy.", "जाँच और ज़रूरत पड़ने पर अस्पताल में ही ऑडियोमेट्री या एंडोस्कोपी जैसी जाँचें।")],
            [ClipboardList, L("Plan and follow up", "योजना और फ़ॉलो-अप"), L("Your options and next steps are explained, with follow-up as your doctor advises.", "आपके विकल्प और अगले कदम समझाए जाते हैं, फ़ॉलो-अप डॉक्टर की सलाह से।")],
          ].map(([Icon, title, text], i) => { const I = Icon as typeof Hospital; return (
            <li key={String(title)} className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-teal-deep text-[15px] font-bold text-white">{i + 1}</span><I className="size-5 text-teal-strong" aria-hidden /></span><h3 className="mt-3 text-[16.5px] font-bold text-navy">{String(title)}</h3><p className="mt-1.5 text-[14.5px] leading-6">{String(text)}</p></li>
          ); })}
        </ol>
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            [L("Insurance & TPA", "बीमा और टीपीए"), L("Cashless and reimbursement help desk", "कैशलेस और रीइम्बर्समेंट हेल्प डेस्क"), h("/insurance-tpa/")],
            [L("Ayushman Bharat (PM-JAY)", "आयुष्मान भारत (PM-JAY)"), L("Ayushman card accepted", "आयुष्मान कार्ड स्वीकार"), h("/ayushman-bharat/")],
            [L("Patient information", "मरीज़ों के लिए जानकारी"), L("Visiting, emergency and ambulance details", "आने, इमरजेंसी और एम्बुलेंस की जानकारी"), h("/patient-information/")],
          ].map(([a, b, link]) => <li key={String(a)}><Link href={String(link)} className="group flex items-center justify-between gap-3 rounded-[var(--radius-card)] bg-lavender p-4 hover:bg-lavender-2/60"><span><span className="block font-bold text-navy">{String(a)}</span><span className="block text-[14px]">{String(b)}</span></span><ArrowRight className="size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>)}
        </ul>
      </Sec>

      {/* 10 — Patient experiences */}
      <Sec id="reviews-title" tint>
        <Head id="reviews-title" title={L("What Our Patients Say", "हमारे मरीज़ क्या कहते हैं")} action={<Link href={h("/patient-testimonials/")} className="btn-pill outline shrink-0">{L("Reviews & testimonials", "रिव्यू और अनुभव")}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <LazyReviews placeholder={
          // Shown until the carousel loads near the screen: the Google buttons always work, even without JavaScript.
          <div className="flex flex-col items-start gap-4 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 md:flex-row md:items-center md:justify-between">
            <p className="text-[15px]">{L("Read what patients say about Pankaj ENT Hospital on Google.", "Google पर पढ़ें कि मरीज़ पंकज ईएनटी अस्पताल के बारे में क्या कहते हैं।")}</p>
            <div className="flex flex-wrap gap-3">
              <a href={reviewLinks.reviewsUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary">{L("View All Google Reviews", "सभी गूगल रिव्यू देखें")}</a>
              <a href={reviewLinks.writeReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-pill outline">{L("Write a Review", "रिव्यू लिखें")}</a>
            </div>
          </div>} lang={lang} fallbackLinks={reviewLinks} active={googleReviewsActive(env, Boolean(s.flags.google_reviews))} manual={manualGoogleReviews()} manualSummary={manualReviewSummary()} testimonials={publishedWebsiteTestimonials().map(({ name, photo, title, text }) => ({ name, photo, title, text }))} />
        {testimonials.length > 0 && <ul className="mt-6 grid gap-4 md:grid-cols-3">{testimonials.map((x) => <li key={x.id} className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><p className="text-[15px] leading-7">{x.body}</p><p className="mt-3 font-bold text-navy">{x.display_name}</p></li>)}</ul>}
      </Sec>

      {/* 11 — Infrastructure & gallery */}
      <Sec id="gal-title">
        <Head id="gal-title" title={L("Inside Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल के अंदर")} action={<Link href={h("/gallery/")} className="btn-pill outline shrink-0">{t.nav.gallery}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {gallery.map((src, i) => (
            <li key={src} className={cn("relative overflow-hidden rounded-[var(--radius-card)] bg-lavender", i === 0 ? "aspect-[4/3] md:row-span-2 md:aspect-auto md:min-h-[360px]" : "aspect-[4/3]")}>
              <Image src={src} alt={photoAlt(src, lang, L("Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल"))} fill sizes="(min-width:768px) 33vw, 50vw" className="object-cover" />
            </li>
          ))}
        </ul>
      </Sec>

      {/* 12 — Hospital updates: shown only while the admin has published an announcement */}
      {update && (
        <Sec id="upd-title" tint>
          <h2 id="upd-title" className="h-section">{L("Hospital Updates", "अस्पताल की सूचनाएँ")}</h2>
          <p className="mt-4 max-w-2xl rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 text-[16px] font-medium text-navy">{hi && update.message_hi ? update.message_hi : update.message}{update.link && <Link href={update.link} className="ml-3 font-bold text-teal-strong underline">{L("Read more", "और पढ़ें")}</Link>}</p>
        </Sec>
      )}

      {/* 13 — Health library */}
      <Sec id="lib-title" tint={!update}>
        <Head id="lib-title" title={L("Health Library", "हेल्थ लाइब्रेरी")} body={L("Patient guides reviewed for plain-language ENT information.", "मरीज़ों के लिए सरल भाषा में ईएनटी जानकारी।")} action={<Link href={h("/health-education/")} className="btn-pill outline shrink-0">{t.nav.healthEducation}<ArrowRight className="size-4" aria-hidden /></Link>} />
        <ul className="grid gap-5 md:grid-cols-3">
          {articles.slice(0, 3).map((a) => (
            <li key={a.slug}>
              <Link href={h(`/health-education/${a.slug}/`)} className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white hover:shadow-[var(--shadow-card)]">
                {a.cover_image && <span className="relative block aspect-[16/9] bg-lavender"><Image src={a.cover_image} alt={photoAlt(a.cover_image, lang, pick(a, "title", lang))} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" /></span>}
                <span className="flex flex-1 flex-col p-5"><span className="text-[12px] font-bold uppercase tracking-wide text-teal-strong">{L("Patient guide", "मरीज़ गाइड")}</span><span className="mt-1 text-[17px] font-bold text-navy group-hover:text-teal-strong">{pick(a, "title", lang)}</span><span className="mt-1.5 line-clamp-3 text-[14.5px] leading-6">{pick(a, "excerpt", lang)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap gap-2.5">
          {[[t.nav.symptomGuide, "/symptom-guide/"], [t.nav.anatomy, "/ent-anatomy/"], [t.nav.hearingCheck, "/hearing-check/"], [t.nav.faqs, "/faqs/"]].map(([label, p]) => <li key={p}><Link href={h(p!)} className="inline-flex items-center gap-1.5 rounded-md border border-lavender-2 bg-white px-3.5 py-2 text-[14px] font-semibold text-navy hover:bg-lavender">{label}</Link></li>)}
        </ul>
      </Sec>

      {/* 14 — FAQs */}
      <Sec id="faq-title" tint={!!update}>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <div>
            <h2 id="faq-title" className="h-section text-balance">{L("Frequently Asked Questions", "अक्सर पूछे जाने वाले सवाल")}</h2>
            <p className="lead mt-3">{L("Quick answers about appointments, timings, insurance and treatment.", "अपॉइंटमेंट, समय, बीमा और इलाज के बारे में त्वरित जवाब।")}</p>
            <Link href={h("/faqs/")} className="btn-pill outline mt-5">{L("View all FAQs", "सभी सवाल देखें")}<ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <div className="space-y-3">
            {homeFaqs.map((f) => (
              <details key={f.id} className="group rounded-[var(--radius-card)] border border-lavender-2 bg-white open:shadow-[var(--shadow-card)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-[16px] font-bold text-navy marker:hidden md:p-5">{pick(f, "question", lang)}<span className="grid size-7 shrink-0 place-items-center rounded bg-lavender text-teal-strong transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
                <p className="px-4 pb-4 text-[15px] leading-7 md:px-5 md:pb-5">{pick(f, "answer", lang)}</p>
              </details>
            ))}
          </div>
        </div>
      </Sec>

      {/* 15 — Contact and patient support */}
      <Sec id="contact-title" tint={!update}>
        <div className="grid overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white md:grid-cols-[1fr_1.1fr]">
          <div className="relative min-h-[240px]"><Image src="/media/photo-entrance.webp" alt={photoAlt("/media/photo-entrance.webp", lang, L("Hospital entrance", "अस्पताल का प्रवेश द्वार"))} fill sizes="(min-width:768px) 45vw, 100vw" className="object-cover" /></div>
          <div className="p-6 md:p-9">
            <h2 id="contact-title" className="h-section">{L("Visit Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल आएँ")}</h2>
            <ul className="mt-5 space-y-3 text-[15px]">
              <li className="flex gap-3"><MapPin className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><address className="not-italic">{hi ? `${hosp.addressLineHi}, ${hosp.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hosp.pincode}` : `${hosp.addressLine}, ${hosp.landmark}, ${hosp.city}, ${hosp.state} ${hosp.pincode}`}</address></li>
              <li className="flex gap-3"><Phone className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><span><a href={`tel:${hosp.phone}`} className="font-semibold text-navy">{hosp.phoneDisplay}</a>{hosp.landlineDisplay && <> · <a href={`tel:${hosp.landline}`} className="font-semibold text-navy">{hosp.landlineDisplay}</a></>}</span></li>
              <li className="flex gap-3"><Mail className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><a href={`mailto:${hosp.email}`} className="font-semibold text-navy">{hosp.email}</a></li>
              <li className="flex gap-3"><Clock className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><span><Highlight247 text={hi ? s.emergency.hi : s.emergency.en} /></span></li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={hosp.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary"><MapPin className="size-4" aria-hidden />{t.cta.directions}</a>
              <Link href={book("home-contact")} className="btn-pill amber"><CalendarCheck className="size-4" aria-hidden />{t.cta.book}</Link>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-pill outline"><WhatsAppIcon className="size-4" />WhatsApp</a>
              <Link href={h("/contact-us/")} className="btn-pill outline">{t.cta.contact}</Link>
            </div>
          </div>
        </div>
      </Sec>
    </>
  );
}
