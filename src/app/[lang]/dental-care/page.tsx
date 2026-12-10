import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, Mail, MapPin, Phone, ShieldCheck, UserRound, Building2, ClipboardList, Info } from "lucide-react";
import { ToothIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { whatsappUrl } from "@/lib/appointments";
import { PageBanner, JsonLd, SectionHeading } from "@/components/site/blocks";
import { DentalArt } from "@/components/site/banner-art";
import { FaqSection } from "@/components/site/faq-section";
import type { FaqRow } from "@/lib/server/content";
import { pageMetadata, siteUrl, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { DENTAL_SERVICES, DENTAL_FACILITIES, DENTAL_SPECIALIST, DENTAL_FAQS } from "@/content/dental";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/dental-care/", absolute: true,
    title: lang === "hi" ? "लखनऊ में दंत चिकित्सा एवं उपचार | पंकज ईएनटी अस्पताल" : "Dental Care & Treatment in Lucknow | Pankaj ENT Hospital",
    description: lang === "hi"
      ? "पंकज ईएनटी अस्पताल, लखनऊ में दंत परामर्श और मुख स्वास्थ्य सेवाएँ। उपलब्ध उपचारों और अपॉइंटमेंट के लिए हमारी टीम से संपर्क करें।"
      : "Explore dental consultation and oral healthcare services at Pankaj ENT Hospital, Lucknow. Contact our team for available treatments and appointments.",
  });
}

/**
 * Dental Care & Treatment. Only items the hospital has confirmed (src/content/dental.ts, `confirmed: true`) are shown;
 * until then each block says plainly that details are being confirmed and offers a way to ask.
 */
export default async function DentalCare({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, t, h, L, hi } = await pageCtx(lang);
  const hp = s.hospital;
  const base = await siteUrl();
  const services = DENTAL_SERVICES.filter((x) => x.confirmed);
  const facilities = DENTAL_FACILITIES.filter((x) => x.confirmed);
  const doctor = DENTAL_SPECIALIST;
  const faqs: FaqRow[] = DENTAL_FAQS.map((f, i) => ({ id: `dental-${i}`, category: "dental", treatment_id: null, question: f.q, question_hi: f.qHi, answer: f.a, answer_hi: f.aHi, keywords: "", sort_order: i }));
  const callback = h("/contact-us/?topic=callback");
  const wa = whatsappUrl(hp.whatsapp, hi ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे दंत चिकित्सा के बारे में जानकारी चाहिए।" : "Hello Pankaj ENT Hospital, I would like to ask about dental care.");
  const address = hi ? `${hp.addressLineHi}, ${hp.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hp.pincode}` : `${hp.addressLine}, ${hp.landmark}, ${hp.city}, ${hp.state} ${hp.pincode}`;
  const pending = (title: string, text: string, Icon: typeof Info) => (
    <div className="flex h-full flex-col items-start gap-3 rounded-[14px] border border-dashed border-teal/40 bg-white p-6">
      <span className="grid size-12 place-items-center rounded-full bg-teal/15 text-teal-strong"><Icon className="size-6" aria-hidden /></span>
      <h3 className="text-[18px] font-semibold text-ink">{title}</h3>
      <p className="text-[15px] leading-7">{text}</p>
      <a href={`tel:${hp.phone}`} className="mt-auto inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy"><Phone className="size-4" aria-hidden />{L("Call", "कॉल करें")} {hp.phoneDisplay}</a>
    </div>
  );

  return (
    <>
      <JsonLd data={[
        breadcrumbJsonLd(base, [{ name: "Home", path: h("/") }, { name: "Dental Care", path: h("/dental-care/") }]),
        { "@context": "https://schema.org", "@type": "MedicalWebPage", name: "Dental Care & Treatment", url: `${base}${h("/dental-care/")}`, inLanguage: hi ? "hi-IN" : "en-IN", specialty: "Dentistry", publisher: { "@id": `${base}/#hospital` } },
        faqJsonLd(faqs.map((f) => ({ question: hi ? f.question_hi! : f.question, answer: hi ? f.answer_hi! : f.answer }))),
      ]} />

      <PageBanner
        theme="teal" eyebrow={L("Dental Care & Treatment", "दंत चिकित्सा एवं उपचार")} icon={<ToothIcon />} art={<DentalArt lang={lang} />}
        title={L("Dental Care & Treatment in Lucknow", "लखनऊ में दंत चिकित्सा एवं उपचार")}
        subtitle={L("Dental consultation and oral healthcare at Pankaj ENT Hospital, Alambagh. Contact our team for the treatments currently available and to arrange an appointment.", "पंकज ईएनटी अस्पताल, आलमबाग में दंत परामर्श और मुख स्वास्थ्य सेवाएँ। उपलब्ध उपचारों और अपॉइंटमेंट के लिए हमारी टीम से संपर्क करें।")}
        actions={[
          { label: L("Book an Appointment", "अपॉइंटमेंट बुक करें"), href: callback, icon: <CalendarCheck aria-hidden /> },
          { label: L("Call Now", "अभी कॉल करें"), href: `tel:${hp.phone}`, icon: <Phone aria-hidden />, tone: "outline" },
        ]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Dental Care", "दंत चिकित्सा") }]}
      />

      {/* Department introduction */}
      <section className="container-x mt-12 grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start" aria-labelledby="dental-intro">
        <div className="reveal">
          <span className="eyebrow">{L("Dental Department", "दंत विभाग")}</span>
          <h2 id="dental-intro" className="h-section">{L("Dental Care at Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल में दंत चिकित्सा")}</h2>
          <p className="lead mt-4">{L("Pankaj ENT Hospital offers dental consultation and oral healthcare guidance at its hospital in Singar Nagar, Alambagh, Lucknow.", "पंकज ईएनटी अस्पताल सिंगार नगर, आलमबाग, लखनऊ स्थित अपने अस्पताल में दंत परामर्श और मुख स्वास्थ्य मार्गदर्शन प्रदान करता है।")}</p>
          <p className="mt-4 text-[15.5px] leading-7">{L("The teeth, gums and mouth are closely linked with the nose, sinuses and throat. Our team will guide you to the right consultation and explain the options available to you clearly.", "दाँत, मसूड़े और मुँह, नाक, साइनस और गले से जुड़े होते हैं। हमारी टीम आपको सही परामर्श तक पहुँचाएगी और उपलब्ध विकल्प स्पष्ट रूप से समझाएगी।")}</p>
        </div>
        <div role="note" className="reveal flex gap-3 rounded-[14px] border border-lavender-2 bg-white p-5 text-[15px] leading-7 text-body">
          <Info className="mt-1 size-5 shrink-0 text-navy" aria-hidden />
          <p>{L("Details of individual dental treatments, the dental specialist and dental facilities are being confirmed by the hospital and will appear here once verified. Please call or send a call-back request to ask what is currently available.", "अलग-अलग दंत उपचारों, दंत विशेषज्ञ और दंत सुविधाओं का विवरण अस्पताल द्वारा पुष्टि किया जा रहा है और सत्यापन के बाद यहाँ दिखाई देगा। अभी क्या उपलब्ध है, यह जानने के लिए कॉल करें या कॉल-बैक अनुरोध भेजें।")}</p>
        </div>
      </section>

      {/* Treatments grid (confirmed only) */}
      <section className="container-x mt-14" aria-labelledby="dental-treatments">
        <SectionHeading id="dental-treatments" eyebrow={L("Treatments", "उपचार")} title={L("Dental Treatments", "दंत उपचार")} />
        {services.length > 0 ? (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((x) => (
              <li key={x.key} className="reveal card flex gap-4 p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal/15 text-teal-strong"><ToothIcon className="size-6" /></span>
                <span><span className="block text-[17px] font-semibold text-ink">{hi ? x.nameHi : x.name}</span><span className="mt-1 block text-[14.5px] leading-6">{hi ? x.summaryHi : x.summary}</span></span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto mt-8 max-w-3xl">{pending(L("Treatment list being confirmed", "उपचार सूची की पुष्टि हो रही है"), L("The hospital is confirming which dental treatments are offered. Call us to ask about a specific treatment.", "अस्पताल पुष्टि कर रहा है कि कौन-से दंत उपचार उपलब्ध हैं। किसी विशेष उपचार के बारे में पूछने के लिए हमें कॉल करें।"), ClipboardList)}</div>
        )}
      </section>

      {/* Specialist and facilities */}
      <section className="container-x mt-14 grid gap-6 md:grid-cols-2" aria-label={L("Dental specialist and facilities", "दंत विशेषज्ञ एवं सुविधाएँ")}>
        <div>
          <h2 className="mb-4 text-[24px] font-semibold text-ink">{L("Dental Specialist", "दंत विशेषज्ञ")}</h2>
          {doctor ? (
            <div className="card p-6">
              <p className="text-[20px] font-semibold text-navy">{hi ? doctor.nameHi : doctor.name}</p>
              <p className="mt-1 text-[15px] text-ink">{doctor.qualifications}</p>
              <p className="mt-1 text-[13.5px] text-muted">{L("Registration", "पंजीकरण")}: {doctor.registration}</p>
              <p className="mt-3 text-[15px] leading-7">{hi ? doctor.bioHi : doctor.bio}</p>
            </div>
          ) : pending(L("Profile to be published after verification", "सत्यापन के बाद प्रोफ़ाइल प्रकाशित होगी"), L("The dental specialist's name, qualifications and registration details will be shown here once confirmed by the hospital.", "अस्पताल द्वारा पुष्टि के बाद दंत विशेषज्ञ का नाम, योग्यता और पंजीकरण विवरण यहाँ दिखाया जाएगा।"), UserRound)}
        </div>
        <div>
          <h2 className="mb-4 text-[24px] font-semibold text-ink">{L("Dental Facilities", "दंत सुविधाएँ")}</h2>
          {facilities.length > 0 ? (
            <ul className="card space-y-3 p-6">{facilities.map((x) => <li key={x.key}><p className="font-semibold text-ink">{hi ? x.nameHi : x.name}</p><p className="text-[14.5px] leading-6">{hi ? x.summaryHi : x.summary}</p></li>)}</ul>
          ) : pending(L("Facility details being confirmed", "सुविधाओं के विवरण की पुष्टि हो रही है"), L("Information about the dental equipment and treatment rooms will be added after the hospital confirms it.", "दंत उपकरणों और उपचार कक्षों की जानकारी अस्पताल की पुष्टि के बाद जोड़ी जाएगी।"), Building2)}
        </div>
      </section>

      {/* Appointment CTA */}
      <section className="container-x mt-14" aria-labelledby="dental-cta">
        <div className="panel wave-bg flex flex-col gap-6 bg-navy p-7 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 id="dental-cta" className="text-[clamp(1.4rem,1.1rem+1vw,2rem)] font-semibold !text-white">{L("Request a Dental Appointment", "दंत अपॉइंटमेंट का अनुरोध करें")}</h2>
            <p className="mt-2 max-w-xl text-[15.5px] leading-7 text-white/85">{L("Send a call-back request or call us. Our team will confirm availability, days and timings with you.", "कॉल-बैक अनुरोध भेजें या हमें कॉल करें। हमारी टीम उपलब्धता, दिन और समय की पुष्टि करेगी।")}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={callback} className="btn-pill justify-center bg-white text-navy hover:bg-teal hover:text-white"><CalendarCheck className="size-4" aria-hidden />{L("Book an Appointment", "अपॉइंटमेंट बुक करें")}</Link>
            <a href={`tel:${hp.phone}`} className="btn-pill justify-center border border-white/40 text-white hover:bg-white/10"><Phone className="size-4" aria-hidden />{L("Call Now", "अभी कॉल करें")}</a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-pill justify-center bg-whatsapp text-white"><WhatsAppIcon className="size-4" />WhatsApp</a>
          </div>
        </div>
      </section>

      {/* FAQs + contact */}
      <div className="container-x mt-14 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <FaqSection faqs={faqs} lang={lang} className="" title={L("Dental Care FAQs", "दंत चिकित्सा: सामान्य प्रश्न")} />
        <aside className="space-y-4 lg:pt-12" aria-labelledby="dental-contact">
          <h2 id="dental-contact" className="text-[20px] font-semibold text-ink">{L("Contact Information", "संपर्क जानकारी")}</h2>
          <ul className="card space-y-4 p-6 text-[15px]">
            <li className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-teal-strong" aria-hidden /><span><address className="not-italic leading-7">{address}</address><a href={hp.mapUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-1 underline">{t.cta.directions}</a></span></li>
            <li className="flex gap-3"><Phone className="mt-1 size-5 shrink-0 text-teal-strong" aria-hidden /><a href={`tel:${hp.phone}`} className="font-medium text-ink">{hp.phoneDisplay}</a></li>
            <li className="flex gap-3"><Mail className="mt-1 size-5 shrink-0 text-teal-strong" aria-hidden /><a href={`mailto:${hp.email}`} className="break-all font-medium text-ink">{hp.email}</a></li>
          </ul>
          <p className="flex gap-3 rounded-[12px] border border-lavender-2 bg-white p-4 text-[13.5px] leading-6 text-body">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-navy" aria-hidden />
            <span>{L("Medical disclaimer: information on this page is general and is not a substitute for a consultation and examination by a qualified dental professional.", "चिकित्सा अस्वीकरण: इस पेज की जानकारी सामान्य है और योग्य दंत चिकित्सक के परामर्श व जाँच का विकल्प नहीं है।")} <Link href={h("/medical-disclaimer/")} className="font-medium text-blue-1 underline">{L("Read the full disclaimer", "पूरा अस्वीकरण पढ़ें")}</Link></span>
          </p>
        </aside>
      </div>
    </>
  );
}
