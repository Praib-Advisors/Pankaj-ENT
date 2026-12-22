"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/http";
import { useTurnstile } from "./turnstile";
import type { Lang } from "@/i18n/dictionaries";

type EType = "contact" | "callback" | "insurance" | "ayushman" | "hearing_care" | "general";

/** `messagePrefix` tags the request for reception (e.g. "Dental appointment request") without a new enquiry type. */
export function EnquiryForm({ lang, type: initialType, allowTypeChoice, insurers = [], title, messagePrefix, submitLabel, compact }: { lang: Lang; type: EType; allowTypeChoice?: boolean; insurers?: string[]; title?: string; messagePrefix?: string; submitLabel?: string; /** Name and mobile only (callback banner). */ compact?: boolean }) {
  const hi = lang === "hi";
  const captcha = useTurnstile(lang);
  const [type, setType] = useState<EType>(initialType);
  const [f, setF] = useState({ name: "", phone: "", email: "", message: "", preferredTime: "", insurer: "", scheme: "private_insurance", hasCard: "", consent: false, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const L = (en: string, h: string) => (hi ? h : en);
  const types: { id: EType; label: string }[] = [
    { id: "contact", label: L("General enquiry", "सामान्य पूछताछ") }, { id: "callback", label: L("Request a call back", "कॉल बैक") },
    { id: "insurance", label: L("Insurance / TPA", "बीमा / टीपीए") }, { id: "ayushman", label: L("Ayushman Bharat", "आयुष्मान भारत") }, { id: "hearing_care", label: L("Hearing care", "सुनने से जुड़ी देखभाल") },
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = L("Enter your full name", "पूरा नाम लिखें");
    else if (!/^[\p{L}\p{M} .'-]+$/u.test(f.name.trim())) er.name = L("Use letters only (no digits or symbols)", "नाम में सिर्फ़ अक्षर लिखें");
    if (!/^[6-9]\d{9}$/.test(f.phone.replace(/[\s()-]/g, "").replace(/^\+?91/, "").replace(/^0/, ""))) er.phone = L("Enter a valid 10-digit mobile number", "सही 10 अंकों का मोबाइल नंबर लिखें");
    if (!f.consent) er.consent = L("Consent is required", "सहमति ज़रूरी है");
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true); setErr(null);
    const r = await apiFetch<{ id: string }>("/api/public/enquiries", {
      body: { type, name: f.name, phone: f.phone, email: f.email, message: messagePrefix ? `[${messagePrefix}] ${f.message}`.trim() : f.message, preferredTime: f.preferredTime, insurer: f.insurer, scheme: type === "insurance" ? f.scheme : undefined, hasCard: f.hasCard === "" ? undefined : f.hasCard === "yes", consent: true, locale: lang, website: f.website, turnstileToken: captcha.token },
    });
    setBusy(false);
    if (!r.ok) {
      captcha.reset();
      if (r.error.issues) setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path, i.message])));
      setErr(r.error.message);
      return;
    }
    setDone(r.data.id);
  }

  if (done) return (
    <div className="card p-8 text-center" role="status">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-teal/15 text-teal-strong"><Check className="size-7" aria-hidden /></span>
      <h3 className="mt-4 text-[22px] font-semibold text-navy">{L("Thank you, your enquiry has been received", "धन्यवाद, हमें आपकी पूछताछ मिल गई है")}</h3>
      <p className="mt-2">{L("Our team will contact you during working hours.", "हमारी टीम काम के समय में आपसे संपर्क करेगी।")} {L("Reference", "संदर्भ")}: <strong className="font-mono">{done}</strong></p>
    </div>
  );

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`eq-${k}`} className="label">{label}</label>
      <input id={`eq-${k}`} className="field" value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `eq-${k}-e` : undefined} {...props} />
      {errors[k] && <p id={`eq-${k}-e`} className="mt-1 text-[13.5px] text-alert">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className={compact ? "card p-4 md:p-5" : "card p-5 md:p-8"}>
      {title && <h3 className="mb-1 text-[22px] font-semibold text-ink">{title}</h3>}
      <p className={compact ? "mb-3 text-[12.5px] text-muted" : "mb-5 text-[13.5px] text-muted"}>{L("Please do not share medical reports or detailed medical history in this form.", "कृपया इस फ़ॉर्म में मेडिकल रिपोर्ट या पूरी मेडिकल हिस्ट्री साझा न करें।")}</p>
      {err && <p role="alert" className="mb-4 rounded-[8px] bg-[#fff1f1] p-3 text-[14.5px] text-[#9b1c1c]">{err}</p>}
      {allowTypeChoice && (
        <fieldset className="mb-5">
          <legend className="label">{L("Enquiry type", "पूछताछ का प्रकार")}</legend>
          <div className="flex flex-wrap gap-2">
            {types.map((x) => <label key={x.id} className={`cursor-pointer rounded-[8px] border px-3 py-2 text-[14px] ${type === x.id ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink"}`}><input type="radio" className="sr-only" name="etype" checked={type === x.id} onChange={() => setType(x.id)} />{x.label}</label>)}
          </div>
        </fieldset>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {field("name", `${L("Full name", "पूरा नाम")} *`, { autoComplete: "name" })}
        {field("phone", `${L("Mobile number", "मोबाइल नंबर")} *`, { type: "tel", inputMode: "numeric", autoComplete: "tel-national" })}
        {!compact && field("email", L("Email (optional)", "ईमेल (वैकल्पिक)"), { type: "email", autoComplete: "email" })}
        {!compact && (type === "callback" || type === "insurance" || type === "ayushman") ? field("preferredTime", L("Preferred time to call", "कॉल का पसंदीदा समय"), { placeholder: L("e.g. weekday mornings", "जैसे सप्ताह के दिन सुबह") }) : <div className="hidden md:block" />}
        {type === "insurance" && (
          <>
            <div>
              <label htmlFor="eq-insurer" className="label">{L("Insurer / TPA", "बीमा कंपनी / टीपीए")}</label>
              <input id="eq-insurer" list="insurer-list" className="field" value={f.insurer} onChange={(e) => setF({ ...f, insurer: e.target.value })} />
              <datalist id="insurer-list">{insurers.map((i) => <option key={i} value={i} />)}</datalist>
            </div>
            <div>
              <label htmlFor="eq-scheme" className="label">{L("Policy type", "पॉलिसी प्रकार")}</label>
              <select id="eq-scheme" className="field" value={f.scheme} onChange={(e) => setF({ ...f, scheme: e.target.value })}>
                <option value="private_insurance">{L("Individual / family health insurance", "व्यक्तिगत / पारिवारिक स्वास्थ्य बीमा")}</option>
                <option value="corporate">{L("Corporate / group policy", "कॉर्पोरेट / समूह पॉलिसी")}</option>
                <option value="other">{L("Other", "अन्य")}</option>
              </select>
            </div>
          </>
        )}
        {type === "ayushman" && (
          <fieldset>
            <legend className="label">{L("Do you have an Ayushman card?", "क्या आपके पास आयुष्मान कार्ड है?")}</legend>
            <div className="flex gap-3">{[["yes", L("Yes", "हाँ")], ["no", L("No / not sure", "नहीं / पता नहीं")]].map(([v, l]) => <label key={v} className="flex items-center gap-2 rounded-[8px] border border-lavender-2 px-3 py-2 text-[14.5px]"><input type="radio" name="card" checked={f.hasCard === v} onChange={() => setF({ ...f, hasCard: v! })} className="accent-[#192273]" />{l}</label>)}</div>
          </fieldset>
        )}
        {!compact && <div className="md:col-span-2">
          <label htmlFor="eq-message" className="label">{L("Message (optional)", "मैसेज (वैकल्पिक)")}</label>
          <textarea id="eq-message" className="field" maxLength={1000 - (messagePrefix ? messagePrefix.length + 3 : 0)} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        </div>}
        <div className="hidden" aria-hidden="true"><input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></div>
      </div>
      <label className={compact ? "mt-3 flex items-start gap-3 text-[13.5px] leading-5" : "mt-5 flex items-start gap-3 text-[14.5px] leading-6"}>
        <input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-1 size-5 shrink-0 accent-[#192273]" aria-invalid={!!errors.consent} />
        <span>{L("I agree that the hospital may use these details to respond to my enquiry, as described in the", "मैं सहमत हूँ कि अस्पताल मेरी पूछताछ का उत्तर देने के लिए इस जानकारी का इस्तेमाल कर सकता है, जैसा कि")} <Link href={hi ? "/hi/privacy-policy/" : "/privacy-policy/"} className="text-blue-1 underline" target="_blank">{L("privacy notice", "प्राइवेसी सूचना में बताया गया है")}</Link>.</span>
      </label>
      {errors.consent && <p className="mt-1 text-[13.5px] text-alert">{errors.consent}</p>}
      {captcha.widget}
      <button type="submit" disabled={busy || !captcha.ready} className={compact ? "btn-pill primary mt-4" : "btn-pill primary mt-6"}>{busy ? <><Loader2 className="size-4 animate-spin" aria-hidden />{L("Sending…", "भेजा जा रहा है…")}</> : submitLabel ?? L("Send enquiry", "पूछताछ भेजें")}</button>
    </form>
  );
}
