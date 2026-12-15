"use client";
// Appointment status: opened from the slip's QR code / confirmation link (booking number + secret token), or by typing the
// booking number with the registered mobile number. A booking number alone never shows a booking.
import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Loader2, Phone, Receipt, Search, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/http";
import type { Lang } from "@/i18n/dictionaries";
import type { PatientView } from "@/lib/server/patient-view";
import { AppointmentPanel, type HospitalContact } from "@/components/booking/appointment-panel";

export function StatusLookup({ lang, initialRef = "", initialToken = "", contact, bookHref, payAtHospital }: { lang: Lang; initialRef?: string; initialToken?: string; contact: HospitalContact; bookHref: string; payAtHospital: boolean }) {
  const hi = lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [ref, setRef] = useState(initialRef);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(Boolean(initialRef && initialToken));
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<PatientView | null>(null);

  async function lookup(body: Record<string, unknown>) {
    setBusy(true); setErr(null);
    const r = await apiFetch<PatientView>("/api/public/appointments/lookup", { body: { ...body, locale: lang } });
    setBusy(false);
    if (!r.ok) { setView(null); setErr(r.error.issues?.[0]?.message ?? (r.status === 404 ? L("No appointment matches this booking number and mobile number.", "इस बुकिंग नंबर और मोबाइल नंबर से कोई अपॉइंटमेंट नहीं मिला।") : r.error.message)); return; }
    setView(r.data);
  }
  useEffect(() => { if (initialRef && initialToken) queueMicrotask(() => void lookup({ reference: initialRef, token: initialToken })); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (view) {
    return (
      <div className="mx-auto max-w-[820px]">
        <AppointmentPanel view={view} lang={lang} contact={contact} onView={setView} manage payAtHospitalAllowed={payAtHospital} />
        <p className="mt-4 text-center"><button type="button" onClick={() => { setView(null); setPhone(""); }} className="min-h-11 text-[14px] text-blue-1 underline">{L("Look up another booking", "दूसरी बुकिंग देखें")}</button></p>
      </div>
    );
  }
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
      <form onSubmit={(e) => { e.preventDefault(); void lookup({ reference: ref, phone }); }} className="card p-6 md:p-8 lg:sticky lg:top-[90px]" noValidate>
        <h2 className="text-[20px] font-semibold text-ink">{L("Find your appointment", "अपना अपॉइंटमेंट खोजें")}</h2>
        <label htmlFor="st-ref" className="label mt-5">{L("Booking number", "बुकिंग नंबर")}</label>
        <input id="st-ref" className="field font-mono uppercase" placeholder="PENT-20261205-AB3CD" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" required />
        <label htmlFor="st-phone" className="label mt-4">{L("Mobile number used for booking", "बुकिंग में दिया मोबाइल नंबर")}</label>
        <input id="st-phone" className="field" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <button type="submit" disabled={busy} className="btn-pill primary mt-6 w-full justify-center">{busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}{L("Check status", "स्थिति देखें")}</button>
        <p className="mt-4 text-[13px] text-muted">{L("For your privacy, both the booking number and the mobile number are needed. Scanning the QR code on your slip opens it directly.", "आपकी प्राइवेसी के लिए बुकिंग नंबर और मोबाइल नंबर दोनों ज़रूरी हैं। पर्ची का QR कोड स्कैन करने पर यह सीधे खुलता है।")}</p>
      </form>
      <div aria-live="polite">
        {busy && initialToken && <p className="card flex items-center gap-2 p-6 text-[15px]"><Loader2 className="size-5 animate-spin" aria-hidden />{L("Opening your booking…", "आपकी बुकिंग खुल रही है…")}</p>}
        {err && <p role="alert" className="mb-4 rounded-[10px] bg-[#fff1f1] p-4 text-[15px] text-[#9b1c1c]">{err}</p>}
        {!busy && (
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-br from-[#e8f4ff] via-white to-[#e2faf6] p-6 md:p-8">
              <span className="grid size-12 place-items-center rounded-full bg-navy text-white"><Receipt className="size-6" aria-hidden /></span>
              <h2 className="mt-4 text-[22px] font-semibold text-ink">{L("Where is my booking number?", "मेरा बुकिंग नंबर कहाँ है?")}</h2>
              <p className="mt-2 text-[15px] leading-7">{L("It is on your confirmation screen and at the top of your appointment slip, in this format:", "यह कन्फ़र्मेशन स्क्रीन पर और अपॉइंटमेंट पर्ची में सबसे ऊपर, इस तरह लिखा होता है:")}</p>
              <p className="mt-4 inline-block rounded-[10px] border-2 border-dashed border-teal bg-white px-4 py-2 font-mono text-[18px] font-bold tracking-wider text-navy">PENT-20261205-AB3CD</p>
            </div>
            <div className="p-6 md:p-8">
              <ul className="space-y-2 text-[14.5px] leading-6">
                <li className="flex gap-2"><ShieldCheck className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{L("Download or print your appointment slip and payment receipt.", "अपॉइंटमेंट पर्ची और पेमेंट रसीद डाउनलोड या प्रिंट करें।")}</li>
                <li className="flex gap-2"><ShieldCheck className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{L("Pay online, or switch an unpaid online booking to Pay at Hospital.", "ऑनलाइन पेमेंट करें, या बिना पेमेंट वाली ऑनलाइन बुकिंग को अस्पताल में पेमेंट पर बदलें।")}</li>
                <li className="flex gap-2"><ShieldCheck className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{L("Reschedule or cancel, within the hospital's cancellation time.", "अस्पताल की कैंसिल करने की समय-सीमा के अंदर समय बदलें या कैंसिल करें।")}</li>
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={bookHref} className="btn-pill primary"><CalendarPlus className="size-4" aria-hidden />{L("Book a new appointment", "नया अपॉइंटमेंट बुक करें")}</Link>
                <a href={`tel:${contact.phone}`} className="btn-pill outline"><Phone className="size-4" aria-hidden />{contact.phoneDisplay}</a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
