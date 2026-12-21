import type { Metadata } from "next";
import { ClipboardList, CalendarCheck, FileText, Pill, Ambulance, Siren, BedDouble, Accessibility, MapPinned, Info, Scale, HandHeart, Phone } from "lucide-react";
import { type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getFaqs } from "@/lib/server/content";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { ContentShell, Section, Bullets, ActionCard, LinkList, CtaBand } from "@/components/site/page-kit";
import { FaqSection } from "@/components/site/faq-section";
import { pageMetadata, faqJsonLd } from "@/lib/seo";
import { GROUND_FLOOR, VISIT_NOTES, PATIENT_RIGHTS, PATIENT_RESPONSIBILITIES } from "@/content/hospital-boards";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/patient-information/", title: lang === "hi" ? "मरीज़ जानकारी, इमरजेंसी ईएनटी देखभाल" : "Patient Information & Emergency ENT Care", description: "Visit guide: what to bring, OPD, admission, ambulance and emergency ENT care, including a foreign body in the ear, nose or throat, at Pankaj ENT Hospital." });
}

export default async function PatientInfo({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L, hi } = await pageCtx(lang);
  const tx = (x: { en: string; hi: string }) => (hi ? x.hi : x.en);
  const faqs = (await getFaqs(db)).filter((f) => ["appointment", "patient_care", "timings"].includes(f.category));
  const cards = [
    { id: "before", icon: ClipboardList, title: L("Before your visit", "विज़िट से पहले"), items: [L("Request an appointment online or by phone and keep your reference number.", "ऑनलाइन या फ़ोन से रिक्वेस्ट भेजें और रेफरेंस नंबर रखें।"), L("Note your symptoms and when they started.", "लक्षण और उनकी शुरुआत नोट करें।"), L("List the medicines you take and any allergies.", "दवाओं और एलर्जी की सूची बनाएँ।")] },
    { id: "bring", icon: FileText, title: L("What to bring", "क्या लाएँ"), items: [L("Previous prescriptions, test reports, scans and hearing reports", "पुराने पर्चे, जाँच रिपोर्ट, स्कैन और सुनने की रिपोर्ट"), L("Photo ID", "फोटो पहचान पत्र"), L("Insurance / TPA / scheme card if applicable", "बीमा / टीपीए / योजना कार्ड"), L("Hearing aids or processors, if used", "हियरिंग एड या प्रोसेसर, अगर इस्तेमाल करते हैं")] },
    { id: "opd", icon: CalendarCheck, title: L("OPD process", "ओपीडी प्रक्रिया"), items: [L("Check in at reception; you may receive an OPD token.", "रिसेप्शन पर चेक-इन करें; ओपीडी टोकन मिल सकता है।"), L("Follow your token on the OPD token board.", "ओपीडी टोकन बोर्ड पर अपना टोकन देखें।"), L("Your doctor may advise tests such as audiometry or endoscopy.", "डॉक्टर ऑडियोमेट्री या एंडोस्कोपी जैसी जाँच बता सकते हैं।")] },
    { id: "admission", icon: BedDouble, title: L("Admission & discharge", "भर्ती और डिस्चार्ज"), items: [L("Procedure, expected stay and costs are explained before admission.", "भर्ती से पहले आपको बताया जाता है कि क्या होगा, कितने दिन लगेंगे और कितना खर्च आएगा।"), L("Many ENT procedures are day-care or need a short stay; your doctor will advise.", "कई ईएनटी प्रक्रियाएँ डे-केयर होती हैं; डॉक्टर सलाह देंगे।"), L("Follow the written discharge advice and attend follow-ups.", "डिस्चार्ज सलाह का पालन करें और फॉलो-अप पर आएँ।")] },
    { id: "pharmacy", icon: Pill, title: L("Medical store", "मेडिकल स्टोर"), items: [L("An on-site medical store is listed by the hospital. Ask reception for timings.", "परिसर में मेडिकल स्टोर है। समय के लिए रिसेप्शन से पूछें।")] },
    { id: "ambulance", icon: Ambulance, title: L("Ambulance", "एम्बुलेंस"), items: s.emergency.show_24x7
      ? [L(`Open 24×7 – All Days. Ambulance service and emergency ENT care are available. Call ${s.hospital.phoneDisplay}.`, `24×7 खुला – सभी दिन। एम्बुलेंस सेवा और इमरजेंसी ईएनटी देखभाल उपलब्ध है। ${s.hospital.phoneDisplay} पर कॉल करें।`)]
      : [L(`Ambulance services are listed by the hospital. Call ${s.hospital.phoneDisplay} to check availability.`, `अस्पताल के मुताबिक एम्बुलेंस सेवा उपलब्ध है। उपलब्धता के लिए ${s.hospital.phoneDisplay} पर कॉल करें।`)] },
    { id: "accessibility", icon: Accessibility, title: L("Accessibility", "सुगम्यता"), items: [L("Tell reception if you need assistance with mobility, hearing or language.", "चलने, सुनने या भाषा में मदद चाहिए तो रिसेप्शन को बताएँ।"), L("This website supports keyboard navigation, screen readers and browser zoom.", "यह वेबसाइट कीबोर्ड, स्क्रीन रीडर और ज़ूम के साथ चलती है।")] },
  ];
  const steps = cards.filter((c) => ["before", "bring", "opd", "admission"].includes(c.id));
  const support = cards.filter((c) => ["pharmacy", "ambulance", "accessibility"].includes(c.id));
  const toc = [
    { id: "emergency", label: L("Emergency", "इमरजेंसी") },
    { id: "visit", label: L("Your visit, step by step", "आपकी विज़िट, क्रम से") },
    { id: "support", label: L("Pharmacy, ambulance & access", "दवा, एम्बुलेंस और सुगम्यता") },
    { id: "at-the-hospital", label: L("Finding your way", "रास्ता और जानकारी") },
    { id: "rights", label: L("Rights & responsibilities", "अधिकार और ज़िम्मेदारियाँ") },
    ...(faqs.length ? [{ id: "faq", label: L("FAQs", "आम सवाल") }] : []),
  ];
  return (
    <>
      <JsonLd data={faqJsonLd(faqs, lang)} />
      <PageBanner title={t.nav.patientInfo} subtitle={L("Everything you need to prepare for your visit: what to bring, how the OPD works, admission, emergency and support.", "विज़िट की तैयारी के लिए ज़रूरी सब कुछ: क्या लाएँ, ओपीडी कैसे चलती है, भर्ती, इमरजेंसी और मदद।")} image="/media/photo-lobby.webp" imageAlt={L("Ground-floor lobby with the registration counter and seating", "ग्राउंड फ़्लोर लॉबी, रजिस्ट्रेशन काउंटर और बैठने की जगह")}
        actions={[{ label: t.cta.book, href: h("/book-appointment/?from=patient-info"), icon: <CalendarCheck aria-hidden /> }, { label: t.nav.opdQueue, href: h("/opd-queue/"), tone: "outline" }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Patient Services", "मरीज़ सेवाएँ") }, { label: t.nav.patientInfo }]} />
      <ContentShell toc={toc} tocLabel={L("On this page", "इस पेज पर")} rail={<>
        <ActionCard lang={lang} title={L("Plan your visit", "विज़िट की योजना बनाएँ")} body={L("Request an appointment, then follow your token on the OPD board.", "अपॉइंटमेंट माँगें, फिर ओपीडी बोर्ड पर अपना टोकन देखें।")} bookHref={h("/book-appointment/?from=patient-info")} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
        <LinkList title={L("Patient services", "मरीज़ सेवाएँ")} links={[{ label: t.nav.appointmentStatus, href: h("/appointment-status/") }, { label: t.nav.opdQueue, href: h("/opd-queue/") }, { label: t.nav.insurance, href: h("/insurance-tpa/") }, { label: t.nav.ayushman, href: h("/ayushman-bharat/") }, { label: t.nav.portal, href: h("/portal/") }]} />
      </>}>
        <section id="emergency" aria-labelledby="em-h" className="scroll-mt-32 rounded-[var(--radius-panel)] border border-[#f1c2c2] bg-[#fff6f6] p-5 md:p-6">
          <h2 id="em-h" className="flex items-center gap-2 text-[19px] font-bold text-alert"><Siren className="size-5" aria-hidden />{s.emergency.show_24x7 ? L("Open 24×7 – All Days: emergency care & ambulance", "24×7 खुला – सभी दिन: इमरजेंसी देखभाल और एम्बुलेंस") : L("Emergency guidance", "इमरजेंसी मार्गदर्शन")}</h2>
          <p className="mt-2 text-[15.5px] leading-7 text-ink">{hi ? s.emergency.hi : s.emergency.en}</p>
          <p className="mt-3 text-[15px] leading-7 text-ink"><strong>{L("Foreign body in the ear, nose or throat:", "कान, नाक या गले में कुछ फँस जाए:")}</strong> {L("please do not try to remove it at home. Come to the hospital for emergency ENT care, or call first. If breathing is affected, call 112 at once.", "उसे घर पर निकालने की कोशिश न करें। इमरजेंसी ईएनटी देखभाल के लिए अस्पताल आएँ, या पहले कॉल करें। साँस लेने में दिक्कत हो तो तुरंत 112 पर कॉल करें।")}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {s.emergency.show_24x7 && <a href={`tel:${s.hospital.phone}`} className="btn-pill primary"><Phone className="size-4" aria-hidden />{L("Call the hospital", "अस्पताल को कॉल करें")}</a>}
            <a href="tel:112" className="btn-pill border border-alert text-alert hover:bg-alert hover:text-white">{L("Call 112", "112 पर कॉल करें")}</a>
          </div>
        </section>

        <div className="mt-12"><Section id="visit" title={L("Your visit, step by step", "आपकी विज़िट, क्रम से")}>
          <ol className="relative space-y-7 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-[2px] before:bg-lavender-2">
            {steps.map((c, k) => (
              <li key={c.id} id={c.id} className="relative flex scroll-mt-32 gap-4">
                <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-teal-deep text-white ring-4 ring-white"><c.icon className="size-5" aria-hidden /></span>
                <div className="min-w-0 flex-1 pt-1.5">
                  <h3 className="text-[17px] font-bold text-navy"><span className="mr-2 text-teal-strong">{k + 1}.</span>{c.title}</h3>
                  <div className="mt-2"><Bullets items={c.items} /></div>
                </div>
              </li>
            ))}
          </ol>
        </Section></div>

        <Section id="support" title={L("Pharmacy, ambulance & accessibility", "दवा, एम्बुलेंस और सुगम्यता")}>
          <div className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-lavender-2 md:grid-cols-3">
            {support.map((c) => (
              <article key={c.id} id={c.id} className="scroll-mt-32 bg-white p-5">
                <c.icon className="size-6 text-teal-strong" aria-hidden />
                <h3 className="mt-2 text-[16.5px] font-bold text-navy">{c.title}</h3>
                <ul className="mt-2 space-y-2 text-[14.5px] leading-6">{c.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </article>
            ))}
          </div>
        </Section>

        <Section id="at-the-hospital" title={L("Finding your way", "रास्ता और ज़रूरी जानकारी")} intro={<p className="text-[15px]">{L("From the information boards at the hospital entrance and reception.", "अस्पताल के गेट और रिसेप्शन पर लगे बोर्ड के हिसाब से।")}</p>}>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><h3 className="flex items-center gap-2 text-[16.5px] font-bold text-navy"><MapPinned className="size-5 text-teal-strong" aria-hidden />{L("Ground floor (OPD building)", "ग्राउंड फ़्लोर (ओपीडी भवन)")}</h3><div className="mt-3"><Bullets items={GROUND_FLOOR.map(tx)} /></div></div>
            <div className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><h3 className="flex items-center gap-2 text-[16.5px] font-bold text-navy"><Info className="size-5 text-teal-strong" aria-hidden />{L("Good to know", "ध्यान दें")}</h3><div className="mt-3"><Bullets items={VISIT_NOTES.map(tx)} /></div></div>
          </div>
        </Section>

        <Section id="rights" title={L("Rights and responsibilities", "अधिकार और ज़िम्मेदारियाँ")} intro={<p className="text-[15px]">{L("As displayed by the hospital for patients and their families.", "अस्पताल ने मरीज़ों और उनके परिवार के लिए लगाए हैं।")}</p>}>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><h3 className="flex items-center gap-2 text-[16.5px] font-bold text-navy"><Scale className="size-5 text-teal-strong" aria-hidden />{L("Your rights", "आपके अधिकार")}</h3><div className="mt-3"><Bullets items={PATIENT_RIGHTS.map(tx)} /></div></div>
            <div className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><h3 className="flex items-center gap-2 text-[16.5px] font-bold text-navy"><HandHeart className="size-5 text-teal-strong" aria-hidden />{L("Your responsibilities", "आपकी ज़िम्मेदारियाँ")}</h3><div className="mt-3"><Bullets items={PATIENT_RESPONSIBILITIES.map(tx)} /></div></div>
          </div>
        </Section>

        <FaqSection faqs={faqs} lang={lang} title={L("Visit FAQs", "विज़िट से जुड़े सवाल")} more={{ href: h("/faqs/"), label: L("All FAQs", "सभी सवाल") }} />
      </ContentShell>
      <CtaBand lang={lang} title={L("Ready to book your visit?", "विज़िट बुक करने के लिए तैयार?")} body={L("Request an appointment online; reception will contact you to confirm the time.", "ऑनलाइन अपॉइंटमेंट माँगें; समय पक्का करने के लिए रिसेप्शन आपसे संपर्क करेगा।")} bookHref={h("/book-appointment/?from=patient-info")} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
