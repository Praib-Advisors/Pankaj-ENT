import Image from "@/components/ui/photo";
import type { Metadata } from "next";
import { Phone, BadgeCheck, Wallet, Hospital, IdCard } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner, SectionHeading } from "@/components/site/blocks";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/ayushman-bharat/",
    title: lang === "hi" ? "आयुष्मान कार्ड स्वीकार — पंकज ईएनटी अस्पताल" : "Ayushman Card Accepted | Ayushman Bharat (PM-JAY) ENT Treatment",
    description: lang === "hi" ? "पंकज ईएनटी अस्पताल, लखनऊ में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है — पात्र लाभार्थियों के लिए कैशलेस ईएनटी इलाज।" : "Pankaj ENT Hospital, Lucknow accepts Ayushman Bharat (PM-JAY) cards: cashless ENT treatment for eligible beneficiaries.",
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
    { icon: Wallet, title: L("Cashless treatment", "कैशलेस इलाज"), text: L("For ENT procedures covered under the scheme, for eligible Ayushman card holders.", "योजना में आने वाले ईएनटी इलाज, पात्र आयुष्मान कार्ड वालों के लिए।") },
    { icon: Hospital, title: L("Admission & surgery", "भर्ती और सर्जरी"), text: L("Operation theatre and ward care at the hospital for Ayushman Bharat patients.", "आयुष्मान भारत मरीज़ों के लिए अस्पताल में ऑपरेशन थिएटर और वार्ड की सुविधा।") },
    { icon: BadgeCheck, title: L("Card verification at the hospital", "अस्पताल में कार्ड वेरिफिकेशन"), text: L("Your Ayushman card is verified at the hospital before treatment.", "इलाज से पहले अस्पताल में आपके आयुष्मान कार्ड का वेरिफिकेशन होता है।") },
  ];
  const docs = [
    L("Ayushman Bharat card (PM-JAY card / e-card)", "आयुष्मान भारत कार्ड (PM-JAY कार्ड / ई-कार्ड)"),
    L("Aadhaar card of the patient", "मरीज़ का आधार कार्ड"),
    L("Ration card or family ID", "राशन कार्ड या परिवार पहचान पत्र"),
  ];

  const logo = (
    <div className="mx-auto grid size-56 place-items-center rounded-full bg-white p-3 shadow-[0_24px_50px_-22px_rgb(247_148_29/0.75)] ring-8 ring-[#f7941d]/15 lg:size-[290px]">
      <Image src="/media/brand/ayushman-pmjay.webp" alt={L("Ayushman Bharat PM-JAY logo", "आयुष्मान भारत PM-JAY लोगो")} width={474} height={470} unoptimized priority className="h-auto w-full rounded-full" />
    </div>
  );

  return (
    <>
      <PageBanner art={logo} {...pageBanner("ayushman", lang, s.hospital)} title={L("Ayushman Card Accepted", "आयुष्मान कार्ड स्वीकार")} subtitle={L("Pankaj ENT Hospital accepts Ayushman Bharat (PM-JAY) cards. Eligible beneficiaries receive cashless treatment for ENT procedures covered under the scheme.", "पंकज ईएनटी अस्पताल में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है। पात्र लाभार्थियों को योजना में शामिल ईएनटी प्रक्रियाओं का कैशलेस इलाज मिलता है।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: t.nav.ayushman }]} />

      {/* What patients get */}
      <section className="container-x mt-14" aria-labelledby="offer-h">
        <SectionHeading id="offer-h" eyebrow={L("For Ayushman card holders", "आयुष्मान कार्ड धारकों के लिए")} title={L("What You Get at Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल में आपको क्या मिलता है")} />
        <ul className="mt-10 grid gap-5 lg:grid-cols-3">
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
          <h2 className="mt-3 text-[22px] font-semibold text-ink">{L("Documents required", "ज़रूरी दस्तावेज़")}</h2>
          <ul className="tick-list mt-4 space-y-2.5 text-[15.5px]">{docs.map((d) => <li key={d}>{d}</li>)}</ul>
          <a href={`tel:${hp.phone}`} className="btn-pill primary mt-6"><Phone className="size-4" aria-hidden />{hp.phoneDisplay}</a>
        </div>
        <EnquiryForm lang={lang} type="ayushman" title={L("Ayushman Bharat enquiry", "आयुष्मान भारत पूछताछ")} />
      </section>
    </>
  );
}
