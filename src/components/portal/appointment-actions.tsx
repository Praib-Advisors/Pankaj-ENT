"use client";
// Client parts of the portal appointment pages: the full appointment view, payment buttons and "email me the link".
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Hospital, Loader2, Mail } from "lucide-react";
import type { PatientView } from "@/lib/server/patient-view";
import { apiFetch } from "@/lib/http";
import { payOnline } from "@/lib/razorpay-client";
import { formatINR } from "@/lib/utils";
import { AppointmentPanel, type HospitalContact } from "@/components/booking/appointment-panel";
import { deliveryNote } from "./account-forms";

export function PortalAppointment({ initial, lang, contact, payAtHospitalAllowed }: { initial: PatientView; lang: "en" | "hi"; contact: HospitalContact; payAtHospitalAllowed: boolean }) {
  const [view, setView] = useState(initial);
  return <AppointmentPanel view={view} lang={lang} contact={contact} onView={setView} manage payAtHospitalAllowed={payAtHospitalAllowed} />;
}

export function EmailLinkButton({ reference, lang }: { reference: string; lang: "en" | "hi" }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null);
  return (
    <div>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await apiFetch<{ delivery: string }>("/api/portal/email-link", { body: { reference, locale: lang } }); setBusy(false); setMsg(r.ok ? deliveryNote(lang, r.data.delivery).text : r.error.code === "no_email" ? L("Add and verify an email in My Profile first.", "पहले मेरी प्रोफ़ाइल में ईमेल जोड़कर सत्यापित करें।") : r.error.message); }} className="btn-pill outline !h-11 !text-[14px]">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}{L("Email me the slip link", "पर्ची का लिंक ईमेल करें")}
      </button>
      {msg && <p role="status" className="mt-2 text-[13.5px] text-body">{msg}</p>}
    </div>
  );
}

export function PayButtons({ view, lang, payAtHospitalAllowed }: { view: PatientView; lang: "en" | "hi"; payAtHospitalAllowed: boolean }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const router = useRouter();
  const [busy, setBusy] = useState(""); const [msg, setMsg] = useState<string | null>(null);
  const access = { reference: view.reference, token: view.accessToken, locale: lang };
  const hospital = view.canPayAtHospital && payAtHospitalAllowed;
  async function online() {
    setBusy("online"); setMsg(null);
    const r = await payOnline(access, `${L("Consultation", "परामर्श")} · ${view.reference}`);
    if (!r.ok) { setBusy(""); setMsg(r.reason === "order" ? r.message ?? "" : L("Payment was not completed. You have not been charged twice; you can try again.", "भुगतान पूरा नहीं हुआ। आप फिर प्रयास कर सकते हैं।")); router.refresh(); return; }
    const v = await apiFetch<{ verification?: string }>("/api/payments/verify", { body: { ...access, ...r.result } });
    setBusy("");
    setMsg(!v.ok ? v.error.message : v.data.verification === "paid" ? L("Payment received and verified.", "भुगतान प्राप्त व सत्यापित।") : L("Your payment is being confirmed. Please do not pay again.", "आपके भुगतान की पुष्टि हो रही है। कृपया दोबारा भुगतान न करें।"));
    router.refresh();
  }
  async function atHospital() {
    setBusy("hospital"); setMsg(null);
    const r = await apiFetch("/api/public/appointments/pay-at-hospital", { body: access });
    setBusy("");
    setMsg(r.ok ? L("Your appointment is confirmed; please pay at the hospital.", "आपका अपॉइंटमेंट पुष्ट है; कृपया अस्पताल में भुगतान करें।") : r.error.message);
    router.refresh();
  }
  if (view.paymentProcessing) return <p className="rounded-[10px] bg-[#fff4e0] p-3 text-[13.5px] text-[#7a4a00]">{L("A payment is being processed. Please do not pay again; this page updates once it is confirmed.", "एक भुगतान प्रक्रिया में है। कृपया दोबारा भुगतान न करें; पुष्टि होते ही यहाँ दिखेगा।")}</p>;
  if (!view.canPayOnline && !hospital && !msg) return null;
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {view.canPayOnline && <button type="button" onClick={online} disabled={Boolean(busy)} className="btn-pill primary !h-11 !text-[14px]">{busy === "online" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CreditCard className="size-4" aria-hidden />}{L(`Pay Now (${formatINR(view.feePaise)})`, `अभी भुगतान करें (${formatINR(view.feePaise)})`)}</button>}
        {hospital && <button type="button" onClick={atHospital} disabled={Boolean(busy)} className="btn-pill outline !h-11 !text-[14px]"><Hospital className="size-4" aria-hidden />{L("Pay at Hospital", "अस्पताल में भुगतान")}</button>}
      </div>
      {msg && <p role="status" className="mt-2 text-[13.5px] text-body">{msg}</p>}
    </div>
  );
}
