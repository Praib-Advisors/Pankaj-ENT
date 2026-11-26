import Image from "next/image";
import type { Metadata } from "next";
import { Phone } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner, Notice } from "@/components/site/blocks";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/ayushman-bharat/", title: lang === "hi" ? "आयुष्मान भारत (PM-JAY) मार्गदर्शन" : "Ayushman Bharat (PM-JAY) Guidance", description: "Guidance for Ayushman Bharat PM-JAY beneficiaries at Pankaj ENT Hospital, Lucknow. Empanelment and package coverage are subject to verification." });
}

export default async function Ayushman({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, t, h, L } = await pageCtx(lang);
  return (
    <>
      <PageBanner title={t.nav.ayushman} subtitle={L("Guidance for PM-JAY beneficiaries", "PM-JAY लाभार्थियों हेतु मार्गदर्शन")} image="/media/hospital-exterior-dusk.webp" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: t.nav.ayushman }]} />
      <section className="container-x mt-12 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Image src="/media/brand/ayushman-pmjay.webp" alt="Ayushman Bharat PM-JAY logo" width={160} height={80} unoptimized className="h-20 w-auto" />
          <Notice tone="warn" className="mt-6">{L("The hospital's current PM-JAY empanelment status and the treatment packages it covers are being confirmed. This page does not promise free treatment or eligibility. Eligibility is determined by the scheme (beneficiary verification) and the hospital's empanelled packages.", "अस्पताल की वर्तमान PM-JAY सूचीकरण स्थिति व शामिल पैकेज की पुष्टि की जा रही है। यह पृष्ठ निःशुल्क उपचार या पात्रता का वादा नहीं करता। पात्रता योजना (लाभार्थी सत्यापन) और अस्पताल के सूचीबद्ध पैकेज पर निर्भर है।")}</Notice>
          <h2 className="mt-8 text-[24px] font-semibold text-ink">{L("What you should do", "आपको क्या करना है")}</h2>
          <ol className="mt-4 space-y-3">
            {[L("Check your eligibility on the official PM-JAY portal or at an Ayushman Mitra / Common Service Centre.", "आधिकारिक PM-JAY पोर्टल या आयुष्मान मित्र / CSC पर पात्रता जाँचें।"), L("Call the hospital before planning treatment, so the desk can confirm whether your treatment is covered here.", "उपचार की योजना से पहले अस्पताल को कॉल करें ताकि डेस्क पुष्टि कर सके कि आपका उपचार यहाँ कवर है या नहीं।"), L("Bring your Ayushman card (or PM-JAY ID), Aadhaar card and ration card/family ID.", "आयुष्मान कार्ड (या PM-JAY आईडी), आधार कार्ड और राशन/परिवार कार्ड साथ लाएँ।"), L("Beneficiary identity is verified at the hospital before any package is booked.", "किसी भी पैकेज से पहले अस्पताल में लाभार्थी पहचान का सत्यापन होता है।")].map((x, i) => <li key={x} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal text-[14px] font-semibold text-white">{i + 1}</span><span className="pt-1 text-[15.5px] leading-7">{x}</span></li>)}
          </ol>
          <a href={`tel:${s.hospital.phone}`} className="btn-pill primary mt-8"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a>
        </div>
        <EnquiryForm lang={lang} type="ayushman" title={L("Ayushman Bharat enquiry", "आयुष्मान भारत पूछताछ")} />
      </section>
    </>
  );
}
