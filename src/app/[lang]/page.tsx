import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Phone, MapPin, Mail, Hospital, AudioLines, CreditCard, Ambulance, ShieldCheck, Siren, Microscope, ScanEye, MessagesSquare, Zap, BadgeCheck, CalendarCheck, PhoneCall, Stethoscope, HeartPulse, ClipboardList, Users } from "lucide-react";
import { getDict, href, pick, type Lang } from "@/i18n/dictionaries";
import { getDb } from "@/lib/server/db";
import { getSettings } from "@/lib/server/context";
import * as C from "@/lib/server/content";
import { HeroSlider } from "@/components/features/hero-slider";
import { SpecialityExplorer } from "@/components/features/speciality-explorer";
import { SymptomFinder } from "@/components/features/symptom-finder";
import { AnatomyExplorer } from "@/components/features/anatomy-explorer";
import { MissionTabs } from "@/components/features/mission-tabs";
import { Gallery } from "@/components/features/gallery";
import { BookingFlow } from "@/components/features/booking-flow";
import { ClickVideo } from "@/components/features/click-video";
import { SectionHeading, SplitButton, JsonLd } from "@/components/site/blocks";
import { Icon, DISC_TONES } from "@/components/ui/icon";
import { hospitalJsonLd, pageMetadata, siteUrl } from "@/lib/seo";
import { accreditationIsDisplayable } from "@/lib/server/settings";
import { todayIST } from "@/lib/time";
import { OpdSchedule } from "@/components/site/opd-schedule";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/",
    title: lang === "hi" ? "पंकज ईएनटी अस्पताल, आलमबाग, लखनऊ" : "Pankaj ENT Hospital, Alambagh, Lucknow | Ear, Nose & Throat Care",
    description: lang === "hi" ? "कान, नाक, गला व सिर-गर्दन की देखभाल, ऑडियोलॉजी, स्पीच थेरेपी, एंडोस्कोपी और ऑनलाइन अपॉइंटमेंट अनुरोध।" : "Dedicated ENT hospital in Singar Nagar, Alambagh, Lucknow: ear, nose, throat and head & neck care, audiology, speech therapy, endoscopy and online appointment requests.",
    image: "/media/hospital-exterior-wide.webp",
  });
}

const KIND_LABEL = { en: { treatment: "Treatment", clinic: "Clinic", diagnostic: "Diagnostic" }, hi: { treatment: "उपचार", clinic: "क्लिनिक", diagnostic: "जाँच" } };

export default async function Home({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const t = getDict(lang);
  const hi = lang === "hi";
  const h = (p: string) => href(lang, p);
  const db = await getDb();
  const s = await getSettings();
  const [banners, specialities, treatments, doctors, schedules, docSpecs, facilities, equipment, faqs, insurers, gallery, articles, testimonials] = await Promise.all([
    C.getBanners(db), C.getSpecialities(db), C.getPublishedTreatments(db), C.getDoctors(db), C.getDoctorSchedules(db), C.getDoctorSpecialityMap(db),
    C.getFacilities(db), C.getEquipment(db), C.getFaqs(db), C.getInsurers(db), C.getGallery(db), C.getArticles(db),
    s.flags.testimonials_public ? C.getTestimonials(db) : Promise.resolve([]),
  ]);
  const hosp = s.hospital;
  const director = doctors[0];
  const svcMap = Object.fromEntries(treatments.map((tr) => [tr.slug, { title: pick(tr, "short_title", lang), href: h(`/${tr.slug}/`) }]));
  const specMap = Object.fromEntries(specialities.map((sp) => [sp.slug, { name: pick(sp, "name", lang), href: h("/specialities/") }]));
  const showAccreditation = accreditationIsDisplayable(s, todayIST());
  const base = await siteUrl();

  const highlights = [
    { icon: Hospital, title: hi ? "समर्पित ईएनटी अस्पताल" : "Dedicated ENT hospital", href: h("/about-us/") },
    { icon: AudioLines, title: hi ? "ऑडियोलॉजी व स्पीच थेरेपी" : "Audiology & speech therapy", href: h("/audiometry-in-lucknow/") },
    { icon: CreditCard, title: hi ? "कैशलेस व बीमा सहायता" : "Cashless & insurance help desk", href: h("/insurance-tpa/") },
    { icon: BadgeCheck, title: hi ? "आयुष्मान भारत मार्गदर्शन" : "Ayushman Bharat guidance", href: h("/ayushman-bharat/") },
    { icon: Ambulance, title: hi ? "एम्बुलेंस (उपलब्धता हेतु कॉल करें)" : "Ambulance (call for availability)", href: h("/patient-information/#ambulance") },
    showAccreditation
      ? { icon: ShieldCheck, title: `${s.accreditation.body} ${s.accreditation.programme} accredited`, href: h("/about-us/#accreditation") }
      : { icon: Siren, title: hi ? "आपातकालीन मार्गदर्शन" : "Emergency guidance", href: h("/patient-information/#emergency") },
  ];

  const why = [
    { icon: Hospital, title: hi ? "ईएनटी पर केंद्रित अस्पताल" : "ENT-focused hospital", text: hi ? "कान, नाक, गला एवं सिर-गर्दन की देखभाल एक ही स्थान पर।" : "Ear, nose, throat and head & neck care in one dedicated facility." },
    { icon: AudioLines, title: hi ? "इन-हाउस ऑडियोलॉजी" : "In-house audiology", text: hi ? "PTA, इम्पीडेंस, फ्री-फ़ील्ड, OAE एवं BERA, नवजात श्रवण जाँच सहित।" : "PTA, impedance, free-field audiometry, OAE and BERA, including newborn hearing assessment." },
    { icon: MessagesSquare, title: hi ? "स्पीच थेरेपी एवं AVT" : "Speech therapy & AVT", text: hi ? "स्पीच थेरेपिस्ट और ऑडिटरी वर्बल ट्रेनर।" : "A speech therapist and an auditory verbal trainer on the team." },
    { icon: ScanEye, title: hi ? "एंडोस्कोपी एवं स्ट्रोबोस्कोपी" : "Endoscopy & stroboscopy", text: hi ? "HD कैमरा एंडोस्कोपी और स्वर मूल्यांकन।" : "HD camera endoscopy and voice evaluation with stroboscopy." },
    { icon: Microscope, title: hi ? "ऑपरेटिंग माइक्रोस्कोप" : "Operating microscopes", text: hi ? "सूक्ष्म कान एवं स्वरयंत्र सर्जरी हेतु।" : "For microscopic ear and laryngeal surgery." },
    { icon: Zap, title: hi ? "CO₂ लेज़र एवं कोब्लेशन" : "CO₂ laser & coblation", text: hi ? "चुनिंदा गले व नाक की प्रक्रियाओं हेतु।" : "Available for selected throat and nasal procedures." },
  ];

  const steps = [
    { icon: CalendarCheck, title: hi ? "अनुरोध भेजें" : "Request an appointment", text: hi ? "ऑनलाइन फ़ॉर्म, कॉल या व्हाट्सऐप से। तुरंत रेफरेंस नंबर पाएँ।" : "Online, by phone or WhatsApp. Get a reference number immediately." },
    { icon: PhoneCall, title: hi ? "रिसेप्शन पुष्टि करता है" : "Reception confirms", text: hi ? "टीम कॉल कर के समय की पुष्टि करती है।" : "Our team calls you to confirm the time." },
    { icon: Stethoscope, title: hi ? "परामर्श एवं जाँच" : "Consultation & tests", text: hi ? "जाँच, एंडोस्कोपी या श्रवण परीक्षण आवश्यकता अनुसार।" : "Examination, endoscopy or hearing tests as needed." },
    { icon: HeartPulse, title: hi ? "उपचार एवं फॉलो-अप" : "Treatment & follow-up", text: hi ? "स्पष्ट योजना, लागत की जानकारी और फॉलो-अप।" : "A clear plan, cost information and follow-up care." },
  ];

  const explorer = specialities.map((sp) => ({
    id: sp.id, name: pick(sp, "name", lang), summary: pick(sp, "summary", lang), image: sp.image, icon: sp.icon, href: h("/specialities/"),
    services: treatments.filter((tr) => tr.speciality_id === sp.id).map((tr) => ({ title: pick(tr, "short_title", lang), summary: pick(tr, "summary", lang), href: h(`/${tr.slug}/`), icon: tr.icon, kind: tr.kind })),
  }));

  return (
    <>
      <JsonLd data={hospitalJsonLd(hosp, base)} />

      {/* 04 — Hero slider */}
      <HeroSlider
        slides={banners.map((b) => ({ id: b.id, eyebrow: pick(b, "eyebrow", lang) || null, title: pick(b, "title", lang), subtitle: pick(b, "subtitle", lang) || null, image: b.image_desktop, imageMobile: b.image_mobile, alt: b.image_alt, cta: b.cta_href ? { label: pick(b, "cta_label", lang), href: h(b.cta_href) } : null, cta2: b.cta2_href ? { label: pick(b, "cta2_label", lang), href: h(b.cta2_href) } : null }))}
        doctorLine={director ? { name: pick(director, "full_name", lang), quals: `${director.qualifications} · ${hi ? "निदेशक" : "Director"}`, photo: director.photo ?? "/media/dr-pankaj-srivastava.webp" } : null}
        labels={{ prev: hi ? "पिछली स्लाइड" : "Previous slide", next: hi ? "अगली स्लाइड" : "Next slide", pause: hi ? "स्लाइड रोकें" : "Pause slideshow", play: hi ? "स्लाइड चलाएँ" : "Play slideshow", slide: hi ? "स्लाइड" : "Slide" }}
      />

      {/* 05 — Hospital highlights (IMCH "Advanced Medical Care" panel) */}
      <section className="inset-x-panel mt-16 md:mt-24" aria-labelledby="hl-title">
        <div className="panel lavender-lines bg-lavender px-5 py-10 md:px-12 md:py-14">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.4fr]">
            <div className="reveal">
              <h2 id="hl-title" className="text-[clamp(1.8rem,1.3rem+1.8vw,2.6rem)] font-normal leading-tight text-ink">{hi ? "पंकज ईएनटी अस्पताल, लखनऊ में विशेष ईएनटी देखभाल" : "Specialised ENT Care at Pankaj ENT Hospital, Lucknow"}</h2>
              <p className="mt-5 text-[15.5px] leading-7">{hi ? "निदान, सर्जरी, श्रवण व स्पीच पुनर्वास, बीमा सहायता और मरीज़ मार्गदर्शन — एक ही अस्पताल में।" : "Diagnosis, surgery, hearing and speech rehabilitation, insurance assistance and patient guidance — within one hospital."}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {highlights.map((x, i) => (
                <li key={x.title} className="reveal" style={{ transitionDelay: `${i * 60}ms` }}>
                  <Link href={x.href} className="group flex h-[58px] items-center gap-3 rounded-[10px] bg-white px-4 text-[15px] font-medium text-ink transition-shadow hover:shadow-[var(--shadow-card)]">
                    <x.icon className="size-5 shrink-0 text-teal-strong" aria-hidden />
                    <span className="flex-1">{x.title}</span>
                    <ArrowRight className="size-4 text-body transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 06 — About */}
      <section className="container-x mt-20 md:mt-28" aria-labelledby="about-title">
        <div className="grid overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-card)] lg:grid-cols-[1fr_1.05fr]">
          <div className="reveal relative min-h-[380px] lg:min-h-[560px]">
            <Image src="/media/hospital-entrance.webp" alt={hi ? "पंकज ईएनटी अस्पताल का मुख्य प्रवेश द्वार" : "Main entrance of Pankaj ENT Hospital, Singar Nagar, Alambagh"} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            <div className="absolute bottom-0 right-0 m-4 max-w-[260px] rounded-[14px] bg-gradient-to-br from-[#2fc7b6] to-[#11a99b] p-5 text-white shadow-xl lg:m-0 lg:rounded-none lg:rounded-tl-[18px]">
              <p className="text-[30px] font-semibold leading-none">M.S. (ENT)</p>
              <p className="mt-2 text-[15px] leading-6 text-white/95">{hi ? "निदेशक डॉ. पंकज श्रीवास्तव — केजीएमसी, लखनऊ (1997)" : "Director Dr. Pankaj Srivastava — King George's Medical College, Lucknow (1997)"}</p>
            </div>
          </div>
          <div className="reveal p-7 md:p-12">
            <span className="eyebrow">{t.home.aboutEyebrow}</span>
            <h2 id="about-title" className="h-section">{t.home.aboutTitle}</h2>
            <p className="lead mt-5">{t.home.aboutBody}</p>
            <p className="mt-4 text-[15.5px] leading-7">{hi ? "हमारा उद्देश्य सटीक निदान, स्पष्ट संवाद और रोगी-केंद्रित देखभाल के साथ सुलभ, नैतिक एवं गुणवत्तापूर्ण ईएनटी देखभाल देना है।" : "Our mission is to provide accessible, ethical and high-quality ENT care under one roof, with accurate diagnosis, transparent communication and long-term patient relationships."}</p>
            <ul className="tick-list mt-7 grid gap-x-6 gap-y-3 text-[15.5px] font-medium text-ink sm:grid-cols-2">
              {(hi ? ["ऑडियोलॉजी विभाग", "स्पीच थेरेपी", "एंडोस्कोपी यूनिट", "वर्टिगो क्लिनिक", "एलर्जी क्लिनिक", "मेडिकल स्टोर"] : ["Audiology department", "Speech therapy", "Endoscopy unit", "Vertigo clinic", "Allergy clinic", "Medical store"]).map((x) => <li key={x}>{x}</li>)}
            </ul>
            <div className="mt-9 flex flex-wrap gap-4">
              <SplitButton href={h("/about-us/")}>{hi ? "हमारे बारे में" : "About Us"}</SplitButton>
              <SplitButton href={h("/book-appointment/")} variant="outline">{t.cta.book}</SplitButton>
            </div>
          </div>
        </div>
      </section>

      {/* 07 — ENT specialities */}
      <section className="container-x mt-24 md:mt-32" aria-labelledby="spec-title">
        <SectionHeading id="spec-title" eyebrow={t.home.specialitiesEyebrow} title={t.home.specialitiesTitle} body={t.home.specialitiesBody} />
        <SpecialityExplorer items={explorer} labels={{ viewAll: hi ? "सभी विभाग" : "All departments & services", kinds: KIND_LABEL[lang] }} />
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-7">
          {treatments.map((tr, i) => {
            const tone = DISC_TONES[i % DISC_TONES.length]!;
            return (
              <li key={tr.slug} className="reveal text-center" style={{ transitionDelay: `${(i % 7) * 50}ms` }}>
                <Link href={h(`/${tr.slug}/`)} className="group inline-flex flex-col items-center gap-3">
                  <span className="icon-disc transition-transform group-hover:-translate-y-1" style={{ background: tone.bg, color: tone.fg }}><Icon name={tr.icon} className="size-7" /></span>
                  <span className="text-[14.5px] font-medium leading-snug text-ink group-hover:text-navy">{pick(tr, "short_title", lang)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 08 — Smart symptom finder */}
      <section className="inset-x-panel mt-24 md:mt-32" aria-labelledby="sf-title">
        <div className="panel bg-white px-5 py-12 shadow-[var(--shadow-card)] md:px-12 md:py-16">
          <SectionHeading id="sf-title" eyebrow={t.home.symptomEyebrow} title={t.home.symptomTitle} body={t.home.symptomBody} />
          <div className="mt-10"><SymptomFinder lang={lang} services={svcMap} specialities={specMap} phone={hosp.phone} phoneDisplay={hosp.phoneDisplay} /></div>
        </div>
      </section>

      {/* Why choose — IMCH care-orbit composition */}
      <section className="container-x relative mt-24 md:mt-32" aria-labelledby="why-title">
        <SectionHeading id="why-title" eyebrow={hi ? "पंकज ईएनटी क्यों?" : "Why Pankaj ENT Hospital?"} title={hi ? "एक ही छत के नीचे संपूर्ण ईएनटी देखभाल" : "Complete ENT Care Under One Roof"} body={hi ? "अस्पताल की वेबसाइट और सुविधा सूची में दर्ज सेवाएँ एवं उपकरण।" : "Services and equipment documented by the hospital — explained plainly, without exaggerated claims."} />
        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1fr_380px_1fr]">
          {[why.slice(0, 3), why.slice(3)].map((col, ci) => (
            <ul key={ci} className={`space-y-10 ${ci === 0 ? "lg:order-1 lg:text-right" : "lg:order-3"}`}>
              {col.map((w) => (
                <li key={w.title} className={`reveal flex items-start gap-5 ${ci === 0 ? "lg:flex-row-reverse" : ""}`}>
                  <span className="grid size-[64px] shrink-0 place-items-center rounded-full bg-blue-soft text-white ring-8 ring-blue-soft/20"><w.icon className="size-7" aria-hidden /></span>
                  <span><span className="block text-[20px] font-semibold text-ink">{w.title}</span><span className="mt-1.5 block text-[15px] leading-7">{w.text}</span></span>
                </li>
              ))}
            </ul>
          ))}
          <div className="relative mx-auto hidden aspect-square w-[340px] lg:order-2 lg:block" aria-hidden>
            <div className="absolute inset-0 rounded-full border border-lavender-2" />
            <div className="absolute inset-[22px] rounded-full bg-gradient-to-b from-blue-1 to-[#a6b5ff] p-[22px]"><div className="size-full rounded-full bg-page" /></div>
            <div className="absolute inset-0 animate-orbit">{[0, 60, 120, 180, 240, 300].map((d) => <span key={d} className="absolute left-1/2 top-1/2 size-3 rounded-full bg-navy" style={{ transform: `rotate(${d}deg) translate(176px) ` }} />)}</div>
            <div className="absolute inset-[110px] grid place-items-center rounded-full bg-white shadow-[0_0_0_14px_rgb(97_138_251/0.18),0_20px_40px_-10px_rgb(52_65_184/0.5)]">
              <Image src="/media/brand/mark.webp" alt="" width={73} height={62} unoptimized className="h-14 w-auto" />
            </div>
          </div>
        </div>
      </section>

      {/* 09 — Facilities & technology */}
      <section className="inset-x-panel mt-24 md:mt-32" aria-labelledby="tech-title">
        <div className="panel bg-white px-5 py-12 md:px-12 md:py-16">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading id="tech-title" align="left" eyebrow={t.home.techEyebrow} title={t.home.techTitle} body={hi ? "अस्पताल की मौजूदा 'केस डिटेल्स' सूची के अनुसार; मॉडल की पुष्टि अस्पताल द्वारा की जानी है।" : "As listed on the hospital's existing facilities page; individual models are subject to hospital confirmation."} />
            <SplitButton href={h("/facilities-diagnostics/")} variant="outline">{t.nav.facilities}</SplitButton>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {facilities.filter((f) => ["audiology", "endoscopy", "operation-theatre", "vertigo-clinic"].includes(f.slug)).map((f) => (
              <Link key={f.slug} href={h(`/facilities-diagnostics/#${f.slug}`)} className="reveal group overflow-hidden rounded-[12px] border border-lavender bg-page/40">
                <div className="relative aspect-[4/3] overflow-hidden"><Image src={f.image ?? "/media/ot-wide.webp"} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /></div>
                <div className="p-5"><h3 className="text-[18px] font-semibold text-ink group-hover:text-navy">{pick(f, "name", lang)}</h3><p className="mt-2 line-clamp-3 text-[14.5px] leading-6">{pick(f, "summary", lang)}</p></div>
              </Link>
            ))}
          </div>
          <ul className="mt-10 grid gap-x-8 gap-y-3 md:grid-cols-2 lg:grid-cols-4">
            {equipment.map((e) => (
              <li key={e.slug}><Link href={h(`/facilities-diagnostics/#${e.slug}`)} className="flex items-start gap-2.5 text-[15px] text-ink hover:text-navy"><Check className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><span>{e.name}{e.manufacturer ? <span className="text-body"> · {e.manufacturer}</span> : null}</span></Link></li>
            ))}
          </ul>
        </div>
      </section>

      {/* 10 — Meet our doctors (single-doctor showcase: centred card on a light background) */}
      {director && (
        <section className="inset-x-panel mt-24 md:mt-32" aria-labelledby="doc-title">
          <div className="panel overflow-hidden bg-gradient-to-br from-[#e6f7f5] via-[#f4fbfb] to-[#e9ecff] px-4 py-12 md:px-8 md:py-16">
            <SectionHeading id="doc-title" eyebrow={t.home.doctorsEyebrow} title={t.home.doctorsTitle} />
            <div className="reveal mx-auto mt-10 grid max-w-[1120px] items-center gap-8 rounded-[24px] bg-white p-5 shadow-[0_30px_70px_-35px_rgb(25_34_115/0.35)] md:p-9 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-12">
              <div className="relative mx-auto w-full max-w-[360px]">
                <div className="absolute -bottom-3 -left-3 h-2/3 w-2/3 rounded-[22px] bg-gradient-to-tr from-teal to-[#8fe3da]" aria-hidden />
                <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-page">
                  <Image src={director.photo ?? "/media/dr-pankaj-srivastava.webp"} alt={director.photo_alt ?? director.full_name} fill sizes="360px" className="object-cover object-top" />
                </div>
              </div>
              <div className="min-w-0 text-center lg:text-left">
                <h3 className="text-[clamp(1.7rem,1.3rem+1.3vw,2.35rem)] font-semibold text-navy">{pick(director, "full_name", lang)}</h3>
                <p className="mt-2 inline-block rounded-full bg-teal/15 px-4 py-1 text-[15px] font-semibold text-teal-deep">{director.qualifications}</p>
                <p className="mt-3 text-[16px] font-medium text-ink">{pick(director, "designation", lang)}</p>
                <p className="mt-4 text-left text-[15.5px] leading-7 text-body">{pick(director, "bio", lang)}</p>
                <dl className="mt-6 grid gap-3 text-left text-[14.5px] sm:grid-cols-2">
                  <div className="rounded-[12px] border border-lavender bg-page/60 px-4 py-3"><dt className="text-body">{hi ? "भाषाएँ" : "Languages"}</dt><dd className="font-semibold text-ink">{director.languages}</dd></div>
                  <div className="rounded-[12px] border border-lavender bg-page/60 px-4 py-3"><dt className="text-body">{hi ? "पंजीकरण संख्या" : "Medical registration no."}</dt><dd className="font-semibold text-ink">{director.registration_number ?? (hi ? "पुष्टि होनी है" : "To be confirmed by the hospital")}</dd></div>
                </dl>
                <div className="mt-3 rounded-[12px] border border-teal/30 bg-[#effaf8] p-4 text-left text-ink"><OpdSchedule lang={lang} schedules={schedules.filter((x) => x.doctor_id === director.id)} note={s.opdHours} /></div>
                <div className="mt-7 flex flex-wrap justify-center gap-4 lg:justify-start">
                  <SplitButton href={h("/book-appointment/")}>{t.cta.book}</SplitButton>
                  <SplitButton href={h(`/doctors/${director.slug}/`)} variant="outline">{t.cta.viewProfile}</SplitButton>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 11 — Interactive anatomy explorer */}
      <section className="container-x mt-24 md:mt-32" aria-labelledby="anat-title">
        <SectionHeading id="anat-title" eyebrow={t.home.anatomyEyebrow} title={t.home.anatomyTitle} body={hi ? "किसी भाग को चुनें और उससे जुड़ी शैक्षिक जानकारी व सेवाएँ देखें।" : "Select a part to see educational information and the related services available at the hospital."} />
        <div className="mt-12"><AnatomyExplorer lang={lang} services={svcMap} /></div>
      </section>

      {/* 12 — Cochlear implant & hearing care */}
      <section className="inset-x-panel mt-24 md:mt-32" aria-labelledby="hear-title">
        <div className="panel overflow-hidden bg-gradient-to-br from-[#e9fbf8] via-white to-lavender px-5 py-12 md:px-12 md:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="reveal">
              <span className="eyebrow">{t.home.hearingEyebrow}</span>
              <h2 id="hear-title" className="h-section">{t.home.hearingTitle}</h2>
              <p className="lead mt-4">{hi ? "नवजात से वयस्क तक — श्रवण मूल्यांकन, हियरिंग एड, कॉक्लियर इम्प्लांट मूल्यांकन एवं सर्जरी, और स्पीच व ऑडिटरी वर्बल थेरेपी के साथ पुनर्वास।" : "From newborns to adults — hearing assessment, hearing aids, cochlear implant evaluation and surgery, and rehabilitation with speech and auditory-verbal therapy."}</p>
              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {[["audiometry-in-lucknow", AudioLines], ["hearing-aids", Users], ["cochlear-implant-surgery-in-lucknow", ClipboardList], ["speech-therapy", MessagesSquare]].map(([slug, I]) => {
                  const svc = svcMap[slug as string];
                  const Ic = I as typeof AudioLines;
                  return svc ? <li key={slug as string}><Link href={svc.href} className="group flex items-center gap-3 rounded-[10px] bg-white p-4 font-medium text-ink shadow-sm hover:shadow-[var(--shadow-card)]"><span className="grid size-10 place-items-center rounded-full bg-teal/15 text-teal-strong"><Ic className="size-5" aria-hidden /></span>{svc.title}<ArrowRight className="ml-auto size-4 text-body transition-transform group-hover:translate-x-1" aria-hidden /></Link></li> : null;
                })}
              </ul>
              <div className="mt-8 flex flex-wrap gap-4">
                <SplitButton href={h("/hearing-check/")}>{t.nav.hearingCheck}</SplitButton>
                <SplitButton href={h("/contact-us/?topic=hearing_care")} variant="outline">{hi ? "श्रवण देखभाल पूछताछ" : "Hearing care enquiry"}</SplitButton>
              </div>
            </div>
            <div className="reveal grid gap-4 sm:grid-cols-2">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[16px] sm:row-span-2">
                <Image src="/media/audiometry-booth.webp" alt={hi ? "ऑडियोमेट्री साउंड बूथ में श्रवण परीक्षण" : "Hearing test in the sound-treated audiometry booth"} fill sizes="(min-width:1024px) 300px, 50vw" className="object-cover" />
              </div>
              <ClickVideo src="/media/video/speech-therapy.mp4" poster="/media/illus-ent-exam-child.webp" title={hi ? "स्पीच थेरेपी सत्र" : "Speech therapy session"} />
              <div className="relative aspect-video overflow-hidden rounded-[14px]">
                <Image src="/media/illus-cochlear-adult.webp" alt={hi ? "कॉक्लियर इम्प्लांट प्रोसेसर (प्रतीकात्मक चित्र)" : "Cochlear implant sound processor (representative image)"} fill sizes="300px" className="object-cover" />
                <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">{t.common.representative}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Process steps (IMCH "Quality healthcare, step by step") */}
      <section className="container-x mt-24 md:mt-32" aria-labelledby="proc-title">
        <SectionHeading id="proc-title" eyebrow={t.home.processEyebrow} title={t.home.processTitle} />
        <ol className="mt-14 grid gap-10 md:grid-cols-4">
          {steps.map((st, i) => (
            <li key={st.title} className="reveal relative text-center" style={{ transitionDelay: `${i * 90}ms` }}>
              {i < steps.length - 1 && <span className="absolute left-[calc(50%+56px)] top-[42px] hidden h-px w-[calc(100%-112px)] border-t-2 border-dashed border-teal/50 md:block" aria-hidden />}
              <span className="mx-auto grid size-[85px] place-items-center rounded-[14px] bg-teal text-white shadow-[0_14px_30px_-14px_#1accbf]"><st.icon className="size-9" aria-hidden /></span>
              <p className="mt-5 text-[15px] text-body">{hi ? "चरण" : "Step"} {i + 1}</p>
              <h3 className="mt-3 text-[20px] font-normal text-ink">{st.title}</h3>
              <p className="mx-auto mt-3 max-w-[280px] text-[15px] leading-7">{st.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 13 — Mission / approach / values tabs */}
      <section className="inset-x-panel mt-24 md:mt-32" aria-labelledby="mission-title">
        <div className="panel wave-bg bg-navy px-5 py-14 md:px-12 md:py-20">
          <SectionHeading id="mission-title" light eyebrow={t.home.missionEyebrow} title={t.home.missionTitle} />
          <div className="mt-12">
            <MissionTabs tabs={[
              { title: hi ? "हमारा मिशन" : "Our Mission", image: "/media/surgical-team.webp", alt: hi ? "पंकज ईएनटी अस्पताल की सर्जिकल टीम" : "The surgical team at Pankaj ENT Hospital", body: hi ? ["हमारा मिशन एक ही छत के नीचे सुलभ, नैतिक और उच्च-गुणवत्ता वाली ईएनटी देखभाल प्रदान करना है।", "हम विशेषज्ञता, नवाचार और उत्कृष्टता के प्रति प्रतिबद्धता के माध्यम से मरीज़ों के स्वास्थ्य को बेहतर बनाने के लिए समर्पित हैं।"] : ["Our mission is to provide accessible, ethical, and high-quality ENT care under one roof.", "We are dedicated to improving patient health through expertise, innovation, and commitment to excellence."], source: hi ? "स्रोत: pankajent.com/about-us" : "Source: pankajent.com/about-us" },
              { title: hi ? "हमारा दृष्टिकोण" : "Our Approach", image: "/media/ot-microscope-surgery.webp", alt: hi ? "ऑपरेटिंग माइक्रोस्कोप से सर्जरी" : "Surgery with an operating microscope", body: hi ? ["डॉ. पंकज श्रीवास्तव के नेतृत्व में हम व्यक्तिगत आवश्यकताओं के अनुसार सटीक निदान और प्रभावी उपचार योजना पर ध्यान देते हैं।", "हर प्रक्रिया से पहले निदान, विकल्प, अपेक्षित रिकवरी और लागत स्पष्ट रूप से समझाई जाती है।"] : ["Under the leadership of Dr. Pankaj Srivastava, we focus on accurate diagnosis and effective treatment plans tailored to individual needs.", "Before any procedure, the diagnosis, options, expected recovery and costs are explained clearly."], source: hi ? "स्रोत: pankajent.com/about-us एवं सेवा पृष्ठ" : "Source: pankajent.com/about-us and service pages" },
              { title: hi ? "हमारे मूल्य" : "Our Values", image: "/media/waiting-area.webp", alt: hi ? "मरीज़ प्रतीक्षा क्षेत्र" : "Patient waiting area", body: hi ? ["हम मानते हैं कि गुणवत्तापूर्ण स्वास्थ्य सेवा उपचार से आगे है — इसलिए हम करुणामय देखभाल, पारदर्शी संवाद और लंबे समय तक चलने वाले रोगी संबंधों पर ज़ोर देते हैं।", "परामर्श से रिकवरी तक, हमारी टीम एक सहज और सहयोगी अनुभव सुनिश्चित करती है।"] : ["We believe that quality healthcare goes beyond treatment. That is why we emphasise compassionate care, transparent communication, and long-term patient relationships.", "From consultation to recovery, our team works to make the experience smooth and supportive."], source: hi ? "स्रोत: pankajent.com/about-us" : "Source: pankajent.com/about-us" },
            ]} />
          </div>
        </div>
      </section>

      {/* 14 — Insurance & Ayushman Bharat */}
      <section className="container-x mt-24 md:mt-32" aria-labelledby="ins-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="reveal">
            <span className="eyebrow">{t.home.insuranceEyebrow}</span>
            <h2 id="ins-title" className="h-section">{t.home.insuranceTitle}</h2>
            <p className="lead mt-4">{hi ? "अस्पताल के अनुसार यह कैशलेस एवं प्रतिपूर्ति सेवाओं हेतु कई बीमा कंपनियों और टीपीए से जुड़ा है। कवरेज व पात्रता की पुष्टि आपकी बीमा कंपनी/टीपीए और योजना द्वारा होती है।" : "The hospital states it is empanelled with a range of insurance companies and TPAs for cashless and reimbursement-based services. Coverage and eligibility are confirmed by your insurer/TPA or scheme — the hospital desk helps you through the process."}</p>
            <div className="mt-7 flex flex-wrap gap-4">
              <SplitButton href={h("/insurance-tpa/")}>{t.nav.insurance}</SplitButton>
              <SplitButton href={h("/ayushman-bharat/")} variant="outline">{t.nav.ayushman}</SplitButton>
            </div>
          </div>
          <div className="reveal grid gap-4 sm:grid-cols-2">
            {[
              { n: "01", title: hi ? "पॉलिसी विवरण साझा करें" : "Share policy details", text: hi ? "बीमा/टीपीए कार्ड व फोटो पहचान पत्र साथ लाएँ।" : "Bring your insurance/TPA card and photo ID." },
              { n: "02", title: hi ? "प्री-ऑथराइज़ेशन" : "Pre-authorisation", text: hi ? "डेस्क आपकी बीमा कंपनी/टीपीए को अनुरोध भेजती है।" : "The desk sends a request to your insurer/TPA." },
              { n: "03", title: hi ? "स्वीकृति" : "Approval", text: hi ? "स्वीकृति व राशि बीमा कंपनी तय करती है।" : "Approval and amount are decided by the insurer." },
              { n: "04", title: hi ? "डिस्चार्ज व निपटान" : "Discharge & settlement", text: hi ? "पॉलिसी में शामिल न होने वाली राशि का भुगतान आप करते हैं।" : "Amounts not covered by the policy are payable by you." },
            ].map((x) => (
              <div key={x.n} className="card p-5"><p className="text-[28px] font-semibold text-teal">{x.n}</p><h3 className="mt-1 text-[17px] font-semibold text-ink">{x.title}</h3><p className="mt-1.5 text-[14.5px] leading-6">{x.text}</p></div>
            ))}
          </div>
        </div>
        <div className="reveal mt-8 rounded-[14px] border border-lavender bg-white p-5 md:p-7">
          {insurers.length > 0 ? (
            <ul className="grid grid-cols-3 items-center gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {insurers.map((p) => <li key={p.id} className="grid h-20 place-items-center rounded-[10px] border border-page p-2">{p.logo ? <Image src={p.logo} alt={p.name} width={140} height={60} unoptimized className="max-h-14 w-auto object-contain" /> : <span className="text-center text-[13px]">{p.name}</span>}</li>)}
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-4 md:flex-row md:items-center">
              <Image src="/media/brand/ayushman-pmjay.webp" alt="" width={120} height={60} unoptimized className="h-14 w-auto opacity-90" />
              <p className="flex-1 text-[15px] leading-7">{hi ? "बीमा कंपनियों व टीपीए की सूची अस्पताल से लिखित पुष्टि के बाद यहाँ प्रकाशित की जाएगी। तब तक कृपया अपनी पॉलिसी के लिए बीमा डेस्क से संपर्क करें।" : "The insurer and TPA list will be published here once the hospital confirms its current empanelments in writing. Until then, please contact the insurance desk to check your policy."}</p>
              <a href={`tel:${hosp.phone}`} className="btn-pill outline shrink-0"><Phone className="size-4" aria-hidden />{hosp.phoneDisplay}</a>
            </div>
          )}
        </div>
      </section>

      {/* 15 — Gallery */}
      <section className="container-x mt-24 md:mt-32" aria-labelledby="gal-title">
        <SectionHeading id="gal-title" eyebrow={t.home.galleryEyebrow} title={t.home.galleryTitle} body={hi ? "अस्पताल भवन, सुविधाएँ, उपकरण, ऑपरेशन थिएटर और वीडियो।" : "The hospital building, facilities, equipment, operation theatre and videos."} />
        <div className="mt-10">
          <Gallery limit={8}
            items={gallery.map((g) => ({ id: g.id, url: g.url, alt: pick(g, "alt", lang), category: g.category, video: g.video_url, title: g.title, representative: g.is_representative === 1 }))}
            categories={[{ id: "hospital", label: hi ? "अस्पताल" : "Hospital" }, { id: "facilities", label: hi ? "सुविधाएँ" : "Facilities" }, { id: "equipment", label: hi ? "उपकरण" : "Equipment" }, { id: "operation_theatre", label: hi ? "ऑपरेशन थिएटर" : "Operation theatre" }, { id: "doctors", label: hi ? "डॉक्टर" : "Doctors" }, { id: "events", label: hi ? "टीम" : "Team" }, { id: "video", label: hi ? "वीडियो" : "Videos" }]}
            labels={{ all: hi ? "सभी" : "All", close: t.nav.close, prev: hi ? "पिछला" : "Previous", next: hi ? "अगला" : "Next", loadMore: hi ? "और देखें" : "Load more", representative: t.common.representative }} />
        </div>
      </section>

      {/* 16 — Testimonials: only consented, published entries and only when enabled (NMC guideline review required) */}
      {testimonials.length > 0 && (
        <section className="container-x mt-24 md:mt-32" aria-labelledby="tst-title">
          <SectionHeading id="tst-title" eyebrow={hi ? "मरीज़ों के अनुभव" : "Patient experiences"} title={hi ? "सहमति के साथ साझा अनुभव" : "Experiences Shared with Consent"} />
          <ul className="mt-10 grid gap-5 md:grid-cols-3">{testimonials.map((x) => <li key={x.id} className="card p-6"><p className="text-[15.5px] leading-7">{x.body}</p><p className="mt-4 font-semibold text-ink">{x.display_name}</p></li>)}</ul>
        </section>
      )}

      {/* 17 — Health awareness & FAQs */}
      <section className="container-x mt-24 md:mt-32" aria-labelledby="faq-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <SectionHeading id="faq-title" align="left" eyebrow={t.home.faqEyebrow} title={t.home.faqTitle} />
            <ul className="mt-8 space-y-4">
              {articles.slice(0, 3).map((a) => (
                <li key={a.slug} className="reveal">
                  <Link href={h(`/health-education/${a.slug}/`)} className="group flex gap-4 rounded-[12px] bg-white p-3 shadow-sm hover:shadow-[var(--shadow-card)]">
                    {a.cover_image && <span className="relative size-24 shrink-0 overflow-hidden rounded-[10px]"><Image src={a.cover_image} alt="" fill sizes="96px" className="object-cover" /></span>}
                    <span><span className="block text-[12px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "मरीज़ गाइड" : "Patient guide"}</span><span className="mt-1 block text-[16.5px] font-semibold text-ink group-hover:text-navy">{pick(a, "title", lang)}</span><span className="mt-1 line-clamp-2 block text-[14px]">{a.excerpt}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3"><SplitButton href={h("/health-education/")} variant="outline">{t.nav.healthEducation}</SplitButton></div>
          </div>
          <div className="space-y-3">
            {faqs.slice(0, 7).map((f) => (
              <details key={f.id} className="reveal group rounded-[12px] bg-white shadow-sm open:shadow-[var(--shadow-card)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16.5px] font-semibold text-ink marker:hidden">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
                <p className="px-5 pb-5 text-[15.5px] leading-7">{pick(f, "answer", lang)}</p>
              </details>
            ))}
            <Link href={h("/faqs/")} className="inline-flex items-center gap-2 pt-2 font-medium text-blue-1 hover:text-navy">{hi ? "सभी प्रश्न देखें" : "View all FAQs"}<ArrowRight className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>

      {/* 18 — Appointment booking */}
      <section id="book" className="inset-x-panel mt-24 md:mt-32" aria-labelledby="book-title">
        <div className="panel lavender-lines bg-lavender px-4 py-12 md:px-12 md:py-16">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionHeading id="book-title" align="left" eyebrow={t.home.bookEyebrow} title={t.home.bookTitle} body={hi ? "अपनी पसंदीदा तारीख व सत्र चुनें। रिसेप्शन पुष्टि के लिए कॉल करेगा। रिपोर्ट या चिकित्सा इतिहास यहाँ साझा न करें।" : "Choose your preferred date and session. Reception will call you to confirm. Please don't share reports or medical history here."} />
              <ul className="mt-8 space-y-4 text-[15.5px]">
                <li className="flex items-center gap-3"><Phone className="size-5 text-teal-strong" aria-hidden /><a href={`tel:${hosp.phone}`} className="font-medium text-ink hover:text-navy">{hosp.phoneDisplay}</a> · <a href={`tel:${hosp.landline}`} className="font-medium text-ink hover:text-navy">{hosp.landlineDisplay}</a></li>
                <li className="flex items-center gap-3"><Mail className="size-5 text-teal-strong" aria-hidden /><a href={`mailto:${hosp.email}`} className="font-medium text-ink hover:text-navy">{hosp.email}</a></li>
                <li className="flex items-start gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden /><span>{hi ? `${hosp.addressLineHi}, ${hosp.landmarkHi}, लखनऊ ${hosp.pincode}` : `${hosp.addressLine}, ${hosp.landmark}, ${hosp.city} ${hosp.pincode}`}</span></li>
              </ul>
            </div>
            <BookingFlow lang={lang} t={t.booking} compact
              specialities={specialities.map((sp) => ({ id: sp.id, name: pick(sp, "name", lang) }))}
              doctors={doctors.filter((d) => d.accepts_online_booking === 1).map((d) => ({ id: d.id, name: pick(d, "full_name", lang), photo: d.photo, qualifications: d.qualifications, designation: pick(d, "designation", lang), specialityIds: docSpecs.filter((x) => x.doctor_id === d.id).map((x) => x.speciality_id), feePaise: d.consultation_fee_paise }))}
              defaultFeePaise={s.consultationFeePaise} advanceDays={s.booking.advance_days} bookingOpen={Boolean(s.flags.online_booking)} phone={hosp.phone} phoneDisplay={hosp.phoneDisplay} />
          </div>
        </div>
      </section>

      {/* 19 — Contact strip (footer follows in layout) */}
      <section className="container-x mt-24" aria-labelledby="contact-title">
        <div className="grid overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-card)] md:grid-cols-[1.1fr_1fr]">
          <div className="relative min-h-[260px]"><Image src="/media/hospital-exterior-dusk.webp" alt={hi ? "शाम के समय अस्पताल भवन" : "Hospital building at dusk"} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" /></div>
          <div className="p-7 md:p-10">
            <h2 id="contact-title" className="text-[28px] font-normal text-ink">{hi ? "हम तक पहुँचें" : "Visit or Contact Us"}</h2>
            <p className="mt-3 text-[15.5px] leading-7">{hi ? `${hosp.addressLineHi}, ${hosp.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hosp.pincode}` : `${hosp.addressLine}, ${hosp.landmark}, ${hosp.city}, ${hosp.state} ${hosp.pincode}`}</p>
            <p className="mt-3 rounded-[10px] bg-[#fff5f5] p-3 text-[14px] text-[#7a1010]">{hi ? s.emergency.hi : s.emergency.en}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={hosp.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary"><MapPin className="size-4" aria-hidden />{t.cta.directions}</a>
              <a href={`tel:${hosp.phone}`} className="btn-pill outline"><Phone className="size-4" aria-hidden />{t.cta.call}</a>
              <Link href={h("/contact-us/")} className="btn-pill outline">{t.cta.contact}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
