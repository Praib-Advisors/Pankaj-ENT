import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { bookingOptions, preselection } from "@/lib/server/booking-options";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { pageMetadata } from "@/lib/seo";
import { currentPatient } from "@/lib/server/patient-session";
import { publicAccount } from "@/lib/portal";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/book-appointment/", title: lang === "hi" ? "अपॉइंटमेंट बुक करें" : "Book an Appointment", description: "Book an appointment at Pankaj ENT Hospital, Lucknow: choose the doctor, an available date and time, and pay online or at the hospital. Confirmation and appointment slip at once." });
}

export default async function Book({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ speciality?: string; treatment?: string; doctor?: string; page?: string; from?: string; date?: string; time?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const { db, s, t, L } = await pageCtx(lang);
  const options = await bookingOptions(db, lang);
  const preselect = preselection(options, sp);
  const entryPoint = [sp.from, sp.page].filter(Boolean).join(":").replace(/[^A-Za-z0-9:_/-]/g, "").slice(0, 100) || "direct";
  const h = s.hospital;
  const me = await currentPatient();
  return (
    <div className="container-x mt-8 max-w-[760px] md:mt-10">
      <h1 className="text-center text-[28px] font-semibold text-ink md:text-[34px]">{t.booking.title}</h1>
      <p className="mb-6 mt-2 text-center text-[15px]">{L("Choose an available time. Your appointment is confirmed at once, pay online or at the hospital.", "खाली समय चुनें। अपॉइंटमेंट तुरंत पक्का हो जाता है, ऑनलाइन या अस्पताल में पेमेंट करें।")}</p>
      <BookingWizard key={`${preselect.speciality}|${preselect.doctorId}`} lang={lang} options={options} preselect={preselect} entryPoint={entryPoint}
        bookingOpen={Boolean(s.flags.online_booking)} collectGender={s.appointment.collect_gender} payAtHospital={s.appointment.pay_at_hospital}
        account={me ? publicAccount(me.account) : null} otpEnabled={Boolean(s.flags.patient_sms_otp)}
        contact={{ name: lang === "hi" ? h.nameHi || h.name : h.name, phone: h.phone, phoneDisplay: h.phoneDisplay, whatsapp: h.whatsapp, mapUrl: h.mapUrl }} />
    </div>
  );
}
