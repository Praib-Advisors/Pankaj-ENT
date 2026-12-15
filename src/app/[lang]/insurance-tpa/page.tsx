import type { Metadata } from "next";
import { FileText, Phone, ShieldAlert } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getInsurers, getFaqs } from "@/lib/server/content";
import { PageBanner, SectionHeading } from "@/components/site/blocks";
import { InsurancePanel } from "@/components/site/insurance";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";
import { TPA_BOARD } from "@/content/hospital-boards";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/insurance-tpa/", title: lang === "hi" ? "बीमा और टीपीए" : "Insurance, TPA & Cashless Treatment", description: "Cashless and reimbursement guidance, document checklist and insurance desk contact at Pankaj ENT Hospital, Lucknow. Eligibility is confirmed by your insurer or TPA." });
}

export default async function Insurance({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [insurers, faqs] = await Promise.all([getInsurers(db), getFaqs(db, "insurance")]);
  return (
    <>
      <PageBanner {...pageBanner("insurance", lang, s.hospital)} title={t.nav.insurance} subtitle={L("Cashless and reimbursement guidance from our insurance desk.", "हमारी बीमा डेस्क से कैशलेस और रीइम्बर्समेंट मार्गदर्शन।")} image="/media/photo-reception.webp" imageAlt={L("Reception desk of Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का रिसेप्शन")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: t.nav.insurance }]} />
      {insurers.length > 0 && (
        <section className="container-x mt-12" aria-labelledby="panel-h">
          <InsurancePanel lang={lang} items={insurers} headingId="panel-h" />
        </section>
      )}
      <section className="container-x mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading align="left" eyebrow={L("Cashless", "कैशलेस")} title={L("How cashless treatment works", "कैशलेस इलाज कैसे होता है")} />
          <ol className="mt-6 space-y-4">
            {[
              [L("Contact the desk", "डेस्क से संपर्क"), L("Share your policy/TPA card and photo ID before planned treatment.", "पहले से तय इलाज से पहले पॉलिसी/TPA कार्ड और फोटो ID दें।")],
              [L("Pre-authorisation", "प्री-ऑथराइज़ेशन"), L("The hospital sends the doctor's advice and estimate to your insurer/TPA.", "अस्पताल डॉक्टर की सलाह और अनुमान आपकी बीमा कंपनी/टीपीए को भेजता है।")],
              [L("Approval", "मंज़ूरी"), L("The insurer/TPA approves, partly approves or declines the request.", "बीमा कंपनी/टीपीए रिक्वेस्ट मंज़ूर, कुछ हिस्सा मंज़ूर या नामंज़ूर करती है।")],
              [L("Treatment & final settlement", "इलाज और आख़िरी हिसाब"), L("Approved amounts are settled with the hospital; non-covered amounts are payable by you.", "मंज़ूर हुई रकम बीमा से अस्पताल को मिलती है; बाकी रकम आप देते हैं।")],
            ].map(([a, b], i) => <li key={a} className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-teal font-semibold text-white">{i + 1}</span><div className="card flex-1 p-4"><h3 className="font-semibold text-ink">{a}</h3><p className="mt-1 text-[15px] leading-6">{b}</p></div></li>)}
          </ol>
          <h3 className="mt-10 text-[22px] font-semibold text-ink">{L("Reimbursement", "रीइम्बर्समेंट")}</h3>
          <p className="mt-2 text-[15.5px] leading-7">{L("If cashless is not available, you pay the hospital and claim reimbursement from your insurer with the original bills, discharge summary and reports, as per your policy.", "कैशलेस न होने पर आप अस्पताल को पेमेंट करते हैं और मूल बिल, डिस्चार्ज समरी और रिपोर्ट के साथ बीमा कंपनी से क्लेम करते हैं।")}</p>
        </div>
        <div>
          <div className="card p-6">
            <FileText className="size-9 text-teal-strong" aria-hidden />
            <h2 className="mt-3 text-[22px] font-semibold text-ink">{L("Document checklist", "दस्तावेज़ सूची")}</h2>
            <ul className="tick-list mt-4 space-y-2 text-[15.5px]">
              {[L("Insurance/TPA card and policy number", "बीमा/टीपीए कार्ड और पॉलिसी नंबर"), L("Photo ID of patient (and policy holder, if different)", "मरीज़ (और पॉलिसी धारक) का फोटो आईडी"), L("Doctor's advice and relevant reports", "डॉक्टर की सलाह और संबंधित रिपोर्ट"), L("Employee ID for corporate policies", "कॉर्पोरेट पॉलिसी के लिए कर्मचारी आईडी"), L("Previous claim details, if any", "पिछले क्लेम की जानकारी, अगर हो")].map((x) => <li key={x}>{x}</li>)}
            </ul>
            <a href={`tel:${s.hospital.phone}`} className="btn-pill primary mt-6"><Phone className="size-4" aria-hidden />{L("Insurance desk", "बीमा डेस्क")}: {s.hospital.phoneDisplay}</a>
          </div>
          <div className="mt-6"><EnquiryForm lang={lang} type="insurance" insurers={insurers.map((i) => i.name)} title={L("Insurance eligibility enquiry", "बीमा पात्रता पूछताछ")} /></div>
        </div>
      </section>
      <section className="container-x mt-16" aria-labelledby="dir-h">
        <SectionHeading id="dir-h" eyebrow={L("Directory", "सूची")} title={L("Insurers & TPAs", "बीमा कंपनियाँ और टीपीए")} body={L("For reference only — verify with your insurer/TPA and our desk.", "सिर्फ़ जानकारी के लिए — बीमा कंपनी/टीपीए और डेस्क से कन्फ़र्म करें।")} />
        <div className="card mt-8 p-6 md:p-8">
          <h3 className="text-[19px] font-semibold text-ink">{L("Listed on the hospital's TPA board", "अस्पताल के TPA बोर्ड पर लिखी कंपनियाँ")}</h3>
          <ul className="mt-5 grid gap-x-6 gap-y-2.5 text-[15px] text-ink sm:grid-cols-2 lg:grid-cols-3">
            {TPA_BOARD.map((n) => <li key={n} className="flex items-start gap-2.5 rounded-[8px] bg-page px-3 py-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden />{n}</li>)}
          </ul>
          <p className="mt-5 flex gap-2.5 text-[14px] leading-6 text-body"><ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#8a5a00]" aria-hidden />{L("Empanelments change from time to time. Please confirm that your insurer or TPA is currently accepted, and whether cashless treatment applies, with the insurance desk before planned treatment.", "यह सूची समय-समय पर बदलती है। इलाज से पहले इंश्योरेंस डेस्क से पूछ लें कि आपकी बीमा कंपनी/TPA अभी चलती है और कैशलेस मिलेगा या नहीं।")}</p>
        </div>
      </section>
      {faqs.length > 0 && (
        <section className="container-x mt-16"><div className="mx-auto max-w-3xl space-y-3">{faqs.map((f) => <details key={f.id} className="group rounded-[12px] bg-white shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-ink">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy group-open:rotate-45" aria-hidden>+</span></summary><p className="px-5 pb-5 leading-7">{pick(f, "answer", lang)}</p></details>)}</div></section>
      )}
    </>
  );
}
