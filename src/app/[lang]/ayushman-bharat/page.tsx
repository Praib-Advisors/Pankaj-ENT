import Image from "@/components/ui/photo";
import type { Metadata } from "next";
import { Phone, BadgeCheck, Wallet, Hospital } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner } from "@/components/site/blocks";
import { ContentShell, Section, Bullets, ActionCard, LinkList, CtaBand } from "@/components/site/page-kit";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";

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

  return (
    <>
      <PageBanner title={L("Ayushman Card Accepted", "आयुष्मान कार्ड स्वीकार")} subtitle={L("Pankaj ENT Hospital accepts Ayushman Bharat (PM-JAY) cards. Eligible beneficiaries receive cashless treatment for ENT procedures covered under the scheme.", "पंकज ईएनटी अस्पताल में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है। पात्र लाभार्थियों को योजना में शामिल ईएनटी प्रक्रियाओं का कैशलेस इलाज मिलता है।")}
        actions={[{ label: L("Call the hospital", "अस्पताल को कॉल करें"), href: `tel:${hp.phone}`, icon: <Phone aria-hidden /> }, { label: L("Send an enquiry", "पूछताछ भेजें"), href: "#ayushman-enquiry", tone: "outline" }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Patient Services", "मरीज़ सेवाएँ") }, { label: t.nav.ayushman }]} />
      <ContentShell toc={[{ id: "offer", label: L("What you get", "क्या मिलता है") }, { id: "documents", label: L("Documents", "दस्तावेज़") }, { id: "ayushman-enquiry", label: L("Enquiry", "पूछताछ") }]} tocLabel={L("On this page", "इस पेज पर")} rail={<>
        <div className="grid place-items-center rounded-[var(--radius-panel)] border border-lavender-2 bg-white p-5"><Image src="/media/brand/ayushman-pmjay.webp" alt={L("Ayushman Bharat PM-JAY logo", "आयुष्मान भारत PM-JAY लोगो")} width={474} height={470} unoptimized className="h-auto w-40" /></div>
        <ActionCard lang={lang} title={L("Questions about your card?", "कार्ड को लेकर सवाल?")} body={L("Call the hospital or send an enquiry; the card is verified at the hospital before treatment.", "अस्पताल को कॉल करें या पूछताछ भेजें; इलाज से पहले अस्पताल में कार्ड का वेरिफिकेशन होता है।")} bookHref={h("/book-appointment/?from=ayushman")} phone={hp.phone} phoneDisplay={hp.phoneDisplay} />
        <LinkList title={L("Related", "संबंधित")} links={[{ label: t.nav.insurance, href: h("/insurance-tpa/") }, { label: t.nav.patientInfo, href: h("/patient-information/") }]} />
      </>}>
        <Section id="offer" title={L("What you get at Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल में आपको क्या मिलता है")}>
          <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-lavender-2 md:grid-cols-3">
            {offers.map((x) => <li key={x.title} className="bg-white p-5"><span className="grid size-10 place-items-center rounded-md bg-lavender text-teal-strong"><x.icon className="size-5" aria-hidden /></span><h3 className="mt-3 text-[16.5px] font-bold text-navy">{x.title}</h3><p className="mt-1.5 text-[14.5px] leading-6">{x.text}</p></li>)}
          </ul>
        </Section>
        <Section id="documents" title={L("Documents required", "ज़रूरी दस्तावेज़")} tone="tint"><Bullets items={docs} /></Section>
        <section id="ayushman-enquiry" className="mt-12 scroll-mt-32"><EnquiryForm lang={lang} type="ayushman" title={L("Ayushman Bharat enquiry", "आयुष्मान भारत पूछताछ")} /></section>
      </ContentShell>
      <CtaBand lang={lang} title={L("Book a consultation with your Ayushman card", "आयुष्मान कार्ड के साथ परामर्श बुक करें")} body={L("Bring your card and Aadhaar; it is verified at the hospital before treatment.", "अपना कार्ड और आधार साथ लाएँ; इलाज से पहले अस्पताल में वेरिफिकेशन होता है।")} bookHref={h("/book-appointment/?from=ayushman")} phone={hp.phone} phoneDisplay={hp.phoneDisplay} />
    </>
  );
}
