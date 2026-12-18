import type { Metadata } from "next";
import { Phone, ShieldAlert } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getInsurers, getFaqs } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { ContentShell, Section, Prose, Bullets, ActionCard, LinkList, CtaBand } from "@/components/site/page-kit";
import { FaqSection } from "@/components/site/faq-section";
import { InsurancePanel } from "@/components/site/insurance";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";
import { TPA_BOARD } from "@/content/hospital-boards";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/insurance-tpa/", title: lang === "hi" ? "बीमा और टीपीए" : "Insurance, TPA & Cashless Treatment", description: "Cashless and reimbursement guidance, document checklist and insurance desk contact at Pankaj ENT Hospital, Lucknow. Eligibility is confirmed by your insurer or TPA." });
}

export default async function Insurance({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [insurers, faqs] = await Promise.all([getInsurers(db), getFaqs(db, "insurance")]);
  const steps: [string, string][] = [
    [L("Contact the desk", "डेस्क से संपर्क"), L("Share your policy/TPA card and photo ID before planned treatment.", "पहले से तय इलाज से पहले पॉलिसी/TPA कार्ड और फोटो ID दें।")],
    [L("Pre-authorisation", "प्री-ऑथराइज़ेशन"), L("The hospital sends the doctor's advice and estimate to your insurer/TPA.", "अस्पताल डॉक्टर की सलाह और अनुमान आपकी बीमा कंपनी/टीपीए को भेजता है।")],
    [L("Approval", "मंज़ूरी"), L("The insurer/TPA approves, partly approves or declines the request.", "बीमा कंपनी/टीपीए रिक्वेस्ट मंज़ूर, कुछ हिस्सा मंज़ूर या नामंज़ूर करती है।")],
    [L("Treatment & final settlement", "इलाज और आख़िरी हिसाब"), L("Approved amounts are settled with the hospital; non-covered amounts are payable by you.", "मंज़ूर हुई रकम बीमा से अस्पताल को मिलती है; बाकी रकम आप देते हैं।")],
  ];
  const docs = [L("Insurance/TPA card and policy number", "बीमा/टीपीए कार्ड और पॉलिसी नंबर"), L("Photo ID of patient (and policy holder, if different)", "मरीज़ (और पॉलिसी धारक) का फोटो आईडी"), L("Doctor's advice and relevant reports", "डॉक्टर की सलाह और संबंधित रिपोर्ट"), L("Employee ID for corporate policies", "कॉर्पोरेट पॉलिसी के लिए कर्मचारी आईडी"), L("Previous claim details, if any", "पिछले क्लेम की जानकारी, अगर हो")];
  const toc = [
    ...(insurers.length ? [{ id: "panel", label: L("Insurance panel", "बीमा पैनल") }] : []),
    { id: "cashless", label: L("How cashless works", "कैशलेस कैसे होता है") },
    { id: "reimbursement", label: L("Reimbursement", "रीइम्बर्समेंट") },
    { id: "documents", label: L("Documents", "दस्तावेज़") },
    { id: "directory", label: L("Insurers & TPAs", "बीमा कंपनियाँ और टीपीए") },
    { id: "enquiry", label: L("Eligibility enquiry", "पात्रता पूछताछ") },
    ...(faqs.length ? [{ id: "faq", label: L("FAQs", "आम सवाल") }] : []),
  ];
  return (
    <>
      <PageBanner title={t.nav.insurance} subtitle={L("Cashless and reimbursement guidance from our insurance desk. Eligibility and coverage are confirmed by your insurer or TPA.", "हमारी बीमा डेस्क से कैशलेस और रीइम्बर्समेंट मार्गदर्शन। पात्रता और कवरेज आपकी बीमा कंपनी या टीपीए तय करती है।")} image="/media/photo-tpa-desk.webp" imageAlt={L("The TPA empanelled list displayed at the hospital", "अस्पताल में लगी TPA पैनल सूची")}
        actions={[{ label: L("Call the insurance desk", "बीमा डेस्क को कॉल करें"), href: `tel:${s.hospital.phone}`, icon: <Phone aria-hidden /> }, { label: L("Send an enquiry", "पूछताछ भेजें"), href: "#enquiry", tone: "outline" }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Patient Services", "मरीज़ सेवाएँ") }, { label: t.nav.insurance }]} />
      <ContentShell toc={toc} tocLabel={L("On this page", "इस पेज पर")} rail={<>
        <ActionCard lang={lang} title={L("Insurance desk", "बीमा डेस्क")} body={L("Call before planned treatment to check cashless eligibility.", "पहले से तय इलाज से पहले कैशलेस पात्रता जानने के लिए कॉल करें।")} bookHref={h("/book-appointment/?from=insurance")} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
        <LinkList title={L("Related", "संबंधित")} links={[{ label: t.nav.ayushman, href: h("/ayushman-bharat/") }, { label: t.nav.patientInfo, href: h("/patient-information/") }, { label: t.nav.faqs, href: h("/faqs/#insurance") }]} />
      </>}>
        {insurers.length > 0 && <section id="panel" className="mb-12 scroll-mt-32"><InsurancePanel lang={lang} items={insurers} headingId="panel-h" /></section>}
        <Section id="cashless" title={L("How cashless treatment works", "कैशलेस इलाज कैसे होता है")}>
          <ol className="relative space-y-6 before:absolute before:bottom-3 before:left-[17px] before:top-3 before:w-[2px] before:bg-lavender-2">
            {steps.map(([a, b], k) => <li key={a} className="relative flex gap-4"><span className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full bg-teal-deep text-[15px] font-bold text-white ring-4 ring-white">{k + 1}</span><div className="pt-1"><h3 className="text-[16.5px] font-bold text-navy">{a}</h3><p className="mt-1 text-[15px] leading-7">{b}</p></div></li>)}
          </ol>
        </Section>
        <Section id="reimbursement" title={L("Reimbursement", "रीइम्बर्समेंट")}><Prose paragraphs={[L("If cashless is not available, you pay the hospital and claim reimbursement from your insurer with the original bills, discharge summary and reports, as per your policy.", "कैशलेस न होने पर आप अस्पताल को पेमेंट करते हैं और मूल बिल, डिस्चार्ज समरी और रिपोर्ट के साथ बीमा कंपनी से क्लेम करते हैं।")]} /></Section>
        <Section id="documents" title={L("Document checklist", "दस्तावेज़ सूची")} tone="tint"><Bullets items={docs} cols /></Section>
        <Section id="directory" title={L("Listed on the hospital's TPA board", "अस्पताल के TPA बोर्ड पर लिखी कंपनियाँ")} intro={<p className="text-[15px]">{L("For reference only — verify with your insurer/TPA and our desk.", "सिर्फ़ जानकारी के लिए — बीमा कंपनी/टीपीए और डेस्क से कन्फ़र्म करें।")}</p>}>
          <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-lavender-2 text-[14.5px] sm:grid-cols-2 lg:grid-cols-3">{TPA_BOARD.map((n) => <li key={n} className="bg-white px-4 py-3 font-medium text-navy">{n}</li>)}</ul>
          <p className="mt-4 flex gap-2.5 text-[14px] leading-6"><ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#8a5a00]" aria-hidden />{L("Empanelments change from time to time. Please confirm that your insurer or TPA is currently accepted, and whether cashless treatment applies, with the insurance desk before planned treatment.", "यह सूची समय-समय पर बदलती है। इलाज से पहले इंश्योरेंस डेस्क से पूछ लें कि आपकी बीमा कंपनी/TPA अभी चलती है और कैशलेस मिलेगा या नहीं।")}</p>
        </Section>
        <section id="enquiry" className="mt-12 scroll-mt-32"><EnquiryForm lang={lang} type="insurance" insurers={insurers.map((x) => x.name)} title={L("Insurance eligibility enquiry", "बीमा पात्रता पूछताछ")} /></section>
        <FaqSection faqs={faqs} lang={lang} title={L("Insurance FAQs", "बीमा से जुड़े सवाल")} />
      </ContentShell>
      <CtaBand lang={lang} title={L("Planning treatment with insurance?", "बीमा से इलाज की योजना है?")} body={L("Book a consultation first; the insurance desk will guide you through pre-authorisation.", "पहले परामर्श बुक करें; बीमा डेस्क प्री-ऑथराइज़ेशन में आपकी मदद करेगी।")} bookHref={h("/book-appointment/?from=insurance")} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
