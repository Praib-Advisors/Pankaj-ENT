"use client";
// Sign-in by SMS one-time code. Shown only after the hospital enables the patient_sms_otp feature (SMS provider required).
import { useState } from "react";
import { apiFetch } from "@/lib/http";

export function OtpLogin({ lang, onDone }: { lang: "en" | "hi"; onDone: () => void }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [phone, setPhone] = useState(""); const [code, setCode] = useState(""); const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const [msg, setMsg] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    const r = await apiFetch<{ message: string; devCode?: string }>("/api/portal/otp/request", { body: { phone, consent } });
    setBusy(false);
    if (!r.ok) { setErr(r.error.issues?.[0]?.message ?? r.error.message); return; }
    setMsg(r.data.message + (r.data.devCode ? ` [DEV ONLY code: ${r.data.devCode}]` : "")); setStage("code");
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    const r = await apiFetch<{ ok: true }>("/api/portal/otp/verify", { body: { phone, code } });
    setBusy(false);
    if (!r.ok) { setErr(r.error.message); return; }
    onDone();
  }
  return (
    <div className="mt-4">
      {err && <p role="alert" className="mb-3 rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{err}</p>}
      {msg && <p role="status" className="mb-3 rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">{msg}</p>}
      {stage === "phone" ? (
        <form onSubmit={send} className="space-y-3" noValidate>
          <div><label className="label" htmlFor="otp-p">{L("Mobile number", "मोबाइल नंबर")}</label><input id="otp-p" className="field" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <label className="flex items-start gap-3 text-[14px]"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 accent-[#192273]" />{L("Send a one-time code to this number by SMS.", "इस नंबर पर SMS से एक बार का कोड भेजें।")}</label>
          <button className="btn-pill primary w-full justify-center" disabled={busy || !consent}>{L("Send code", "कोड भेजें")}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3" noValidate>
          <div><label className="label" htmlFor="otp-c">{L("6-digit code", "6 अंकों का कोड")}</label><input id="otp-c" className="field text-center font-mono text-[22px] tracking-[0.4em]" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></div>
          <button className="btn-pill primary w-full justify-center" disabled={busy || code.length !== 6}>{L("Verify and log in", "सत्यापित करके लॉगिन करें")}</button>
        </form>
      )}
    </div>
  );
}
