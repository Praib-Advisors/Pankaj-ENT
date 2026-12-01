import Image from "next/image";
import type { Metadata } from "next";
import { Phone, BadgeCheck, Wallet, Hospital, IdCard, MessageSquareText, CircleCheck } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner, SectionHeading } from "@/components/site/blocks";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/ayushman-bharat/",
    title: lang === "hi" ? "आयुष्मान कार्ड स्वीकार — पंकज ईएनटी अस्पताल" : "Ayushman Card Accepted | Ayushman Bharat (PM-JAY) ENT Treatment",
    description: lang === "hi" ? "पंकज ईएनटी अस्पताल, लखनऊ में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है — पात्र लाभार्थियों हेतु कैशलेस ईएनटी उपचार।" : "Pankaj ENT Hospital, Lucknow accepts Ayushman Bharat (PM-JAY) cards: cashless ENT treatment for eligible beneficiaries.",
  });
}

/**
 * Ayushman Bharat (PM-JAY). The hospital accepts Ayushman cards (hospital notice board "For Ayushman Bharat Patient";
 * confirmed by the client, Dec 2026). The page states this plainly, without advisory steps.
 */
export default async function Ayushman({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, t, h, L } = await pageCtx(lang);
  const hp = s.hospital;

  const offers = [
    { icon: Wallet, title: L("Cashless treatment", "कैशलेस उपचार"), text: L("For ENT procedures covered under the scheme, for eligible Ayushman card holders.", "पात्र आयुष्मान कार्ड धारकों हेतु योजना में शामिल ईएनटी प्रक्रियाओं का।") },
    { icon: Hospital, title: L("Admission & surgery", "भर्ती एवं सर्जरी"), text: L("Operation theatre and ward care at the hospital for Ayushman Bharat patients.", "आयुष्मान भारत मरीज़ों हेतु अस्पताल में ऑपरेशन थिएटर और वार्ड की सुविधा।") },
    { icon: BadgeCheck, title: L("Card verification at the hospital", "अस्पताल में कार्ड सत्यापन"), text: L("Your Ayushman card is verified at the hospital before treatment.", "उपचार से पहले अस्पताल में आपके आयुष्मान कार्ड का सत्यापन होता है।") },
  ];
  const docs = [
    L("Ayushman Bharat card (PM-JAY card / e-card)", "आयुष्मान भारत कार्ड (PM-JAY कार्ड / ई-कार्ड)"),
    L("Aadhaar card of the patient", "मरीज़ का आधार कार्ड"),
    L("Ration card or family ID", "राशन कार्ड या परिवार पहचान पत्र"),
  ];

  return (
    <>
      <PageBanner title={L("Ayushman Card Accepted", "आयुष्मान कार्ड स्वीकार")} subtitle={L("Ayushman Bharat – Pradhan Mantri Jan Arogya Yojana (PM-JAY)", "आयुष्मान भारत – प्रधानमंत्री जन आरोग्य योजना (PM-JAY)")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: t.nav.ayushman }]} />

      {/* Highlight panel in scheme colours */}
      <section className="container-x mt-8" aria-labelledby="pmjay-h">
        <div className="relative overflow-hidden rounded-[var(--radius-panel)] border-2 border-[#f2c48d] bg-gradient-to-br from-[#fff4e6] via-white to-[#e8f7ee] p-6 shadow-[var(--shadow-card)] md:p-10">
          <span className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[#f7941d]/10" aria-hidden />
          <span className="pointer-events-none absolute -bottom-20 -left-10 size-64 rounded-full bg-[#2e9e4f]/10" aria-hidden />
          <div className="relative grid items-center gap-8 lg:grid-cols-[auto_1fr]">
            <div className="mx-auto grid size-40 place-items-center rounded-[24px] bg-white p-4 shadow-[0_14px_30px_-14px_rgb(247_148_29/0.6)] ring-2 ring-[#f7941d]/30 lg:size-48">
              <Image src="/media/brand/ayushman-pmjay.webp" alt="Ayushman Bharat PM-JAY logo" width={180} height={90} unoptimized className="h-auto w-full" />
            </div>
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#2e9e4f] px-4 py-1.5 text-[15px] font-bold text-white shadow-[0_8px_18px_-8px_rgb(46_158_79/0.8)]"><CircleCheck className="size-5" aria-hidden />{L("Ayushman Card Accepted", "आयुष्मान कार्ड स्वीकार किया जाता है")}</span>
              <h2 id="pmjay-h" className="mt-4 text-balance text-[clamp(1.6rem,1.2rem+1.6vw,2.4rem)] font-semibold leading-tight text-ink">{L("Cashless ENT treatment for Ayushman Bharat card holders", "आयुष्मान भारत कार्ड धारकों हेतु कैशलेस ईएनटी उपचार")}</h2>
              <p className="mt-3 max-w-2xl text-[16.5px] leading-7">{L("Pankaj ENT Hospital accepts Ayushman Bharat (PM-JAY) cards. Eligible beneficiaries receive cashless treatment for ENT procedures covered under the scheme, with cover of up to ₹5 lakh per family per year as set by the scheme.", "पंकज ईएनटी अस्पताल में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है। पात्र लाभार्थियों को योजना में शामिल ईएनटी प्रक्रियाओं का कैशलेस उपचार मिलता है, योजना के अनुसार प्रति परिवार प्रति वर्ष ₹5 लाख तक के कवर के साथ।")}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={`tel:${hp.phone}`} className="btn-pill primary h-[52px] px-6 text-[16px]"><Phone className="size-5" aria-hidden />{L("Call", "कॉल करें")} {hp.phoneDisplay}</a>
                <a href={`https://wa.me/${hp.whatsapp}?text=${encodeURIComponent(L("Hello, I have an Ayushman Bharat card and would like ENT treatment at Pankaj ENT Hospital.", "नमस्ते, मेरे पास आयुष्मान भारत कार्ड है और मैं पंकज ईएनटी अस्पताल में ईएनटी उपचार कराना चाहता/चाहती हूँ।"))}`} target="_blank" rel="noopener noreferrer" className="btn-pill h-[52px] bg-whatsapp px-6 text-[16px] text-white"><WhatsAppIcon className="size-5" />WhatsApp</a>
                <a href="#ayushman-enquiry" className="btn-pill outline h-[52px] px-6 text-[16px]"><MessageSquareText className="size-5" aria-hidden />{L("Send enquiry", "पूछताछ भेजें")}</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What patients get */}
      <section className="container-x mt-14" aria-labelledby="offer-h">
        <SectionHeading id="offer-h" eyebrow={L("For Ayushman card holders", "आयुष्मान कार्ड धारकों के लिए")} title={L("What You Get at Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल में आपको क्या मिलता है")} />
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {offers.map((x) => (
            <li key={x.title} className="reveal rounded-[16px] border border-lavender bg-white p-6 shadow-sm">
              <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-[#f7941d] to-[#2e9e4f] text-white"><x.icon className="size-6" aria-hidden /></span>
              <h3 className="mt-4 text-[18px] font-semibold text-ink">{x.title}</h3>
              <p className="mt-2 text-[15px] leading-6">{x.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Documents + enquiry */}
      <section id="ayushman-enquiry" className="container-x mt-14 scroll-mt-28 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card self-start p-6 md:p-8">
          <IdCard className="size-9 text-[#2e9e4f]" aria-hidden />
          <h2 className="mt-3 text-[22px] font-semibold text-ink">{L("Documents required", "आवश्यक दस्तावेज़")}</h2>
          <ul className="tick-list mt-4 space-y-2.5 text-[15.5px]">{docs.map((d) => <li key={d}>{d}</li>)}</ul>
          <a href={`tel:${hp.phone}`} className="btn-pill primary mt-6"><Phone className="size-4" aria-hidden />{hp.phoneDisplay}</a>
        </div>
        <EnquiryForm lang={lang} type="ayushman" title={L("Ayushman Bharat enquiry", "आयुष्मान भारत पूछताछ")} />
      </section>
    </>
  );
}
