import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/ui/photo";
import { CalendarCheck, Mail, MapPin, Phone, ShieldCheck, ClipboardList, Info } from "lucide-react";
import { ToothIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { whatsappUrl } from "@/lib/appointments";
import { PageBanner, JsonLd, SectionHeading } from "@/components/site/blocks";
import { FaqSection } from "@/components/site/faq-section";
import { EnquiryForm } from "@/components/features/enquiry-form";
import type { FaqRow } from "@/lib/server/content";
import { pageMetadata, siteUrl, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { DENTAL_SERVICES, DENTAL_TREATMENT_IMAGES, DENTAL_VISIT_PHOTOS, DENTAL_FACILITIES, DENTAL_SPECIALIST, DENTAL_FAQS } from "@/content/dental";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({
    lang, path: "/dental-care/", absolute: true,
    title: lang === "hi" ? "लखनऊ में दाँतों का इलाज | पंकज ईएनटी अस्पताल" : "Dental Care & Treatment in Lucknow | Pankaj ENT Hospital",
    description: lang === "hi"
      ? "पंकज ईएनटी अस्पताल, लखनऊ में दाँतों की जाँच और मुख स्वास्थ्य सेवाएँ। उपलब्ध इलाज और अपॉइंटमेंट के लिए हमारी टीम से संपर्क करें।"
      : "Explore dental consultation and oral healthcare services at Pankaj ENT Hospital, Lucknow. Contact our team for available treatments and appointments.",
  });
}

/**
 * Dental Care & Treatment. Treatments come from src/content/dental.ts (client-confirmed, Dec 2026). The specialist and
 * equipment blocks render only when their values are supplied there; nothing is shown in their place meanwhile.
 * Appointment requests use the call-back form, tagged "Dental appointment request" for reception.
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
  const callback = "#dental-appointment";
  const wa = whatsappUrl(hp.whatsapp, hi ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे दाँतों के इलाज के बारे में जानकारी चाहिए।" : "Hello Pankaj ENT Hospital, I would like to ask about dental care.");
  const address = hi ? `${hp.addressLineHi}, ${hp.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hp.pincode}` : `${hp.addressLine}, ${hp.landmark}, ${hp.city}, ${hp.state} ${hp.pincode}`;

  return (
    <>
      <JsonLd data={[
        breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: L("Dental Care", "दाँतों का इलाज"), path: h("/dental-care/") }]),
        { "@context": "https://schema.org", "@type": "MedicalWebPage", name: "Dental Care & Treatment", url: `${base}${h("/dental-care/")}`, inLanguage: hi ? "hi-IN" : "en-IN", specialty: "Dentistry", publisher: { "@id": `${base}/#hospital` },
          about: services.map((x) => ({ "@type": "MedicalProcedure", name: x.name })) },
        faqJsonLd(faqs.map((f) => ({ question: hi ? f.question_hi! : f.question, answer: hi ? f.answer_hi! : f.answer }))),
      ]} />

      <PageBanner
        theme="teal"
        eyebrow={L("Dental Care & Treatment", "दाँतों का इलाज")}
        icon={<ToothIcon />}
        art={
          <Image
            src="/media/dental-instrument-tray.webp"
            alt={L("Dental mirrors, probes and forceps on the treatment tray at Pankaj ENT Hospital, Lucknow", "पंकज ईएनटी अस्पताल, लखनऊ की डेंटल ट्रे पर रखे दाँतों की जाँच के शीशे, प्रोब और फोर्सेप्स")}
            width={1136}
            height={624}
            sizes="(min-width: 1290px) 540px, (min-width: 1024px) 43vw, (min-width: 768px) 80vw, calc(100vw - 72px)"
            loading="eager"
            fetchPriority="high"
            className="h-auto w-full rounded-[16px] shadow-[var(--shadow-card)]"
          />
        }
        title={L("Dental Care & Treatment in Lucknow", "लखनऊ में दाँतों का इलाज")}
        subtitle={L("Dental consultation, treatment and oral healthcare at Pankaj ENT Hospital, Alambagh. Request a dental appointment online or call us.", "पंकज ईएनटी अस्पताल, आलमबाग में दाँतों की जाँच, इलाज और मुख स्वास्थ्य सेवाएँ। ऑनलाइन डेंटल अपॉइंटमेंट की रिक्वेस्ट भेजें या हमें कॉल करें।")}
        actions={[
          { label: L("Book an Appointment", "अपॉइंटमेंट बुक करें"), href: callback, icon: <CalendarCheck aria-hidden /> },
          { label: L("Call Now", "अभी कॉल करें"), href: `tel:${hp.phone}`, icon: <Phone aria-hidden />, tone: "outline" },
        ]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Dental Care", "दाँतों का इलाज") }]}
      />

      {/* Department introduction */}
      <section className="container-x mt-12 grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center" aria-labelledby="dental-intro">
        <div className="reveal">
          <h2 id="dental-intro" className="h-section">{L("Dental Care at Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल में दाँतों का इलाज")}</h2>
          <p className="lead mt-4">{L("Pankaj ENT Hospital offers dental consultation and treatment for adults and children at its hospital in Singar Nagar, Alambagh, Lucknow.", "पंकज ईएनटी अस्पताल सिंगार नगर, आलमबाग, लखनऊ स्थित अपने अस्पताल में बड़ों और बच्चों के लिए दाँतों की जाँच और इलाज देता है।")}</p>
          <p className="mt-4 text-[15.5px] leading-7">{L("The teeth, gums and mouth are closely linked with the nose, sinuses and throat. Our team will guide you to the right consultation and explain the options available to you clearly.", "दाँत, मसूड़े और मुँह का नाक, साइनस और गले से भी रिश्ता होता है। हमारी टीम आपको सही डॉक्टर तक पहुँचाएगी और आपके विकल्प आसान भाषा में समझाएगी।")}</p>
          <div role="note" className="mt-6 flex gap-3 rounded-[14px] border border-lavender-2 bg-white p-5 text-[15px] leading-7 text-body">
            <Info className="mt-1 size-5 shrink-0 text-navy" aria-hidden />
            <p>{L(`Dental consultations are by appointment. Request one with the form on this page or call ${hp.phoneDisplay}; our team will confirm the day and time with you.`, `दाँत दिखाने के लिए अपॉइंटमेंट लेना होता है। इस पेज के फ़ॉर्म से रिक्वेस्ट भेजें या ${hp.phoneDisplay} पर कॉल करें; हमारी टीम आपके साथ दिन और समय तय करेगी।`)}</p>
          </div>
        </div>
        {/* The dentist and a procedure at the hospital (photographs supplied by the hospital, 21 Dec 2026). */}
        <div className="reveal grid grid-cols-[1.15fr_1fr] gap-3">
          <div className="relative row-span-2 min-h-[340px] overflow-hidden rounded-[16px] bg-lavender">
            <Image src="/media/photo-dental-procedure.webp" alt={L("Dr. Sunny Kumar treating a patient in the dental chair", "डॉ. सनी कुमार डेंटल चेयर पर मरीज़ का इलाज करते हुए")} fill sizes="(min-width:1024px) 300px, 55vw" className="object-cover" />
          </div>
          <Link href={h("/doctors/dr-sunny-kumar/")} className="group flex flex-col overflow-hidden rounded-[16px] border border-lavender-2 bg-white">
            <span className="relative block aspect-[4/5] bg-lavender"><Image src="/media/photo-dr-sunny-kumar.webp" alt={L("Dr. Sunny Kumar, Dental Surgeon", "डॉ. सनी कुमार, डेंटल सर्जन")} fill sizes="(min-width:1024px) 260px, 45vw" className="object-cover object-top" /></span>
            <span className="p-3"><span className="block text-[15.5px] font-bold text-navy group-hover:text-teal-strong">{L("Dr. Sunny Kumar", "डॉ. सनी कुमार")}</span><span className="block text-[13.5px] text-teal-strong">{L("Dental Surgeon", "डेंटल सर्जन")}</span></span>
          </Link>
        </div>
      </section>

      <section className="container-x mt-14" aria-labelledby="dental-visit-photos">
        <SectionHeading
          id="dental-visit-photos"
          title={L("Inside the Dental Department", "हमारे डेंटल विभाग की एक झलक")}
          body={L("Photos from Pankaj ENT Hospital showing the treatment room, dental instruments and an oral health examination.", "पंकज ईएनटी अस्पताल के डेंटल उपचार कक्ष, जाँच के उपकरण और मुँह की जाँच की तस्वीरें।")}
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DENTAL_VISIT_PHOTOS.map((photo) => (
            <figure key={photo.src} className="reveal card overflow-hidden">
              <div className="relative aspect-video bg-page">
                <Image
                  src={photo.src}
                  alt={L(photo.alt, photo.altHi)}
                  fill
                  unoptimized
                  className="object-cover object-[center_80%]"
                />
              </div>
              <figcaption className="p-5">
                <h3 className="text-[17px] font-semibold text-ink">{L(photo.title, photo.titleHi)}</h3>
                <p className="mt-1 text-[14.5px] leading-6">{L(photo.description, photo.descriptionHi)}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Treatments grid: confirmed treatments only (src/content/dental.ts) */}
      {services.length > 0 && (
        <section className="container-x mt-14" aria-labelledby="dental-treatments">
          <SectionHeading id="dental-treatments" eyebrow={L("Treatments", "इलाज")} title={L("Dental Treatments", "दाँतों के इलाज")} />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const image = DENTAL_TREATMENT_IMAGES[service.key];
              return (
                <li key={service.key} className="reveal card overflow-hidden">
                  {image && (
                    <div className="relative aspect-video bg-page">
                      <Image
                        src={`/media/dental-treatments/${image.file ?? service.key}.webp`}
                        alt={L(image.alt, image.altHi)}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <h3 className="text-[17px] font-semibold text-ink">{hi ? service.nameHi : service.name}</h3>
                    <p className="mt-1 text-[14.5px] leading-6">{hi ? service.summaryHi : service.summary}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Specialist and facilities: shown once verified */}
      {(doctor || facilities.length > 0) && (
        <section className="container-x mt-14 grid gap-6 md:grid-cols-2" aria-label={L("Dental specialist and facilities", "डेंटिस्ट और सुविधाएँ")}>
          {doctor && (
            <div>
              <h2 className="mb-4 text-[24px] font-semibold text-ink">{L("Dental Specialist", "दाँतों के डॉक्टर")}</h2>
              <div className="card flex flex-col gap-5 p-6 sm:flex-row">
                {doctor.photo && <span className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-[12px] bg-page sm:w-40"><Image src={doctor.photo} alt={doctor.photoAlt ?? doctor.name} fill sizes="160px" className="object-cover object-top" /></span>}
                <div>
                <p className="text-[20px] font-semibold text-navy">{hi ? doctor.nameHi : doctor.name}</p>
                <p className="mt-1 text-[15px] text-ink">{doctor.qualifications}</p>
                <p className="mt-1 text-[13.5px] text-muted">{L("Registration", "रजिस्ट्रेशन")}: {doctor.registration}</p>
                <p className="mt-3 text-[15px] leading-7">{hi ? doctor.bioHi : doctor.bio}</p>
                </div>
              </div>
            </div>
          )}
          {facilities.length > 0 && (
            <div>
              <h2 className="mb-4 text-[24px] font-semibold text-ink">{L("Dental Facilities", "डेंटल सुविधाएँ")}</h2>
              <ul className="card space-y-3 p-6">{facilities.map((x) => <li key={x.key}><p className="font-semibold text-ink">{hi ? x.nameHi : x.name}</p><p className="text-[14.5px] leading-6">{hi ? x.summaryHi : x.summary}</p></li>)}</ul>
            </div>
          )}
        </section>
      )}

      {/* How to arrange a visit (process only, no clinical claims) */}
      <section className="container-x mt-14" aria-labelledby="dental-steps">
        <SectionHeading id="dental-steps" eyebrow={L("Your Visit", "आपकी विज़िट")} title={L("How to Arrange a Dental Consultation", "दाँतों की जाँच कैसे लें")} />
        <ol className="mx-auto mt-8 grid max-w-[1130px] gap-4 md:grid-cols-3">
          {[
            { icon: Phone, title: L("Request an appointment", "अपॉइंटमेंट की रिक्वेस्ट भेजें"), text: L(`Use the form below, call ${hp.phoneDisplay} or message us on WhatsApp.`, `नीचे दिया फ़ॉर्म भरें, ${hp.phoneDisplay} पर कॉल करें या व्हाट्सऐप पर मैसेज भेजें।`) },
            { icon: CalendarCheck, title: L("Confirm day and time", "दिन और समय तय करें"), text: L("Our team calls you back to confirm the day and time of your dental consultation.", "हमारी टीम कॉल करके आपके दाँतों की जाँच का दिन और समय तय करेगी।") },
            { icon: ClipboardList, title: L("Bring your records", "अपने रिकॉर्ड साथ लाएँ"), text: L("Bring any previous dental X-rays, prescriptions and a list of the medicines you take.", "पुराने डेंटल एक्स-रे, पर्चे और आप जो दवाइयाँ लेते हैं उनकी सूची साथ लाएँ।") },
          ].map((x, i) => (
            <li key={x.title} className="reveal card flex gap-4 p-5" style={{ transitionDelay: `${i * 60}ms` }}>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal/15 text-teal-strong"><x.icon className="size-5" aria-hidden /></span>
              <span><span className="block text-[13px] font-semibold text-teal-strong">{L("Step", "चरण")} {i + 1}</span><span className="block text-[17px] font-semibold text-ink">{x.title}</span><span className="mt-1 block text-[14.5px] leading-6">{x.text}</span></span>
            </li>
          ))}
        </ol>
      </section>

      {/* Dental appointment request (call-back form, tagged for reception) */}
      <section id="dental-appointment" className="container-x mt-14 scroll-mt-28" aria-labelledby="dental-cta">
        <div className="panel wave-bg flex flex-col gap-6 bg-navy p-7 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 id="dental-cta" className="text-[clamp(1.4rem,1.1rem+1vw,2rem)] font-semibold !text-white">{L("Request a Dental Appointment", "डेंटल अपॉइंटमेंट की रिक्वेस्ट भेजें")}</h2>
            <p className="mt-2 max-w-xl text-[15.5px] leading-7 text-white/85">{L("Fill in the form and our team will call you back to confirm the day and time. Prefer to talk? Call or message us.", "फ़ॉर्म भरें, हमारी टीम कॉल करके दिन और समय तय करेगी। बात करना चाहें तो कॉल या मैसेज करें।")}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href={`tel:${hp.phone}`} className="btn-pill justify-center border border-white/40 text-white hover:bg-white/10"><Phone className="size-4" aria-hidden />{L("Call Now", "अभी कॉल करें")}</a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-pill justify-center bg-whatsapp text-white"><WhatsAppIcon className="size-4" />WhatsApp</a>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-[860px]">
          <EnquiryForm lang={lang} type="callback" messagePrefix="Dental appointment request" title={L("Dental Appointment Request", "डेंटल अपॉइंटमेंट रिक्वेस्ट")} submitLabel={L("Request Dental Appointment", "डेंटल अपॉइंटमेंट की रिक्वेस्ट भेजें")} />
        </div>
      </section>

      {/* FAQs + contact */}
      <div className="container-x mt-12 grid gap-8 lg:mt-14 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
        <FaqSection faqs={faqs} lang={lang} className="" title={L("Dental Care FAQs", "दाँतों का इलाज: आम सवाल")} />
        <aside className="space-y-4 lg:pt-12" aria-labelledby="dental-contact">
          <h2 id="dental-contact" className="text-[20px] font-semibold text-ink">{L("Contact Information", "संपर्क जानकारी")}</h2>
          <ul className="card space-y-4 p-6 text-[15px]">
            <li className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-teal-strong" aria-hidden /><span><address className="not-italic leading-7">{address}</address><a href={hp.mapUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-1 underline">{t.cta.directions}</a></span></li>
            <li className="flex gap-3"><Phone className="mt-1 size-5 shrink-0 text-teal-strong" aria-hidden /><span><a href={`tel:${hp.phone}`} className="block font-medium text-ink">{hp.phoneDisplay}</a><a href={`tel:${hp.landline}`} className="block font-medium text-ink">{hp.landlineDisplay}</a>{hp.landline2Display && <a href={`tel:${hp.landline2}`} className="block font-medium text-ink">{hp.landline2Display}</a>}</span></li>
            <li className="flex gap-3"><Mail className="mt-1 size-5 shrink-0 text-teal-strong" aria-hidden /><a href={`mailto:${hp.email}`} className="break-all font-medium text-ink">{hp.email}</a></li>
          </ul>
          <div className="rounded-[12px] border border-lavender-2 bg-lavender/50 p-4 text-[14px] leading-6 text-body">
            <p className="flex items-center gap-2 text-[14.5px] font-semibold text-navy"><ShieldCheck className="size-5 shrink-0" aria-hidden />{L("Medical disclaimer", "मेडिकल डिस्क्लेमर")}</p>
            <p className="mt-1.5">{L("Information on this page is general and is not a substitute for a consultation and examination by a qualified dental professional.", "इस पेज की जानकारी सामान्य है और डेंटिस्ट को दिखाने और जाँच कराने की जगह नहीं ले सकती।")} <Link href={h("/medical-disclaimer/")} className="whitespace-nowrap font-medium text-blue-1 underline">{L("Read the full disclaimer", "पूरा डिस्क्लेमर पढ़ें")}</Link></p>
          </div>
        </aside>
      </div>
    </>
  );
}
