import type { Metadata } from "next";
import { FileText, Phone, ShieldAlert } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getInsurers, getFaqs } from "@/lib/server/content";
import { PageBanner, SectionHeading, Notice } from "@/components/site/blocks";
import { InsuranceDirectory } from "@/components/features/insurance-directory";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";
import { TPA_BOARD } from "@/content/hospital-boards";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/insurance-tpa/", title: lang === "hi" ? "बीमा एवं टीपीए" : "Insurance, TPA & Cashless Treatment", description: "Cashless and reimbursement guidance, document checklist and insurance desk contact at Pankaj ENT Hospital, Lucknow. Eligibility is confirmed by your insurer or TPA." });
}

export default async function Insurance({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L, hi } = await pageCtx(lang);
  const [insurers, faqs] = await Promise.all([getInsurers(db), getFaqs(db, "insurance")]);
  return (
    <>
      <PageBanner title={t.nav.insurance} subtitle={L("Cashless and reimbursement guidance from our insurance desk.", "हमारी बीमा डेस्क से कैशलेस व प्रतिपूर्ति मार्गदर्शन।")} image="/media/photo-reception.webp" imageAlt={L("Reception desk of Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का रिसेप्शन")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: t.nav.insurance }]} />
      <div className="container-x mt-12">
        <Notice tone="warn"><strong>{L("Important:", "महत्वपूर्ण:")}</strong> {L("The insurance desk is a facilitator. Approval, eligibility and the amount covered are decided by your insurer or TPA, and a request can be declined or partially approved. Please check before planned treatment.", "बीमा डेस्क केवल सहायक है। स्वीकृति, पात्रता और कवर राशि आपकी बीमा कंपनी/टीपीए तय करती है; अनुरोध अस्वीकार या आंशिक रूप से स्वीकृत हो सकता है।")}</Notice>
      </div>
      <section className="container-x mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading align="left" eyebrow={L("Cashless", "कैशलेस")} title={L("How cashless treatment works", "कैशलेस उपचार कैसे होता है")} />
          <ol className="mt-6 space-y-4">
            {[
              [L("Contact the desk", "डेस्क से संपर्क"), L("Share your policy/TPA card and photo ID before planned treatment.", "योजनाबद्ध उपचार से पहले पॉलिसी/टीपीए कार्ड व फोटो आईडी दें।")],
              [L("Pre-authorisation", "प्री-ऑथराइज़ेशन"), L("The hospital sends the doctor's advice and estimate to your insurer/TPA.", "अस्पताल डॉक्टर की सलाह व अनुमान आपकी बीमा कंपनी/टीपीए को भेजता है।")],
              [L("Approval", "स्वीकृति"), L("The insurer/TPA approves, partly approves or declines the request.", "बीमा कंपनी/टीपीए अनुरोध स्वीकृत, आंशिक स्वीकृत या अस्वीकार करती है।")],
              [L("Treatment & final settlement", "उपचार व अंतिम निपटान"), L("Approved amounts are settled with the hospital; non-covered amounts are payable by you.", "स्वीकृत राशि अस्पताल से निपटाई जाती है; शेष राशि आप देते हैं।")],
            ].map(([a, b], i) => <li key={a} className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-teal font-semibold text-white">{i + 1}</span><div className="card flex-1 p-4"><h3 className="font-semibold text-ink">{a}</h3><p className="mt-1 text-[15px] leading-6">{b}</p></div></li>)}
          </ol>
          <h3 className="mt-10 text-[22px] font-semibold text-ink">{L("Reimbursement", "प्रतिपूर्ति")}</h3>
          <p className="mt-2 text-[15.5px] leading-7">{L("If cashless is not available, you pay the hospital and claim reimbursement from your insurer with the original bills, discharge summary and reports, as per your policy.", "कैशलेस न होने पर आप अस्पताल को भुगतान करते हैं और मूल बिल, डिस्चार्ज सारांश व रिपोर्ट के साथ बीमा कंपनी से दावा करते हैं।")}</p>
        </div>
        <div>
          <div className="card p-6">
            <FileText className="size-9 text-teal-strong" aria-hidden />
            <h2 className="mt-3 text-[22px] font-semibold text-ink">{L("Document checklist", "दस्तावेज़ सूची")}</h2>
            <ul className="tick-list mt-4 space-y-2 text-[15.5px]">
              {[L("Insurance/TPA card and policy number", "बीमा/टीपीए कार्ड और पॉलिसी नंबर"), L("Photo ID of patient (and policy holder, if different)", "मरीज़ (व पॉलिसी धारक) का फोटो आईडी"), L("Doctor's advice and relevant reports", "डॉक्टर की सलाह व संबंधित रिपोर्ट"), L("Employee ID for corporate policies", "कॉर्पोरेट पॉलिसी हेतु कर्मचारी आईडी"), L("Previous claim details, if any", "पिछले दावे का विवरण, यदि हो")].map((x) => <li key={x}>{x}</li>)}
            </ul>
            <a href={`tel:${s.hospital.phone}`} className="btn-pill primary mt-6"><Phone className="size-4" aria-hidden />{L("Insurance desk", "बीमा डेस्क")}: {s.hospital.phoneDisplay}</a>
          </div>
          <div className="mt-6"><EnquiryForm lang={lang} type="insurance" insurers={insurers.map((i) => i.name)} title={L("Insurance eligibility enquiry", "बीमा पात्रता पूछताछ")} /></div>
        </div>
      </section>
      <section className="container-x mt-16" aria-labelledby="dir-h">
        <SectionHeading id="dir-h" eyebrow={L("Directory", "सूची")} title={L("Insurers & TPAs", "बीमा कंपनियाँ एवं टीपीए")} body={L("Text list maintained by hospital staff. For reference only — verify with your insurer/TPA and our desk.", "अस्पताल स्टाफ़ द्वारा अद्यतन सूची। केवल संदर्भ हेतु — बीमा कंपनी/टीपीए व डेस्क से पुष्टि करें।")} />
        <div className="mt-8">
          {insurers.length ? <InsuranceDirectory items={insurers} hi={hi} /> : (
            <div className="card p-6 md:p-8">
              <h3 className="text-[19px] font-semibold text-ink">{L("Listed on the hospital's TPA board", "अस्पताल के टीपीए बोर्ड पर सूचीबद्ध")}</h3>
              <ul className="mt-5 grid gap-x-6 gap-y-2.5 text-[15px] text-ink sm:grid-cols-2 lg:grid-cols-3">
                {TPA_BOARD.map((n) => <li key={n} className="flex items-start gap-2.5 rounded-[8px] bg-page px-3 py-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden />{n}</li>)}
              </ul>
              <p className="mt-5 flex gap-2.5 text-[14px] leading-6 text-body"><ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#8a5a00]" aria-hidden />{L("Empanelments change from time to time. Please confirm that your insurer or TPA is currently accepted, and whether cashless treatment applies, with the insurance desk before planned treatment.", "सूचीकरण समय-समय पर बदलता है। योजनाबद्ध उपचार से पहले बीमा डेस्क से पुष्टि करें कि आपकी बीमा कंपनी/टीपीए वर्तमान में स्वीकार्य है और कैशलेस सुविधा लागू है या नहीं।")}</p>
            </div>
          )}
        </div>
      </section>
      {faqs.length > 0 && (
        <section className="container-x mt-16"><div className="mx-auto max-w-3xl space-y-3">{faqs.map((f) => <details key={f.id} className="group rounded-[12px] bg-white shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-ink">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy group-open:rotate-45" aria-hidden>+</span></summary><p className="px-5 pb-5 leading-7">{pick(f, "answer", lang)}</p></details>)}</div></section>
      )}
    </>
  );
}
