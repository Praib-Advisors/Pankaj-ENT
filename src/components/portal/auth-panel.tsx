"use client";
// Patient login and registration: mobile or email with a password. Used by the login pages and inside the booking steps,
// so a patient never loses the doctor, date and time they already chose.
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Loader2, LogIn, Mail, MessageSquare, Smartphone, UserPlus } from "lucide-react";
import { apiFetch } from "@/lib/http";
import type { PublicAccount } from "@/lib/portal";
import { cn } from "@/lib/utils";
import { useTurnstile } from "@/components/features/turnstile";
import { PasswordField } from "./fields";
import { errorText } from "./messages";
import { OtpLogin } from "./otp-login";

type Method = "mobile" | "email" | "otp";
const digits = (v: string) => v.replace(/[\s()-]/g, "").replace(/^\+?91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");

export function AuthPanel({ lang, initialMode = "login", onAuthed, otpEnabled = false, embedded = false }: {
  lang: "en" | "hi"; initialMode?: "login" | "register"; onAuthed: (a: PublicAccount, info: { registered: boolean; emailDelivery?: string | null }) => void; otpEnabled?: boolean; embedded?: boolean;
}) {
  const hi = lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [mode, setMode] = useState(initialMode);
  const [method, setMethod] = useState<Method>("mobile");
  const [f, setF] = useState({ fullName: "", mobile: "", email: "", password: "", confirm: "", remember: false, consent: false, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const captcha = useTurnstile(lang);
  const register = mode === "register";
  const identifier = method === "email" ? f.email.trim() : f.mobile.trim();

  function validate() {
    const e: Record<string, string> = {};
    if (register && f.fullName.trim().length < 2) e.fullName = L("Enter your full name", "अपना पूरा नाम लिखें");
    if (method === "mobile" && !/^[6-9]\d{9}$/.test(digits(f.mobile))) e.identifier = L("Enter a valid 10-digit mobile number", "मान्य 10 अंकों का मोबाइल नंबर लिखें");
    if (method === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.identifier = L("Enter a valid email address", "मान्य ईमेल पता लिखें");
    if (!f.password) e.password = L("Enter your password", "पासवर्ड लिखें");
    else if (register && (f.password.length < 8 || !/\p{L}/u.test(f.password) || !/\d/.test(f.password))) e.password = L("At least 8 characters with a letter and a number", "कम से कम 8 अक्षर, जिनमें एक अक्षर और एक अंक हो");
    if (register && f.password !== f.confirm) e.confirm = L("The passwords do not match", "पासवर्ड मेल नहीं खाते");
    if (register && !f.consent) e.consent = L("Please give consent to create the account", "अकाउंट बनाने के लिए सहमति आवश्यक है");
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault(); ev.stopPropagation();
    if (busy || !validate()) return;
    setBusy(true); setApiError(null);
    const common = { method, identifier, password: f.password, remember: f.remember, locale: lang, website: f.website, turnstileToken: captcha.token };
    const r = await apiFetch<{ account: PublicAccount; emailDelivery?: string | null }>(register ? "/api/portal/auth/register" : "/api/portal/auth/login", { body: register ? { ...common, fullName: f.fullName, confirm: f.confirm, consent: true } : common });
    setBusy(false);
    if (r.ok) { onAuthed(r.data.account, { registered: register, emailDelivery: r.data.emailDelivery }); return; }
    captcha.reset();
    if (r.error.issues) setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path, i.message])));
    else if (r.error.code === "weak_password") setErrors({ password: errorText(lang, r.error.code, r.error.message) });
    else setApiError(errorText(lang, r.status === 0 ? "network" : r.error.code, r.error.message));
  }

  const err = (k: string) => (errors[k] ? <p id={`au-${k}-e`} className="mt-1 text-[13.5px] text-alert">{errors[k]}</p> : null);
  const aria = (k: string) => ({ "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `au-${k}-e` : undefined });
  const tabs: [Method, string, typeof Smartphone][] = [["mobile", L("Mobile", "मोबाइल"), Smartphone], ["email", L("Email", "ईमेल"), Mail], ...(otpEnabled && !register ? [["otp", L("SMS code", "SMS कोड"), MessageSquare] as [Method, string, typeof Smartphone]] : [])];

  return (
    <div className={cn(embedded ? "rounded-[14px] border border-lavender p-4 sm:p-6" : "card mx-auto w-full max-w-[480px] p-6 md:p-8")} data-testid="auth-panel" data-mode={mode}>
      {!embedded && <Image src={hi ? "/media/brand/pankaj-ent-logo-hindi.webp" : "/media/brand/pankaj-ent-logo.webp"} alt={L("Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल")} width={hi ? 600 : 889} height={240} unoptimized className={cn("mx-auto mb-4 w-auto", hi ? "h-16" : "h-14")} />}
      <h2 className="text-center text-[22px] font-semibold text-ink">{register ? L("Create your patient account", "अपना पेशेंट अकाउंट बनाएँ") : L("Patient Login", "पेशेंट लॉगिन")}</h2>
      <p className="mt-1 text-center text-[14px] text-body">{register ? L("Use your mobile number or email. No SMS code is needed.", "मोबाइल नंबर या ईमेल से बनाएँ। किसी SMS कोड की आवश्यकता नहीं।") : L("Log in with your mobile number or email and password.", "मोबाइल नंबर या ईमेल और पासवर्ड से लॉगिन करें।")}</p>

      <div role="tablist" aria-label={L("Login method", "लॉगिन तरीका")} className={cn("mt-4 grid gap-1 rounded-full bg-page p-1", tabs.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {tabs.map(([m, text, Icon]) => (
          <button key={m} type="button" role="tab" aria-selected={method === m} onClick={() => { setMethod(m); setErrors({}); setApiError(null); }} data-testid={`tab-${m}`}
            className={cn("flex min-h-11 items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold", method === m ? "bg-navy text-white" : "text-navy hover:bg-white")}><Icon className="size-4" aria-hidden />{text}</button>
        ))}
      </div>

      {method === "otp" ? <OtpLogin lang={lang} onDone={async () => { const r = await apiFetch<{ account: PublicAccount | null }>("/api/portal/me"); if (r.ok && r.data.account) onAuthed(r.data.account, { registered: false }); }} /> : (
        <form onSubmit={submit} noValidate className="mt-4 space-y-3.5">
          {apiError && <p role="alert" className="rounded-[8px] bg-[#fff1f1] p-3 text-[14.5px] text-[#9b1c1c]">{apiError}</p>}
          {register && (
            <div><label htmlFor="au-name" className="label">{L("Full name", "पूरा नाम")}</label><input id="au-name" className="field" autoComplete="name" maxLength={80} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} {...aria("fullName")} />{err("fullName")}</div>
          )}
          {method === "mobile" ? (
            <div><label htmlFor="au-mobile" className="label">{L("Mobile number", "मोबाइल नंबर")}</label>
              <div className="flex gap-2"><span className="grid shrink-0 place-items-center rounded-[10px] border border-lavender-2 bg-page px-3 text-[15px] font-semibold text-navy" aria-hidden>+91</span>
                <input id="au-mobile" className="field min-w-0" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} placeholder={L("10-digit mobile", "10 अंकों का मोबाइल")} value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} {...aria("identifier")} /></div>{err("identifier")}</div>
          ) : (
            <div><label htmlFor="au-email" className="label">{L("Email address", "ईमेल पता")}</label><input id="au-email" className="field" type="email" autoComplete="email" maxLength={120} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} {...aria("identifier")} />{err("identifier")}</div>
          )}
          <PasswordField id="au-password" lang={lang} label={L("Password", "पासवर्ड")} value={f.password} onChange={(v) => setF({ ...f, password: v })} error={errors.password} autoComplete={register ? "new-password" : "current-password"} hint={register ? L("At least 8 characters, with a letter and a number.", "कम से कम 8 अक्षर, जिनमें एक अक्षर और एक अंक हो।") : undefined} />
          {register && <PasswordField id="au-confirm" lang={lang} label={L("Confirm password", "पासवर्ड दोबारा लिखें")} value={f.confirm} onChange={(v) => setF({ ...f, confirm: v })} error={errors.confirm} autoComplete="new-password" />}
          <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label></div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[14px]"><input type="checkbox" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} className="size-5 accent-[#192273]" />{L("Remember me", "मुझे याद रखें")}</label>
            {!register && <Link href={`${hi ? "/hi" : ""}/portal/forgot-password/`} className="text-[14px] text-blue-1 underline">{L("Forgot password?", "पासवर्ड भूल गए?")}</Link>}
          </div>
          {register && (
            <div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px] leading-6">
                <input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-[#192273]" {...aria("consent")} />
                <span>{L("I agree that the hospital may keep this account and my appointment details.", "मैं सहमत हूँ कि अस्पताल यह अकाउंट और मेरे अपॉइंटमेंट का विवरण रखे।")} <Link href={hi ? "/hi/privacy-policy/" : "/privacy-policy/"} target="_blank" className="text-blue-1 underline">{L("Privacy notice", "गोपनीयता सूचना")}</Link></span>
              </label>
              {err("consent")}
            </div>
          )}
          {captcha.widget}
          <button type="submit" disabled={busy || !captcha.ready} aria-busy={busy} className="btn-pill primary !h-[50px] w-full justify-center !text-[15.5px]" data-testid="auth-submit">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : register ? <UserPlus className="size-5" aria-hidden /> : <LogIn className="size-5" aria-hidden />}
            {register ? L("Create account", "अकाउंट बनाएँ") : L("Log in", "लॉगिन करें")}
          </button>
        </form>
      )}
      <p className="mt-4 text-center text-[14.5px]">
        {register ? L("Already have an account?", "पहले से अकाउंट है?") : L("New patient?", "नए मरीज़?")}{" "}
        <button type="button" onClick={() => { setMode(register ? "login" : "register"); setErrors({}); setApiError(null); if (method === "otp") setMethod("mobile"); }} className="min-h-11 font-semibold text-blue-1 underline" data-testid="auth-switch">{register ? L("Log in", "लॉगिन करें") : L("Create account", "अकाउंट बनाएँ")}</button>
      </p>
    </div>
  );
}
