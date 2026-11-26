"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/http";

export function PortalLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState(""); const [code, setCode] = useState(""); const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const [msg, setMsg] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setMsg(null); setBusy(true);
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
    router.refresh();
  }
  return (
    <div className="card mx-auto max-w-md p-8">
      <h1 className="text-[24px] font-semibold text-navy">Patient portal</h1>
      <p className="mt-2 text-[14.5px]">See your appointments, request changes and manage notification preferences. Medical reports are not available here.</p>
      {err && <p role="alert" className="mt-4 rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{err}</p>}
      {msg && <p role="status" className="mt-4 rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">{msg}</p>}
      {stage === "phone" ? (
        <form onSubmit={send} className="mt-5 space-y-4" noValidate>
          <div><label className="label" htmlFor="pp">Mobile number used for booking</label><input id="pp" className="field" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
          <label className="flex items-start gap-3 text-[14px]"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 accent-[#192273]" />I agree that a one-time code is sent to this number by SMS and that the portal shows my appointments, as described in the privacy notice.</label>
          <button className="btn-pill primary w-full justify-center" disabled={busy || !consent}>Send code</button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-5 space-y-4" noValidate>
          <div><label className="label" htmlFor="oc">6-digit code</label><input id="oc" className="field text-center font-mono text-[22px] tracking-[0.4em]" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required /></div>
          <button className="btn-pill primary w-full justify-center" disabled={busy || code.length !== 6}>Verify & sign in</button>
          <button type="button" className="w-full text-sm text-blue-1 underline" onClick={() => { setStage("phone"); setCode(""); }}>Use a different number</button>
        </form>
      )}
    </div>
  );
}
