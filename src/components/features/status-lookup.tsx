"use client";

import { useState } from "react";
import { Loader2, Search, CalendarX2, CalendarClock } from "lucide-react";
import { apiFetch } from "@/lib/http";
import type { Lang } from "@/i18n/dictionaries";

interface Appt { payable?: boolean; feePaise?: number | null; paymentStatus?: string; reference: string; status: string; date: string; startTime: string; session: string; doctor: string; doctorId: string; department: string | null; name: string; token: { number: number; status: string } | null }
interface Slot { session: string; start: string; end: string; remaining: number; available: boolean }

export function StatusLookup({ lang, statusLabels, initialRef = "", paymentsEnabled = false }: { lang: Lang; statusLabels: Record<string, string>; initialRef?: string; paymentsEnabled?: boolean }) {
  const hi = lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const [ref, setRef] = useState(initialRef);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [a, setA] = useState<Appt | null>(null);
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [newDate, setNewDate] = useState("");
  const [slots, setSlots] = useState<Slot[] | null>(null);

  async function lookup(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setErr(null); setMsg(null);
    const r = await apiFetch<Appt>("/api/public/appointments/lookup", { body: { reference: ref, phone } });
    setBusy(false);
    if (!r.ok) { setA(null); setErr(r.error.issues?.[0]?.message ?? r.error.message); return; }
    setA(r.data); setMode("view");
  }
  async function cancel() {
    if (!confirm(L("Cancel this appointment request?", "क्या आप यह अपॉइंटमेंट रद्द करना चाहते हैं?"))) return;
    setBusy(true);
    const r = await apiFetch<{ status: string }>("/api/public/appointments/cancel", { body: { reference: ref, phone } });
    setBusy(false);
    if (!r.ok) { setErr(r.error.message); return; }
    setMsg(L("Your appointment has been cancelled.", "आपका अपॉइंटमेंट रद्द कर दिया गया है।"));
    await lookup();
  }
  async function loadSlots(d: string) {
    setNewDate(d); setSlots(null);
    const r = await apiFetch<{ slots: Slot[] }>(`/api/public/availability?doctor=${encodeURIComponent(a!.doctorId)}&date=${d}`);
    setSlots(r.ok ? r.data.slots : []);
  }
  async function reschedule(start: string) {
    setBusy(true);
    const r = await apiFetch<{ status: string }>("/api/public/appointments/reschedule", { body: { reference: ref, phone, date: newDate, startTime: start } });
    setBusy(false);
    if (!r.ok) { setErr(r.error.message); return; }
    setMsg(L("Moved. Reception will call to re-confirm.", "समय बदल दिया गया। रिसेप्शन पुनः पुष्टि हेतु कॉल करेगा।"));
    await lookup();
  }
  async function pay() {
    setBusy(true); setErr(null);
    const o = await apiFetch<{ orderId: string; amountPaise: number; keyId: string; name: string }>("/api/payments/order", { body: { reference: ref, phone } });
    if (!o.ok) { setBusy(false); setErr(o.error.message); return; }
    await new Promise<void>((res, rej) => { if ((window as unknown as { Razorpay?: unknown }).Razorpay) return res(); const sc = document.createElement("script"); sc.src = "https://checkout.razorpay.com/v1/checkout.js"; sc.onload = () => res(); sc.onerror = () => rej(new Error("load")); document.body.appendChild(sc); }).catch(() => setErr(L("Could not load the payment window.", "भुगतान विंडो लोड नहीं हो सकी।")));
    const RZP = (window as unknown as { Razorpay?: new (o: unknown) => { open: () => void } }).Razorpay;
    if (!RZP) { setBusy(false); return; }
    new RZP({ key: o.data.keyId, amount: o.data.amountPaise, currency: "INR", name: o.data.name, order_id: o.data.orderId, description: ref,
      handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        const v = await apiFetch<{ status: string; message?: string }>("/api/payments/verify", { body: { reference: ref, phone, ...resp } });
        setMsg(v.ok ? (v.data.status === "paid" ? L("Payment received and verified.", "भुगतान प्राप्त व सत्यापित।") : v.data.message ?? "") : null);
        if (!v.ok) setErr(v.error.message);
        await lookup();
      }, modal: { ondismiss: () => setBusy(false) } }).open();
    setBusy(false);
  }
  const active = a && ["requested", "pending_confirmation", "confirmed", "rescheduled"].includes(a.status);
  const [today] = useState(() => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10));

  return (
    <div className="grid gap-8 lg:grid-cols-[400px_1fr]">
      <form onSubmit={lookup} className="card h-fit p-6" noValidate>
        <h2 className="text-[20px] font-semibold text-ink">{L("Find your appointment", "अपना अपॉइंटमेंट खोजें")}</h2>
        <label htmlFor="st-ref" className="label mt-5">{L("Reference number", "रेफरेंस नंबर")}</label>
        <input id="st-ref" className="field font-mono uppercase" placeholder="PEH-261201-AB3CD" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" required />
        <label htmlFor="st-phone" className="label mt-4">{L("Mobile number used for booking", "बुकिंग में दिया मोबाइल नंबर")}</label>
        <input id="st-phone" className="field" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <button type="submit" disabled={busy} className="btn-pill primary mt-6 w-full justify-center">{busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}{L("Check status", "स्थिति देखें")}</button>
        <p className="mt-4 text-[13px] text-muted">{L("For your privacy, both the reference and mobile number are required.", "आपकी गोपनीयता के लिए रेफरेंस और मोबाइल नंबर दोनों आवश्यक हैं।")}</p>
      </form>
      <div aria-live="polite">
        {err && <p role="alert" className="rounded-[10px] bg-[#fff1f1] p-4 text-[15px] text-[#9b1c1c]">{err}</p>}
        {msg && <p role="status" className="mb-4 rounded-[10px] bg-teal/10 p-4 text-[15px] text-teal-strong">{msg}</p>}
        {a && (
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[20px] font-bold text-navy">{a.reference}</p>
              <span className="rounded-full bg-lavender px-3 py-1 text-[14px] font-semibold text-navy">{statusLabels[a.status] ?? a.status}</span>
            </div>
            <dl className="mt-5 grid gap-3 text-[15px] sm:grid-cols-2">
              <div><dt className="text-body">{L("Patient", "मरीज़")}</dt><dd className="font-medium text-ink">{a.name}</dd></div>
              <div><dt className="text-body">{L("Doctor", "डॉक्टर")}</dt><dd className="font-medium text-ink">{a.doctor}</dd></div>
              <div><dt className="text-body">{L("Date", "तारीख")}</dt><dd className="font-medium text-ink">{new Date(`${a.date}T00:00:00Z`).toLocaleDateString(hi ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</dd></div>
              <div><dt className="text-body">{L("Session", "सत्र")}</dt><dd className="font-medium capitalize text-ink">{a.session} · {a.startTime}</dd></div>
              {a.token && <div className="sm:col-span-2"><dt className="text-body">{L("OPD token", "ओपीडी टोकन")}</dt><dd className="text-[24px] font-bold text-teal-strong">#{a.token.number} <span className="text-[14px] font-medium text-body">({a.token.status.replace("_", " ")})</span></dd></div>}
            </dl>
            {a.payable && paymentsEnabled && <button type="button" onClick={pay} disabled={busy} className="btn-pill teal mt-5">{L("Pay consultation fee online", "परामर्श शुल्क ऑनलाइन भरें")}</button>}
            {active && mode === "view" && (
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={() => setMode("reschedule")} className="btn-pill outline"><CalendarClock className="size-4" aria-hidden />{L("Reschedule", "समय बदलें")}</button>
                <button type="button" onClick={cancel} disabled={busy} className="btn-pill border border-alert bg-white text-alert hover:bg-alert hover:text-white"><CalendarX2 className="size-4" aria-hidden />{L("Cancel appointment", "अपॉइंटमेंट रद्द करें")}</button>
              </div>
            )}
            {active && mode === "reschedule" && (
              <div className="mt-6 rounded-[12px] bg-page p-4">
                <label htmlFor="rs-date" className="label">{L("New date", "नई तारीख")}</label>
                <input id="rs-date" type="date" className="field max-w-xs" min={today} value={newDate} onChange={(e) => loadSlots(e.target.value)} />
                {slots && slots.length === 0 && <p className="mt-3 text-[14.5px]">{L("No availability on this date.", "इस तारीख पर उपलब्धता नहीं है।")}</p>}
                {slots && slots.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{slots.map((s) => <button key={s.start} type="button" disabled={!s.available || busy} onClick={() => reschedule(s.start)} className="rounded-[8px] border border-lavender-2 bg-white px-4 py-2 text-[14.5px] font-medium capitalize hover:border-navy disabled:opacity-50">{s.session} {s.start}–{s.end}</button>)}</div>}
                <button type="button" onClick={() => setMode("view")} className="mt-4 text-[14px] text-blue-1 underline">{L("Back", "वापस")}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
