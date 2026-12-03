import type { Metadata } from "next";
import { Phone, ShieldCheck, Clock3, FileWarning } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getSpecialities, getDoctors, getDoctorSpecialityMap } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { BookingFlow } from "@/components/features/booking-flow";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/book-appointment/", title: lang === "hi" ? "अपॉइंटमेंट बुक करें" : "Book an Appointment", description: "Request an appointment at Pankaj ENT Hospital, Lucknow. Choose a department, doctor, date and session; receive a reference number instantly; reception calls to confirm." });
}

export default async function Book({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ speciality?: string; treatment?: string; doctor?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [specs, doctors, map] = await Promise.all([getSpecialities(db), getDoctors(db), getDoctorSpecialityMap(db)]);
  const valid = (id: string | undefined, list: { id: string }[]) => (id && list.some((x) => x.id === id) ? id : undefined);
  return (
    <>
      <PageBanner {...pageBanner("book", lang, s.hospital)} title={t.booking.title} subtitle={L("Request an appointment in a few steps. Reception will call you to confirm.", "कुछ चरणों में अपॉइंटमेंट का अनुरोध करें। रिसेप्शन पुष्टि हेतु कॉल करेगा।")} image="/media/photo-waiting-hall.webp" imageAlt={L("OPD waiting hall", "ओपीडी प्रतीक्षा कक्ष")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.book }]} />
      <div className="container-x mt-12 grid gap-8 lg:grid-cols-[1fr_340px]">
        <BookingFlow lang={lang} t={t.booking}
          specialities={specs.map((x) => ({ id: x.id, name: pick(x, "name", lang) }))}
          doctors={doctors.filter((d) => d.accepts_online_booking === 1).map((d) => ({ id: d.id, name: pick(d, "full_name", lang), photo: d.photo, qualifications: d.qualifications, designation: pick(d, "designation", lang), specialityIds: map.filter((m) => m.doctor_id === d.id).map((m) => m.speciality_id), feePaise: d.consultation_fee_paise }))}
          defaultFeePaise={s.consultationFeePaise} advanceDays={s.booking.advance_days} bookingOpen={Boolean(s.flags.online_booking)} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay}
          preselect={{ specialityId: valid(sp.speciality, specs), doctorId: valid(sp.doctor, doctors), treatmentId: sp.treatment?.slice(0, 80) }} />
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
