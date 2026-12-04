import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { bookingOptions, preselection } from "@/lib/server/booking-options";
import { BookingForm } from "@/components/features/booking-form";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/book-appointment/", title: lang === "hi" ? "अपॉइंटमेंट बुक करें" : "Book an Appointment", description: "Request an appointment at Pankaj ENT Hospital, Lucknow. Choose a speciality, doctor, preferred date and time; get a reference number; the hospital confirms your appointment." });
}

export default async function Book({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ speciality?: string; treatment?: string; doctor?: string; page?: string; from?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const { db, s, t, L } = await pageCtx(lang);
  const options = await bookingOptions(db, lang);
  const preselect = preselection(options, sp);
  const entryPoint = [sp.from, sp.page].filter(Boolean).join(":").replace(/[^A-Za-z0-9:_/-]/g, "").slice(0, 100) || "direct";
  return (
    <div className="container-x mt-8 max-w-[680px] md:mt-10">
      <h1 className="text-center text-[28px] font-semibold text-ink md:text-[34px]">{t.booking.title}</h1>
      <p className="mb-6 mt-2 text-center text-[15px]">{L("No payment now. The hospital will contact you to confirm.", "अभी कोई भुगतान नहीं। पुष्टि के लिए अस्पताल आपसे संपर्क करेगा।")}</p>
      <BookingForm key={`${preselect.speciality}|${preselect.doctorId}`} lang={lang} options={options} preselect={preselect} entryPoint={entryPoint} autoDate
        advanceDays={s.booking.advance_days} bookingOpen={Boolean(s.flags.online_booking)} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} whatsapp={s.hospital.whatsapp} />
    </div>
  );
}
