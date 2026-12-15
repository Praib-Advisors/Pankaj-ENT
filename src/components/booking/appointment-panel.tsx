"use client";
// One appointment as the patient sees it after booking or on the status page: status, details, payment actions,
// appointment slip and receipts, contact and directions, and (on the status page) reschedule / cancel.
import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, CalendarClock, CalendarX2, Check, Clock, Copy, CreditCard, Hospital, Loader2, MapPin, Phone, Receipt, Search, TriangleAlert, XCircle } from "lucide-react";
import type { PatientView } from "@/lib/server/patient-view";
import { apiFetch } from "@/lib/http";
import { payOnline } from "@/lib/razorpay-client";
import { cn, formatINR } from "@/lib/utils";
import { docDate, docTime, docWeekday, methodText, paymentStateText, slipTimeText } from "@/lib/documents/model";
import { ReceiptActions, SlipActions } from "@/components/documents/slip-view";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { AvailabilityCalendar } from "./calendar";
import { SlotPicker } from "./slot-picker";

export interface HospitalContact { name: string; phone: string; phoneDisplay: string; whatsapp: string; mapUrl: string }

export function AppointmentPanel({ view, lang, contact, onView, manage = false, autoPay = false, payAtHospitalAllowed = true }: {
  view: PatientView; lang: "en" | "hi"; contact: HospitalContact; onView: (v: PatientView) => void; manage?: boolean; autoPay?: boolean; payAtHospitalAllowed?: boolean;
}) {
  const hi = lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "warn" | "bad"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [newDate, setNewDate] = useState(""); const [newTime, setNewTime] = useState("");
  const access = { reference: view.reference, token: view.accessToken, locale: lang };
  const statusHref = `${hi ? "/hi" : ""}/appointment-status/?ref=${view.reference}&t=${view.accessToken}`;
  const slip = view.slip;

  async function pay() {
    setBusy("pay"); setMsg(null);
    const r = await payOnline(access, `${L("Consultation", "कंसल्टेशन")} · ${view.reference}`);
    if (r.ok) {
      const v = await apiFetch<PatientView & { verification?: string }>("/api/payments/verify", { body: { ...access, ...r.result } });
      setBusy(null);
      if (v.ok) {
        onView(v.data);
        setMsg(v.data.verification === "paid"
          ? { tone: "ok", text: L("Payment received and verified. Your appointment is confirmed.", "पेमेंट मिल गया और कन्फ़र्म है। आपका अपॉइंटमेंट पक्का है।") }
          : { tone: "warn", text: L("Your payment is being confirmed by the bank. This page will show it shortly; please do not pay again.", "बैंक आपका पेमेंट कन्फ़र्म कर रहा है। कुछ देर में यहाँ दिखेगा; कृपया दोबारा पेमेंट न करें।") });
      } else setMsg({ tone: "bad", text: v.error.message });
      return;
    }
    setBusy(null);
    setMsg({ tone: "warn", text: r.reason === "load" ? L("The payment window could not be opened. Check your internet connection and try again.", "पेमेंट विंडो नहीं खुल सकी। इंटरनेट जाँचें और दोबारा कोशिश करें।")
      : r.reason === "order" ? r.message ?? L("Online payment is not available right now.", "ऑनलाइन पेमेंट अभी उपलब्ध नहीं है।")
      : r.reason === "failed" ? L(`The payment did not go through${r.message ? ` (${r.message})` : ""}. You can try again or pay at the hospital.`, `पेमेंट नहीं हो सका${r.message ? ` (${r.message})` : ""}। दोबारा कोशिश करें या अस्पताल में पेमेंट करें।`)
      : L("Payment was not completed. You can try again or pay at the hospital.", "पेमेंट पूरा नहीं हुआ। दोबारा कोशिश करें या अस्पताल में पेमेंट करें।") });
  }
  // Open Checkout straight after booking with online payment.
  useEffect(() => { if (autoPay && view.awaitingPayment && view.canPayOnline) queueMicrotask(() => void pay()); /* once */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function action(path: string, body: Record<string, unknown>, ok: string) {
    setBusy(path); setMsg(null);
    const r = await apiFetch<PatientView>(path, { body: { ...access, ...body } });
    setBusy(null);
    if (!r.ok) { setMsg({ tone: "bad", text: r.error.message }); return false; }
    onView(r.data); setMsg({ tone: "ok", text: ok }); return true;
  }

  const confirmed = ["confirmed", "rescheduled", "checked_in", "in_consultation"].includes(view.status);
  const expired = view.status === "cancelled" && view.cancelReason === "reservation_expired";
  const head = view.awaitingPayment
    ? { icon: CreditCard, tone: "bg-[#fff4e0] text-[#9a5b00]", title: L("Complete your payment", "अपना पेमेंट पूरा करें"), sub: view.holdExpiresAt ? L(`Your time slot is reserved until ${docTime(new Date(new Date(view.holdExpiresAt).getTime() + 330 * 60000).toISOString().slice(11, 16))}. The appointment is confirmed as soon as the payment is verified.`, `आपका समय ${docTime(new Date(new Date(view.holdExpiresAt).getTime() + 330 * 60000).toISOString().slice(11, 16))} तक रोका हुआ है। पेमेंट कन्फ़र्म होते ही अपॉइंटमेंट पक्का हो जाएगा।`) : L("The reserved time has run out.", "रोका हुआ समय खत्म हो गया है।") }
    : expired ? { icon: TriangleAlert, tone: "bg-[#fff4e0] text-[#9a5b00]", title: L("Reserved time released", "रोका हुआ समय छोड़ दिया गया"), sub: view.attention === "paid_after_expiry" ? L("We received your payment after the reserved time ran out. The hospital will contact you to fix a new time or refund it.", "रोके गए समय के निकलने के बाद आपका पेमेंट मिला। नया समय तय करने या रिफ़ंड के लिए अस्पताल आपसे संपर्क करेगा।") : L("Payment was not completed in time, so the slot was released.", "पेमेंट समय पर पूरा नहीं हुआ, इसलिए समय छोड़ दिया गया।") }
    : view.status === "requested" ? { icon: Clock, tone: "bg-lavender text-navy", title: L("Appointment request received", "अपॉइंटमेंट रिक्वेस्ट मिली"), sub: L("Your request is saved. The hospital will contact you to confirm the exact time.", "आपकी रिक्वेस्ट दर्ज है। सही समय पक्का करने के लिए अस्पताल आपसे संपर्क करेगा।") }
    : view.status === "cancelled" ? { icon: XCircle, tone: "bg-[#fdeeee] text-[#b42318]", title: L("Appointment cancelled", "अपॉइंटमेंट रद्द"), sub: L("This appointment is cancelled.", "यह अपॉइंटमेंट रद्द है।") }
    : view.status === "completed" ? { icon: Check, tone: "bg-[#e6f6ec] text-[#0f7a41]", title: L("Consultation completed", "कंसल्टेशन पूर्ण"), sub: "" }
    : view.status === "no_show" ? { icon: XCircle, tone: "bg-[#fdeeee] text-[#b42318]", title: L("Marked as not attended", "अनुपस्थित दर्ज"), sub: "" }
    : { icon: CalendarCheck, tone: "bg-[#e6f6ec] text-[#0f7a41]", title: view.status === "rescheduled" ? L("Appointment Confirmed (Rescheduled)", "अपॉइंटमेंट पक्का (समय बदला गया)") : L("Appointment Confirmed", "अपॉइंटमेंट पक्का"), sub: L("No approval is needed. Please arrive on time and show your appointment slip at the reception.", "किसी मंज़ूरी की ज़रूरत नहीं। समय पर पहुँचें और रिसेप्शन पर अपॉइंटमेंट पर्ची दिखाएँ।") };
  const Icon = head.icon;
  const rows: [string, string][] = [
    [L("Doctor", "डॉक्टर"), slip.appointment.doctor],
    [L("Patient", "मरीज़"), view.name],
    [L("Date", "तारीख"), `${docDate(view.date, lang)} (${docWeekday(view.date, lang)})`],
    [L("Time", "समय"), slipTimeText(slip)],
    [L("Speciality / service", "विशेषता / सेवा"), slip.appointment.consultation],
    [L("Consultation fee", "कंसल्टेशन फीस"), view.feePaise ? formatINR(view.feePaise)! : L("To be confirmed at the hospital", "अस्पताल में बताया जाएगा")],
    [L("Payment method", "पेमेंट का तरीका"), methodText(view.paymentMethod, lang)],
    [L("Payment status", "पेमेंट की स्थिति"), paymentStateText(view.paymentState, lang)],
    [L("Hospital location", "अस्पताल का पता"), slip.appointment.location],
  ];
  const box = "rounded-[12px] border border-lavender p-4";

  return (
    <div className="card min-w-0 p-5 md:p-8" data-testid="booking-confirmation" data-status={view.status}>
      <div className="text-center" role="status">
        <span className={cn("mx-auto grid size-16 place-items-center rounded-full", head.tone)}><Icon className="size-8" aria-hidden /></span>
        <h2 tabIndex={-1} className="mt-4 text-[24px] font-semibold text-navy outline-none md:text-[27px]" data-testid="confirmation-title">{head.title}</h2>
        {head.sub && <p className="mx-auto mt-2 max-w-xl text-[15px] leading-7">{head.sub}</p>}
      </div>

      <div className="mt-6 flex flex-col items-center gap-2 rounded-[12px] border-2 border-dashed border-teal bg-page p-4 text-center">
        <p className="text-[13px] font-medium uppercase tracking-wide text-teal-strong">{L("Booking number", "बुकिंग नंबर")}</p>
        <p className="select-all break-all font-mono text-[22px] font-bold tracking-wider text-navy md:text-[27px]" data-testid="reference">{view.reference}</p>
        <button type="button" onClick={() => navigator.clipboard?.writeText(view.reference).then(() => setCopied(true))} className="inline-flex min-h-10 items-center gap-1.5 text-[13.5px] text-blue-1 underline"><Copy className="size-3.5" aria-hidden />{copied ? L("Copied", "कॉपी हो गया") : L("Copy booking number", "बुकिंग नंबर कॉपी करें")}</button>
      </div>

      {msg && <p role={msg.tone === "bad" ? "alert" : "status"} className={cn("mt-5 rounded-[10px] p-3.5 text-[15px]", msg.tone === "ok" ? "bg-[#e6f6ec] text-[#0f6b38]" : msg.tone === "warn" ? "bg-[#fff4e0] text-[#7a4a00]" : "bg-[#fff1f1] text-[#9b1c1c]")}>{msg.text}</p>}

      {(view.canPayOnline || (view.canPayAtHospital && payAtHospitalAllowed)) && (
        <div className={cn(box, "mt-5 bg-[#fffaf0]")}>
          <p className="text-[15px] font-semibold text-ink">{view.awaitingPayment ? L("Pay to confirm your appointment", "अपॉइंटमेंट पक्का करने के लिए पेमेंट करें") : expired ? L("Book the same time again", "वही समय फिर से बुक करें") : L("Pay the consultation fee online (optional)", "कंसल्टेशन फीस ऑनलाइन भरें (वैकल्पिक)")}</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {view.canPayOnline && <button type="button" onClick={pay} disabled={Boolean(busy)} className="btn-pill primary !h-12 justify-center" data-testid="pay-online">{busy === "pay" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CreditCard className="size-4" aria-hidden />}{view.awaitingPayment ? L(`Pay ${formatINR(view.feePaise)} now`, `${formatINR(view.feePaise)} अभी भरें`) : L(`Pay ${formatINR(view.feePaise)} online`, `${formatINR(view.feePaise)} ऑनलाइन भरें`)}</button>}
            {view.canPayAtHospital && payAtHospitalAllowed && <button type="button" disabled={Boolean(busy)} onClick={() => action("/api/public/appointments/pay-at-hospital", {}, L("Done. Your appointment is confirmed; please pay at the hospital.", "हो गया। आपका अपॉइंटमेंट पक्का है; कृपया अस्पताल में पेमेंट करें।"))} className="btn-pill outline !h-12 justify-center" data-testid="switch-pay-hospital">{busy?.includes("pay-at") ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Hospital className="size-4" aria-hidden />}{L("Pay at Hospital instead", "इसके बजाय अस्पताल में पेमेंट करें")}</button>}
          </div>
        </div>
      )}

      {view.loginToManage && manage && (
        <p className={cn(box, "mt-5 bg-page text-[14.5px]")} data-testid="login-to-manage">{L("This booking belongs to a patient account. Log in to pay, reschedule or cancel it.", "यह बुकिंग एक पेशेंट अकाउंट की है। पेमेंट, समय बदलने या रद्द करने के लिए लॉगिन करें।")}{" "}
          <Link href={`${hi ? "/hi" : ""}/portal/login/?next=${encodeURIComponent(`${hi ? "/hi" : ""}/portal/appointments/${view.reference}/`)}`} className="font-semibold text-blue-1 underline">{L("Patient Login", "पेशेंट लॉगिन")}</Link></p>
      )}
      {view.paymentProcessing && <p role="status" className="mt-5 rounded-[10px] bg-[#fff4e0] p-3.5 text-[14.5px] text-[#7a4a00]">{L("A payment is being processed. Please do not pay again.", "एक पेमेंट अभी चल रहा है। कृपया दोबारा पेमेंट न करें।")}</p>}

      <dl className="mt-5 divide-y divide-lavender rounded-[12px] border border-lavender text-[15px]">
        {rows.map(([k, v]) => <div key={k} className="grid gap-0.5 px-4 py-2.5 sm:grid-cols-[190px_1fr]"><dt className="text-body">{k}</dt><dd className="font-semibold text-ink">{v}</dd></div>)}
        {view.token && <div className="grid gap-0.5 px-4 py-2.5 sm:grid-cols-[190px_1fr]"><dt className="text-body">{L("OPD token", "ओपीडी टोकन")}</dt><dd className="text-[20px] font-bold text-teal-strong">#{view.token.number}</dd></div>}
      </dl>

      {!view.awaitingPayment && !expired && view.status !== "cancelled" && (
        <section className="mt-6" aria-labelledby="slip-h">
          <h3 id="slip-h" className="text-[16px] font-semibold text-ink">{view.status === "requested" ? L("Request slip", "रिक्वेस्ट पर्ची") : L("Appointment slip", "अपॉइंटमेंट पर्ची")}</h3>
          <p className="mb-3 mt-1 text-[14px] text-body">{L("Keep it on your phone or print it. Its QR code opens this booking securely.", "इसे फ़ोन पर रखें या प्रिंट करें। इसका QR कोड यह बुकिंग सुरक्षित रूप से खोलता है।")}</p>
          <SlipActions doc={slip} whatsappNumber="" />
        </section>
      )}
      {view.receipts.length > 0 && (
        <section className="mt-6" aria-labelledby="rc-h">
          <h3 id="rc-h" className="flex items-center gap-2 text-[16px] font-semibold text-ink"><Receipt className="size-4 text-teal-strong" aria-hidden />{L("Receipts", "रसीदें")}</h3>
          <ul className="mt-3 space-y-3">{view.receipts.map((r) => (
            <li key={r.receiptNumber} className={box}>
              <p className="text-[14.5px]"><span className="font-mono font-semibold text-navy">{r.receiptNumber}</span> · {r.kind === "refund" ? L("Refund", "रिफ़ंड") : L("Payment", "पेमेंट")} · <strong>{formatINR(r.amountPaise)}</strong></p>
              <ReceiptActions doc={r} className="mt-2.5" />
            </li>))}</ul>
        </section>
      )}

      {slip.instructions.length > 0 && !expired && view.status !== "cancelled" && (
        <section className="mt-6 rounded-[12px] bg-page p-4" aria-labelledby="ins-h">
          <h3 id="ins-h" className="text-[16px] font-semibold text-ink">{L("Important instructions", "ज़रूरी निर्देश")}</h3>
          <ul className="mt-2 space-y-1.5 text-[14.5px] leading-6">{slip.instructions.map((i) => <li key={i} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{i}</li>)}</ul>
        </section>
      )}

      {manage && mode === "view" && (view.canReschedule || view.canCancel) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {view.canReschedule && <button type="button" onClick={() => setMode("reschedule")} className="btn-pill outline"><CalendarClock className="size-4" aria-hidden />{L("Reschedule", "समय बदलें")}</button>}
          {view.canCancel && <button type="button" disabled={Boolean(busy)} onClick={() => { if (confirm(L("Cancel this appointment?", "क्या आप यह अपॉइंटमेंट रद्द करना चाहते हैं?"))) void action("/api/public/appointments/cancel", {}, L("Your appointment has been cancelled.", "आपका अपॉइंटमेंट रद्द कर दिया गया है।")); }} className="btn-pill border border-alert bg-white text-alert hover:bg-alert hover:text-white"><CalendarX2 className="size-4" aria-hidden />{L("Cancel appointment", "अपॉइंटमेंट रद्द करें")}</button>}
        </div>
      )}
      {manage && mode === "reschedule" && (
        <section className="mt-6 space-y-4 rounded-[12px] bg-page p-4" aria-labelledby="rs-h">
          <h3 id="rs-h" className="text-[16px] font-semibold text-ink">{L("Choose a new date and time", "नई तारीख और समय चुनें")}</h3>
          <AvailabilityCalendar lang={lang} doctorId={view.anyDoctor ? "any" : view.doctorId} value={newDate} onChange={(d) => { setNewDate(d); setNewTime(""); }} />
          {newDate && <SlotPicker lang={lang} doctorId={view.anyDoctor ? "any" : view.doctorId} date={newDate} value={newTime} onChange={(v) => setNewTime(v)} />}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={!newDate || !newTime || Boolean(busy)} onClick={async () => { if (await action("/api/public/appointments/reschedule", { date: newDate, ...(view.requestMode === "slot" ? { startTime: newTime } : { window: newTime }) }, L("Your appointment has been moved.", "आपका अपॉइंटमेंट नए समय पर कर दिया गया है।"))) setMode("view"); }} className="btn-pill primary">{L("Move my appointment", "मेरा अपॉइंटमेंट बदलें")}</button>
            <button type="button" onClick={() => setMode("view")} className="btn-pill outline">{L("Back", "वापस")}</button>
          </div>
        </section>
      )}

      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        {!manage && <Link href={statusHref} className="btn-pill outline w-full justify-center"><Search className="size-4" aria-hidden />{L("Check booking status", "बुकिंग स्थिति देखें")}</Link>}
        <a href={`tel:${contact.phone}`} className="btn-pill outline w-full justify-center"><Phone className="size-4" aria-hidden />{L("Contact hospital", "अस्पताल से संपर्क करें")}</a>
        <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-pill outline w-full justify-center"><MapPin className="size-4" aria-hidden />{L("Get directions", "रास्ता देखें")}</a>
        <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(L(`Hello ${contact.name}, regarding my booking ${view.reference}.`, `नमस्ते ${contact.name}, मेरी बुकिंग ${view.reference} के बारे में।`))}`} target="_blank" rel="noopener noreferrer" className="btn-pill w-full justify-center bg-[#0f7a41] text-white hover:bg-[#0c6636]"><WhatsAppIcon className="size-5" />{L("WhatsApp the hospital", "अस्पताल को व्हाट्सऐप करें")}</a>
      </div>
      {confirmed && <p className="mt-4 text-center text-[13px] text-muted">{L("Confirmation messages by SMS or WhatsApp are sent only where the hospital has set them up. This page and your slip are your confirmation.", "SMS या व्हाट्सऐप मैसेज तभी भेजे जाते हैं जब अस्पताल ने उन्हें चालू किया हो। यह पेज और आपकी पर्ची ही आपका कन्फ़र्मेशन है।")}</p>}
    </div>
  );
}
