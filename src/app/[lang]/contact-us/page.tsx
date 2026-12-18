import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock, Siren } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { Highlight247, PageBanner, JsonLd } from "@/components/site/blocks";
import { EnquiryForm } from "@/components/features/enquiry-form";
import { MapEmbed } from "@/components/features/map-embed";
import { pageMetadata, hospitalJsonLd, siteUrl } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/contact-us/", title: lang === "hi" ? "संपर्क और रास्ता" : "Contact Pankaj ENT Hospital, Alambagh, Lucknow", description: "Contact Pankaj ENT Hospital, 56-C, Seth Ghannumal Road, Singar Nagar, Alambagh, Lucknow 226005. Phone +91 86048 32357, 0522-4010637, 0522-4071220. Open 24×7, all days." });
}

type SP = { searchParams: Promise<{ topic?: string }> };

export default async function Contact({ params, searchParams }: { params: Promise<{ lang: Lang }> } & SP) {
  const { lang } = await params;
  const { topic } = await searchParams;
  const { s, t, h, L } = await pageCtx(lang);
  const hp = s.hospital;
  const type = (["callback", "insurance", "ayushman", "hearing_care"] as const).find((x) => x === topic) ?? "contact";
  const mapQuery = encodeURIComponent(`${hp.geo.lat},${hp.geo.lng}`);
  return (
    <>
      <JsonLd data={hospitalJsonLd(hp, await siteUrl(), s.emergency.show_24x7)} />
      <PageBanner {...pageBanner("contact", lang, s.hospital)} title={L("Visit Pankaj ENT Hospital, Lucknow", "पंकज ईएनटी अस्पताल, लखनऊ आएँ")} subtitle={L("We're here to help with appointments, directions and enquiries.", "अपॉइंटमेंट, रास्ता और पूछताछ में हम मदद के लिए हैं।")} image="/media/hospital-exterior-dusk.webp" imageAlt={L("Pankaj ENT Hospital building with the ambulance outside", "अस्पताल भवन और बाहर खड़ी एम्बुलेंस")} imagePosition="50% 70%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.contact }]} />
      <section className="container-x mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: MapPin, title: L("Address", "पता"), body: <address className="not-italic">{lang === "hi" ? `${hp.addressLineHi}, ${hp.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hp.pincode}` : `${hp.addressLine}, ${hp.landmark}, ${hp.city}, ${hp.state} ${hp.pincode}`}</address>, action: <a href={hp.mapUrl} target="_blank" rel="noopener noreferrer" className="text-blue-1 underline">{t.cta.directions}</a> },
          { icon: Phone, title: L("Phone", "फ़ोन"), body: <><a href={`tel:${hp.phone}`} className="block font-medium text-ink">{hp.phoneDisplay}</a><a href={`tel:${hp.landline}`} className="block font-medium text-ink">{hp.landlineDisplay}</a>{hp.landline2Display && <a href={`tel:${hp.landline2}`} className="block font-medium text-ink">{hp.landline2Display}</a>}</>, action: <a href={`https://wa.me/${hp.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#1a8f47]"><WhatsAppIcon className="size-4" />WhatsApp</a> },
          { icon: Mail, title: L("Email", "ईमेल"), body: <a href={`mailto:${hp.email}`} className="font-medium text-ink">{hp.email}</a>, action: null },
          { icon: Clock, title: L("OPD timings", "ओपीडी समय"), body: <p>{lang === "hi" ? s.opdHours.hi : s.opdHours.en}</p>, action: null },
        ].map((c) => <div key={c.title} className="reveal card flex items-start gap-4 p-5 sm:block sm:p-6"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal/15 text-teal-strong sm:size-12"><c.icon className="size-6" aria-hidden /></span><div className="min-w-0 flex-1"><h2 className="text-[19px] font-semibold text-ink sm:mt-4">{c.title}</h2><div className="mt-1 text-[15px] leading-7 sm:mt-2">{c.body}</div>{c.action && <div className="mt-2 text-[14.5px] sm:mt-3">{c.action}</div>}</div></div>)}
      </section>
      <section className="container-x mt-6"><p className="flex items-center gap-3 rounded-[12px] border border-lavender-2 bg-white p-4 text-[15px] text-ink"><Siren className="size-5 shrink-0 text-navy" aria-hidden /><span><Highlight247 text={lang === "hi" ? s.emergency.hi : s.emergency.en} /></span></p></section>
      <section className="container-x mt-12 grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-[16px] bg-white shadow-[var(--shadow-card)]">
          <MapEmbed title={L("Map showing Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का नक्शा")} src={`https://www.google.com/maps?q=${mapQuery}&z=16&output=embed`} mapUrl={hp.mapUrl} address={lang === "hi" ? `${hp.addressLineHi}, ${hp.landmarkHi}, लखनऊ ${hp.pincode}` : `${hp.addressLine}, ${hp.landmark}, ${hp.city} ${hp.pincode}`} labels={{ show: L("Show map", "नक्शा दिखाएँ"), open: L("Open in Google Maps", "गूगल मैप्स में खोलें") }} />
          <p className="p-4 text-[13px] text-muted">{L("Map pin from the hospital's published coordinates. Please confirm the exact entrance using the Google Maps link.", "यह नक्शा अस्पताल की बताई हुई लोकेशन दिखाता है। सही प्रवेश द्वार के लिए गूगल मैप्स लिंक देखें।")}</p>
        </div>
        <div id="enquiry" className="scroll-mt-32"><EnquiryForm lang={lang} type={type} allowTypeChoice title={L("Send us an enquiry", "हमें पूछताछ भेजें")} /></div>
      </section>
    </>
  );
}
