import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, CalendarCheck, FileText, Pill, Ambulance, Siren, BedDouble, Accessibility, MapPinned, Info, Scale, HandHeart } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getFaqs } from "@/lib/server/content";
import { PageBanner, SectionHeading, SplitButton, JsonLd } from "@/components/site/blocks";
import { pageMetadata, faqJsonLd } from "@/lib/seo";
import { GROUND_FLOOR, VISIT_NOTES, PATIENT_RIGHTS, PATIENT_RESPONSIBILITIES } from "@/content/hospital-boards";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/patient-information/", title: lang === "hi" ? "मरीज़ जानकारी" : "Patient Information & Visit Guide", description: "What to bring, the OPD process, admission and discharge basics, pharmacy, ambulance and emergency guidance at Pankaj ENT Hospital, Lucknow." });
}

export default async function PatientInfo({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L, hi } = await pageCtx(lang);
  const tx = (x: { en: string; hi: string }) => (hi ? x.hi : x.en);
  const faqs = (await getFaqs(db)).filter((f) => ["appointment", "patient_care", "timings"].includes(f.category));
  const cards = [
    { id: "before", icon: ClipboardList, title: L("Before your visit", "विज़िट से पहले"), items: [L("Request an appointment online or by phone and keep your reference number.", "ऑनलाइन या फ़ोन से अनुरोध करें और रेफरेंस नंबर रखें।"), L("Note your symptoms and when they started.", "लक्षण और उनकी शुरुआत नोट करें।"), L("List the medicines you take and any allergies.", "दवाओं और एलर्जी की सूची बनाएँ।")] },
    { id: "bring", icon: FileText, title: L("What to bring", "क्या लाएँ"), items: [L("Previous prescriptions, test reports, scans and hearing reports", "पुराने पर्चे, जाँच रिपोर्ट, स्कैन व श्रवण रिपोर्ट"), L("Photo ID", "फोटो पहचान पत्र"), L("Insurance / TPA / scheme card if applicable", "बीमा / टीपीए / योजना कार्ड"), L("Hearing aids or processors, if used", "हियरिंग एड या प्रोसेसर, यदि उपयोग करते हैं")] },
    { id: "opd", icon: CalendarCheck, title: L("OPD process", "ओपीडी प्रक्रिया"), items: [L("Check in at reception; you may receive an OPD token.", "रिसेप्शन पर चेक-इन करें; ओपीडी टोकन मिल सकता है।"), L("Follow your token on the OPD token board.", "ओपीडी टोकन बोर्ड पर अपना टोकन देखें।"), L("Your doctor may advise tests such as audiometry or endoscopy.", "डॉक्टर ऑडियोमेट्री या एंडोस्कोपी जैसी जाँच बता सकते हैं।")] },
    { id: "admission", icon: BedDouble, title: L("Admission & discharge", "भर्ती एवं डिस्चार्ज"), items: [L("Procedure, expected stay and costs are explained before admission.", "भर्ती से पहले प्रक्रिया, अवधि व लागत बताई जाती है।"), L("Many ENT procedures are day-care or need a short stay; your doctor will advise.", "कई ईएनटी प्रक्रियाएँ डे-केयर होती हैं; डॉक्टर सलाह देंगे।"), L("Follow the written discharge advice and attend follow-ups.", "डिस्चार्ज सलाह का पालन करें और फॉलो-अप पर आएँ।")] },
    { id: "pharmacy", icon: Pill, title: L("Medical store", "मेडिकल स्टोर"), items: [L("An on-site medical store is listed by the hospital. Ask reception for timings.", "परिसर में मेडिकल स्टोर है। समय के लिए रिसेप्शन से पूछें।")] },
    { id: "ambulance", icon: Ambulance, title: L("Ambulance", "एम्बुलेंस"), items: s.emergency.show_24x7
      ? [L(`Open 24×7 – All Days. Ambulance service and emergency ENT care are available. Call ${s.hospital.phoneDisplay}.`, `24×7 खुला – सभी दिन। एम्बुलेंस सेवा और आपातकालीन ईएनटी देखभाल उपलब्ध है। ${s.hospital.phoneDisplay} पर कॉल करें।`)]
      : [L(`Ambulance services are listed by the hospital. Call ${s.hospital.phoneDisplay} to check availability.`, `अस्पताल द्वारा एम्बुलेंस सेवा दर्शाई गई है। उपलब्धता हेतु ${s.hospital.phoneDisplay} पर कॉल करें।`)] },
    { id: "accessibility", icon: Accessibility, title: L("Accessibility", "सुगम्यता"), items: [L("Tell reception if you need assistance with mobility, hearing or language.", "चलने, सुनने या भाषा में सहायता चाहिए तो रिसेप्शन को बताएँ।"), L("This website supports keyboard navigation, screen readers and browser zoom.", "यह वेबसाइट कीबोर्ड, स्क्रीन रीडर और ज़ूम का समर्थन करती है।")] },
  ];
  return (
    <>
      <JsonLd data={faqJsonLd(faqs.map((f) => ({ question: f.question, answer: f.answer })))} />
      <PageBanner {...pageBanner("patientInfo", lang, s.hospital)} title={t.nav.patientInfo} subtitle={L("Everything you need to prepare for your visit.", "आपकी विज़िट की तैयारी के लिए आवश्यक जानकारी।")} image="/media/photo-lobby.webp" imageAlt={L("Ground-floor lobby with the registration counter and seating", "भूतल लॉबी, पंजीकरण काउंटर व बैठने की जगह")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: t.nav.patientInfo }]} />
      <section id="emergency" className="container-x mt-12 scroll-mt-28">
        <div className="flex flex-col gap-4 rounded-[14px] border border-lavender-2 bg-white p-6 shadow-sm md:flex-row md:items-center">
          <Siren className="size-10 shrink-0 text-navy" aria-hidden />
          <div className="flex-1"><h2 className="text-[20px] font-semibold text-ink">{s.emergency.show_24x7 ? L("Open 24×7 – All Days: emergency care & ambulance", "24×7 खुला – सभी दिन: आपातकालीन देखभाल एवं एम्बुलेंस") : L("Emergency guidance", "आपातकालीन मार्गदर्शन")}</h2><p className="mt-1 text-[15.5px] text-body">{lang === "hi" ? s.emergency.hi : s.emergency.en}</p></div>
          <div className="flex flex-wrap gap-3">
            {s.emergency.show_24x7 && <a href={`tel:${s.hospital.phone}`} className="btn-pill primary">{L("Call the hospital", "अस्पताल को कॉल करें")}</a>}
            <a href="tel:112" className={s.emergency.show_24x7 ? "btn-pill outline" : "btn-pill primary"}>{L("Call 112", "112 पर कॉल करें")}</a>
          </div>
        </div>
      </section>
      <section className="even-2-md even-3 container-x mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <article key={c.id} id={c.id} className="reveal card scroll-mt-28 p-6">
            <c.icon className="size-9 text-teal-strong" aria-hidden />
            <h2 className="mt-3 text-[20px] font-semibold text-ink">{c.title}</h2>
            <ul className="tick-list mt-3 space-y-2 text-[15px] leading-6">{c.items.map((x) => <li key={x}>{x}</li>)}</ul>
          </article>
        ))}
      </section>
      <section id="at-the-hospital" className="container-x mt-16 scroll-mt-28" aria-labelledby="ath-h">
        <SectionHeading id="ath-h" eyebrow={L("At the hospital", "अस्पताल में")} title={L("Finding Your Way", "रास्ता और ज़रूरी जानकारी")} body={L("From the information boards at the hospital entrance and reception.", "अस्पताल के प्रवेश द्वार और रिसेप्शन पर लगे सूचना बोर्डों से।")} />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <article className="reveal card p-6">
            <MapPinned className="size-9 text-teal-strong" aria-hidden />
            <h3 className="mt-3 text-[20px] font-semibold text-ink">{L("Ground floor (OPD building)", "भूतल (ओपीडी भवन)")}</h3>
            <ul className="tick-list mt-4 grid gap-x-6 gap-y-2 text-[15px] leading-6 sm:grid-cols-2">{GROUND_FLOOR.map((x) => <li key={x.en}>{tx(x)}</li>)}</ul>
          </article>
          <article className="reveal card p-6">
            <Info className="size-9 text-teal-strong" aria-hidden />
            <h3 className="mt-3 text-[20px] font-semibold text-ink">{L("Good to know", "ध्यान दें")}</h3>
            <ul className="tick-list mt-4 space-y-2 text-[15px] leading-6">{VISIT_NOTES.map((x) => <li key={x.en}>{tx(x)}</li>)}</ul>
          </article>
        </div>
      </section>

      <section id="rights" className="container-x mt-16 scroll-mt-28" aria-labelledby="rights-h">
        <SectionHeading id="rights-h" eyebrow={L("Patient & family", "मरीज़ एवं परिवार")} title={L("Rights and Responsibilities", "अधिकार एवं ज़िम्मेदारियाँ")} body={L("As displayed by the hospital for patients and their families.", "मरीज़ों और उनके परिवार के लिए अस्पताल द्वारा प्रदर्शित।")} />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <article className="reveal card p-6">
            <Scale className="size-9 text-teal-strong" aria-hidden />
            <h3 className="mt-3 text-[20px] font-semibold text-ink">{L("Your rights", "आपके अधिकार")}</h3>
            <ul className="tick-list mt-4 space-y-2.5 text-[15px] leading-6">{PATIENT_RIGHTS.map((x) => <li key={x.en}>{tx(x)}</li>)}</ul>
          </article>
          <article className="reveal card p-6">
            <HandHeart className="size-9 text-teal-strong" aria-hidden />
            <h3 className="mt-3 text-[20px] font-semibold text-ink">{L("Your responsibilities", "आपकी ज़िम्मेदारियाँ")}</h3>
            <ul className="tick-list mt-4 space-y-2.5 text-[15px] leading-6">{PATIENT_RESPONSIBILITIES.map((x) => <li key={x.en}>{tx(x)}</li>)}</ul>
          </article>
        </div>
      </section>

      <section className="container-x mt-16">
        <SectionHeading eyebrow={t.nav.faqs} title={L("Visit FAQs", "विज़िट से जुड़े प्रश्न")} />
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {faqs.map((f) => (
            <details key={f.id} className="group rounded-[12px] bg-white shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-ink">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy transition-transform group-open:rotate-45" aria-hidden>+</span></summary><p className="px-5 pb-5 leading-7">{pick(f, "answer", lang)}</p></details>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-4"><SplitButton href={h("/book-appointment/")}>{t.cta.book}</SplitButton><SplitButton href={h("/opd-queue/")} variant="outline">{t.nav.opdQueue}</SplitButton></div>
        <p className="mt-6 text-center text-[14px]"><Link href={h("/insurance-tpa/")} className="text-blue-1 underline">{t.nav.insurance}</Link> · <Link href={h("/ayushman-bharat/")} className="text-blue-1 underline">{t.nav.ayushman}</Link></p>
      </section>
    </>
  );
}
