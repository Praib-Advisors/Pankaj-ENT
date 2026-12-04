import type { Metadata } from "next";
import { Phone, ShieldCheck, Clock3, FileWarning } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { bookingOptions, preselection } from "@/lib/server/booking-options";
import { PageBanner } from "@/components/site/blocks";
import { BookingForm } from "@/components/features/booking-form";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/book-appointment/", title: lang === "hi" ? "अपॉइंटमेंट बुक करें" : "Book an Appointment", description: "Request an appointment at Pankaj ENT Hospital, Lucknow. Choose a speciality, doctor, preferred date and time; get a reference number; the hospital confirms your appointment." });
}

export default async function Book({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ speciality?: string; treatment?: string; doctor?: string; page?: string; from?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const { db, s, t, h, L } = await pageCtx(lang);
  const options = await bookingOptions(db, lang);
  const preselect = preselection(options, sp);
  const entryPoint = [sp.from, sp.page].filter(Boolean).join(":").replace(/[^A-Za-z0-9:_/-]/g, "").slice(0, 100) || "direct";
  return (
    <>
      <PageBanner {...pageBanner("book", lang, s.hospital)} title={t.booking.title} subtitle={L("Fill one short form. The hospital will contact you to confirm.", "एक छोटा फ़ॉर्म भरें। पुष्टि के लिए अस्पताल आपसे संपर्क करेगा।")} image="/media/photo-waiting-hall.webp" imageAlt={L("OPD waiting hall", "ओपीडी प्रतीक्षा कक्ष")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.book }]} />
      <div className="container-x mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <BookingForm key={`${preselect.speciality}|${preselect.doctorId}`} lang={lang} options={options} preselect={preselect} entryPoint={entryPoint}
          advanceDays={s.booking.advance_days} bookingOpen={Boolean(s.flags.online_booking)} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} whatsapp={s.hospital.whatsapp} />
        <aside className="space-y-4">
          {[
            { icon: Clock3, title: L("What happens next", "आगे क्या होगा"), text: L("You get a reference number immediately. Reception calls you to confirm the time; your status changes to Confirmed.", "आपको तुरंत रेफरेंस नंबर मिलता है। रिसेप्शन समय की पुष्टि हेतु कॉल करता है और स्थिति 'पुष्ट' हो जाती है।") },
            { icon: FileWarning, title: L("Please don't share reports", "रिपोर्ट साझा न करें"), text: L("We only collect what is needed to arrange your visit. Bring reports to your consultation.", "हम केवल विज़िट के लिए आवश्यक जानकारी लेते हैं। रिपोर्ट परामर्श के समय लाएँ।") },
            { icon: ShieldCheck, title: L("Your privacy", "आपकी गोपनीयता"), text: L("Details are used only for your appointment, kept for a limited period and visible only to authorised staff.", "विवरण केवल आपके अपॉइंटमेंट हेतु उपयोग होते हैं, सीमित अवधि तक रखे जाते हैं और केवल अधिकृत स्टाफ़ देख सकता है।") },
          ].map((c) => <div key={c.title} className="card p-5"><c.icon className="size-7 text-teal-strong" aria-hidden /><h2 className="mt-2 text-[17px] font-semibold text-ink">{c.title}</h2><p className="mt-1 text-[14.5px] leading-6">{c.text}</p></div>)}
          <a href={`tel:${s.hospital.phone}`} className="btn-pill outline w-full justify-center"><Phone className="size-4" aria-hidden />{L("Prefer to call?", "कॉल करना चाहते हैं?")} {s.hospital.phoneDisplay}</a>
        </aside>
      </div>
    </>
  );
}
