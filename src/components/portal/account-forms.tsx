"use client";
// Login page wrapper, forgot / reset password, email verification, logout and the profile forms.
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Clock, Loader2, LogOut, Mail, Smartphone } from "lucide-react";
import { apiFetch, type ApiError } from "@/lib/http";
import { localMobile, prettyMobile, type PublicAccount } from "@/lib/portal";
import { cn } from "@/lib/utils";
import { AuthPanel } from "./auth-panel";
import { PasswordField } from "./fields";
import { errorText } from "./messages";

type Lang = "en" | "hi";
const base = (l: Lang) => (l === "hi" ? "/hi" : "");
type Note = { tone: "ok" | "warn" | "bad"; text: string } | null;
function NoteBox({ note }: { note: Note }) {
  if (!note) return null;
  return <p role={note.tone === "bad" ? "alert" : "status"} className={cn("rounded-[10px] p-3 text-[14.5px]", note.tone === "ok" ? "bg-[#e6f6ec] text-[#0f6b38]" : note.tone === "warn" ? "bg-[#fff4e0] text-[#7a4a00]" : "bg-[#fff1f1] text-[#9b1c1c]")}>{note.text}</p>;
}
const failNote = (lang: Lang, e: ApiError): Note => ({ tone: "bad", text: e.issues?.[0]?.message ?? errorText(lang, e.code, e.message) });

/** Honest wording for what actually happened to an email. */
export function deliveryNote(lang: Lang, d: string): { tone: "ok" | "warn" | "bad"; text: string } {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  if (d === "sent") return { tone: "ok", text: L("The email has been sent. Please check your inbox and spam folder.", "ईमेल भेज दिया गया है। इनबॉक्स और स्पैम फ़ोल्डर देखें।") };
  if (d === "test_outbox") return { tone: "warn", text: L("Test mode: the email service is not configured, so nothing was delivered (saved to the local test outbox).", "टेस्ट मोड: ईमेल सेवा सेट नहीं है, इसलिए कुछ भेजा नहीं गया (लोकल टेस्ट आउटबॉक्स में सहेजा गया)।") };
  if (d === "limit") return { tone: "bad", text: L("The daily email limit has been reached. Please try again tomorrow.", "आज की ईमेल सीमा पूरी हो गई है। कल दोबारा कोशिश करें।") };
  if (d === "failed") return { tone: "bad", text: L("The email could not be sent. Please try again later.", "ईमेल नहीं भेजा जा सका। बाद में कोशिश करें।") };
  return { tone: "warn", text: L("Email is not available yet. Your account works without it.", "ईमेल सेवा अभी उपलब्ध नहीं है। आपका अकाउंट इसके बिना भी चलता है।") };
}

export function LoginScreen({ lang, next, mode, otpEnabled }: { lang: Lang; next: string; mode: "login" | "register"; otpEnabled: boolean }) {
  // A full navigation makes the server render the header and portal for the new session.
  return <AuthPanel lang={lang} initialMode={mode} otpEnabled={otpEnabled} onAuthed={() => window.location.assign(next)} />;
}

export function ForgotForm({ lang }: { lang: Lang }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [method, setMethod] = useState<"email" | "mobile">("email");
  const [value, setValue] = useState(""); const [busy, setBusy] = useState(false); const [note, setNote] = useState<Note>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setNote(null);
    const r = await apiFetch<{ delivery: string }>("/api/portal/auth/forgot", { body: { method, identifier: value, locale: lang } });
    setBusy(false);
    if (!r.ok) { setNote(failNote(lang, r.error)); return; }
    setNote(r.data.delivery === "email"
      ? { tone: "ok", text: L("If an account uses this email, a reset link has been sent to it. The link works for 60 minutes.", "अगर इस ईमेल से अकाउंट है, तो रीसेट लिंक भेज दिया गया है। लिंक 60 मिनट तक चलेगा।") }
      : { tone: "warn", text: L("Please call or visit the hospital. The reception will confirm your identity and give you a secure link to set a new password.", "कृपया अस्पताल को कॉल करें या आएँ। रिसेप्शन आपकी पहचान जाँचकर नया पासवर्ड बनाने का सुरक्षित लिंक देगा।") });
  }
  return (
    <div className="card mx-auto w-full max-w-[480px] p-6 md:p-8">
      <h1 className="text-center text-[22px] font-semibold text-ink">{L("Forgot password", "पासवर्ड भूल गए")}</h1>
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-page p-1">{(["email", "mobile"] as const).map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => { setMethod(m); setNote(null); setValue(""); }} className={cn("min-h-11 rounded-full text-[14.5px] font-semibold", method === m ? "bg-navy text-white" : "text-navy")}>{m === "email" ? L("Email", "ईमेल") : L("Mobile", "मोबाइल")}</button>)}</div>
      <form onSubmit={submit} className="mt-4 space-y-3.5" noValidate>
        <NoteBox note={note} />
        <div><label htmlFor="fp" className="label">{method === "email" ? L("Email address", "ईमेल पता") : L("Mobile number", "मोबाइल नंबर")}</label><input id="fp" className="field" type={method === "email" ? "email" : "tel"} value={value} onChange={(e) => setValue(e.target.value)} /></div>
        {method === "mobile" && <p className="text-[13.5px] text-body">{L("SMS codes are not in use. Mobile-only accounts are recovered with the hospital's help.", "SMS कोड चालू नहीं हैं। सिर्फ़-मोबाइल अकाउंट अस्पताल की मदद से वापस मिलता है।")}</p>}
        <button type="submit" disabled={busy || value.trim().length < 5} className="btn-pill primary w-full justify-center">{busy && <Loader2 className="size-4 animate-spin" aria-hidden />}{method === "email" ? L("Send reset link", "रीसेट लिंक भेजें") : L("How to recover", "वापस कैसे पाएँ")}</button>
      </form>
      <p className="mt-4 text-center text-[14px]"><Link href={`${base(lang)}/portal/login/`} className="text-blue-1 underline">{L("Back to login", "लॉगिन पर वापस")}</Link></p>
    </div>
  );
}

export function ResetForm({ lang, token }: { lang: Lang; token: string }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [note, setNote] = useState<Note>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setNote(null);
    if (password !== confirm) { setNote({ tone: "bad", text: L("The passwords do not match.", "पासवर्ड मेल नहीं खाते।") }); return; }
    setBusy(true);
    const r = await apiFetch<{ ok: true }>("/api/portal/auth/reset", { body: { token, password, confirm, locale: lang } });
    setBusy(false);
    if (!r.ok) { setNote(failNote(lang, r.error)); return; }
    setDone(true);
  }
  return (
    <div className="card mx-auto w-full max-w-[480px] p-6 md:p-8">
      <h1 className="text-center text-[22px] font-semibold text-ink">{L("Choose a new password", "नया पासवर्ड बनाएँ")}</h1>
      {done ? (
        <div className="mt-4 space-y-4 text-center"><NoteBox note={{ tone: "ok", text: L("Your password is changed. All devices were signed out.", "आपका पासवर्ड बदल गया। सभी डिवाइस से लॉगआउट कर दिया गया है।") }} /><Link href={`${base(lang)}/portal/login/`} className="btn-pill primary">{L("Log in", "लॉगिन करें")}</Link></div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3.5" noValidate>
          <NoteBox note={note} />
          <PasswordField id="rp" lang={lang} label={L("New password", "नया पासवर्ड")} value={password} onChange={setPassword} autoComplete="new-password" hint={L("At least 8 characters, with a letter and a number.", "कम से कम 8 अक्षर, जिनमें एक अक्षर और एक अंक हो।")} />
          <PasswordField id="rp2" lang={lang} label={L("Confirm new password", "नया पासवर्ड दोबारा")} value={confirm} onChange={setConfirm} autoComplete="new-password" />
          <button type="submit" disabled={busy || !password || !confirm || !token} className="btn-pill primary w-full justify-center">{busy && <Loader2 className="size-4 animate-spin" aria-hidden />}{L("Save new password", "नया पासवर्ड सहेजें")}</button>
        </form>
      )}
    </div>
  );
}

export function VerifyEmailForm({ lang, token }: { lang: Lang; token: string }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [note, setNote] = useState<Note>(null);
  async function confirmIt() {
    setBusy(true); setNote(null);
    const r = await apiFetch<{ ok: true }>("/api/portal/auth/verify-email", { body: { token, locale: lang } });
    setBusy(false);
    if (!r.ok) { setNote(failNote(lang, r.error)); return; }
    setDone(true); setNote({ tone: "ok", text: L("Your email is verified.", "आपका ईमेल कन्फ़र्म हो गया।") });
  }
  return (
    <div className="card mx-auto w-full max-w-[480px] space-y-4 p-6 text-center md:p-8">
      <Mail className="mx-auto size-10 text-teal-strong" aria-hidden />
      <h1 className="text-[22px] font-semibold text-ink">{L("Verify your email", "अपना ईमेल वेरिफ़ाई करें")}</h1>
      <NoteBox note={note} />
      {done ? <Link href={`${base(lang)}/portal/`} className="btn-pill primary">{L("Open my account", "मेरा अकाउंट खोलें")}</Link>
        : <button type="button" onClick={confirmIt} disabled={busy || !token} className="btn-pill primary" data-testid="confirm-email">{busy && <Loader2 className="size-4 animate-spin" aria-hidden />}{L("Confirm this email is mine", "कन्फ़र्म करें कि यह ईमेल मेरा है")}</button>}
    </div>
  );
}

export function ResendVerification({ lang }: { lang: Lang }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [busy, setBusy] = useState(false); const [note, setNote] = useState<Note>(null);
  async function send() {
    setBusy(true); setNote(null);
    const r = await apiFetch<{ delivery: string }>("/api/portal/auth/resend-verification", { body: { locale: lang } });
    setBusy(false);
    setNote(r.ok ? deliveryNote(lang, r.data.delivery) : failNote(lang, r.error));
  }
  return <div className="space-y-2"><button type="button" onClick={send} disabled={busy} className="btn-pill outline !h-10 !text-[13.5px]" data-testid="resend-verification">{L("Resend verification email", "वेरिफिकेशन ईमेल फिर भेजें")}</button><NoteBox note={note} /></div>;
}

export function LogoutButton({ lang, all = false }: { lang: Lang; all?: boolean }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return <button type="button" disabled={busy} onClick={async () => { setBusy(true); await apiFetch("/api/portal/auth/logout", { body: { all } }); window.dispatchEvent(new Event("pent:auth")); router.replace(`${base(lang)}/portal/login/`); router.refresh(); }} className="btn-pill outline !h-10 !text-[14px]" data-testid={all ? "logout-all" : "logout"}><LogOut className="size-4" aria-hidden />{all ? L("Log out on all devices", "सभी डिवाइस से लॉगआउट") : L("Log out", "लॉगआउट")}</button>;
}

function Badge({ ok, lang }: { ok: boolean; lang: Lang }) {
  return ok ? <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f6ec] px-2.5 py-0.5 text-[12px] font-semibold text-[#0f6b38]"><BadgeCheck className="size-3.5" aria-hidden />{lang === "hi" ? "कन्फ़र्म" : "Verified"}</span>
    : <span className="inline-flex items-center gap-1 rounded-full bg-[#fff4e0] px-2.5 py-0.5 text-[12px] font-semibold text-[#8a5300]"><Clock className="size-3.5" aria-hidden />{lang === "hi" ? "कन्फ़र्म नहीं" : "Not verified"}</span>;
}

type Kind = "email" | "mobile";
function IdentifierRow({ lang, kind, account }: { lang: Lang; kind: Kind; account: PublicAccount }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const router = useRouter();
  const [open, setOpen] = useState(false); const [value, setValue] = useState(""); const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false); const [note, setNote] = useState<Note>(null);
  const email = kind === "email";
  const current = email ? account.email : account.phone; const verified = email ? account.emailVerified : account.phoneVerified; const pending = email ? account.pendingEmail : account.pendingPhone;
  const Icon = email ? Mail : Smartphone;
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setNote(null);
    const r = await apiFetch<{ emailDelivery: string | null }>("/api/portal/identifier", { body: { kind, value, password, locale: lang } });
    setBusy(false);
    if (!r.ok) { setNote(failNote(lang, r.error)); return; }
    setNote(email ? deliveryNote(lang, r.data.emailDelivery ?? "") : { tone: "warn", text: L("Saved as pending. Ask the reception to verify the number; after that you can log in with it.", "सेव हो गया, पर अभी कन्फ़र्म होना बाकी है। रिसेप्शन से नंबर कन्फ़र्म कराएँ; उसके बाद आप इससे लॉगिन कर सकेंगे।") });
    setOpen(false); setValue(""); setPassword(""); router.refresh();
  }
  return (
    <div className="rounded-[12px] border border-lavender p-4" data-testid={`identifier-${kind}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 text-[15px] font-semibold text-ink"><Icon className="size-4 shrink-0 text-teal-strong" aria-hidden /><span className="break-all">{current ? (email ? current : prettyMobile(current)) : L("Not added", "जोड़ा नहीं गया")}</span></p>
        {current && <Badge ok={verified} lang={lang} />}
      </div>
      {pending && <p className="mt-2 text-[13.5px] text-[#7a4a00]">{L("Waiting to be verified:", "वेरिफिकेशन बाकी:")} <strong className="break-all">{email ? pending : prettyMobile(pending)}</strong></p>}
      {!email && current && !verified && <p className="mt-1 text-[13px] text-body">{L("The hospital can verify your number at the reception.", "अस्पताल रिसेप्शन पर आपका नंबर कन्फ़र्म कर सकता है।")}</p>}
      <div className="mt-3 flex flex-wrap items-start gap-2">
        <button type="button" onClick={() => { setOpen(!open); setNote(null); }} className="btn-pill outline !h-10 !text-[13.5px]" data-testid={`change-${kind}`}>{current ? L("Change", "बदलें") : email ? L("Add email", "ईमेल जोड़ें") : L("Add mobile", "मोबाइल जोड़ें")}</button>
        {email && (account.pendingEmail || (account.email && !account.emailVerified)) && <ResendVerification lang={lang} />}
      </div>
      {open && (
        <form onSubmit={save} className="mt-3 space-y-3 rounded-[10px] bg-page p-3" noValidate>
          <div><label className="label" htmlFor={`new-${kind}`}>{email ? L("New email", "नया ईमेल") : L("New mobile number", "नया मोबाइल नंबर")}</label><input id={`new-${kind}`} className="field" type={email ? "email" : "tel"} placeholder={email ? "" : localMobile(account.phone)} value={value} onChange={(e) => setValue(e.target.value)} /></div>
          {account.hasPassword && <PasswordField id={`pw-${kind}`} lang={lang} label={L("Your password (to confirm it is you)", "आपका पासवर्ड (कन्फ़र्म करने के लिए)")} value={password} onChange={setPassword} autoComplete="current-password" />}
          <button type="submit" disabled={busy || value.trim().length < 5} className="btn-pill primary !h-10 !text-[13.5px]">{L("Save", "सहेजें")}</button>
        </form>
      )}
      <div className="mt-2"><NoteBox note={note} /></div>
    </div>
  );
}

export function ProfileForms({ lang, account }: { lang: Lang; account: PublicAccount }) {
  const L = (en: string, h: string) => (lang === "hi" ? h : en);
  const router = useRouter();
  const [p, setP] = useState({ fullName: account.fullName, age: account.age?.toString() ?? "", gender: account.gender ?? "", language: account.language, notifyEmail: account.notifyEmail, notifyWhatsapp: account.notifyWhatsapp });
  const [pNote, setPNote] = useState<Note>(null);
  const [pw, setPw] = useState({ current: "", password: "", confirm: "" }); const [pwNote, setPwNote] = useState<Note>(null);
  const [busy, setBusy] = useState("");

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setBusy("p"); setPNote(null);
    const r = await apiFetch("/api/portal/profile", { body: { ...p, age: p.age === "" ? "" : Number(p.age) } });
    setBusy("");
    if (!r.ok) { setPNote(failNote(lang, r.error)); return; }
    setPNote({ tone: "ok", text: L("Profile saved.", "प्रोफ़ाइल सहेजी गई।") }); router.refresh();
  }
  async function savePassword(e: React.FormEvent) {
    e.preventDefault(); setPwNote(null);
    if (pw.password !== pw.confirm) { setPwNote({ tone: "bad", text: L("The new passwords do not match.", "नए पासवर्ड मेल नहीं खाते।") }); return; }
    setBusy("pw");
    const r = await apiFetch("/api/portal/password", { body: pw });
    setBusy("");
    if (!r.ok) { setPwNote(failNote(lang, r.error)); return; }
    setPw({ current: "", password: "", confirm: "" }); setPwNote({ tone: "ok", text: L("Password changed. Other devices were signed out.", "पासवर्ड बदल गया। अन्य डिवाइस से लॉगआउट कर दिया गया।") });
  }
  const card = "card p-5 md:p-6";

  return (
    <div className="space-y-5">
      <form onSubmit={saveProfile} className={card} noValidate>
        <h2 className="text-[18px] font-semibold text-ink">{L("Your details", "आपकी जानकारी")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="pf-name">{L("Full name", "पूरा नाम")}</label><input id="pf-name" className="field" value={p.fullName} maxLength={80} onChange={(e) => setP({ ...p, fullName: e.target.value })} /></div>
          <div><label className="label" htmlFor="pf-age">{L("Age", "उम्र")}</label><input id="pf-age" className="field" inputMode="numeric" maxLength={3} value={p.age} onChange={(e) => setP({ ...p, age: e.target.value.replace(/\D/g, "") })} /></div>
          <div><label className="label" htmlFor="pf-gender">{L("Gender (optional)", "लिंग (वैकल्पिक)")}</label><select id="pf-gender" className="field" value={p.gender} onChange={(e) => setP({ ...p, gender: e.target.value as typeof p.gender })}><option value="">{L("Select", "चुनें")}</option><option value="female">{L("Female", "महिला")}</option><option value="male">{L("Male", "पुरुष")}</option><option value="other">{L("Other", "अन्य")}</option></select></div>
          <div><label className="label" htmlFor="pf-lang">{L("Preferred language", "पसंदीदा भाषा")}</label><select id="pf-lang" className="field" value={p.language} onChange={(e) => setP({ ...p, language: e.target.value as Lang })}><option value="en">English</option><option value="hi">हिन्दी</option></select></div>
          <div className="flex flex-col justify-end gap-1 text-[14px]">
            <label className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-4 accent-[#192273]" checked={p.notifyEmail} onChange={(e) => setP({ ...p, notifyEmail: e.target.checked })} />{L("Appointment emails", "अपॉइंटमेंट ईमेल")}</label>
            <label className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-4 accent-[#192273]" checked={p.notifyWhatsapp} onChange={(e) => setP({ ...p, notifyWhatsapp: e.target.checked })} />{L("WhatsApp messages (if the hospital enables them)", "व्हाट्सऐप मैसेज (अगर अस्पताल चालू करे)")}</label>
          </div>
        </div>
        <div className="mt-3 space-y-3"><NoteBox note={pNote} /><button type="submit" disabled={busy === "p"} className="btn-pill primary">{L("Save profile", "प्रोफ़ाइल सहेजें")}</button></div>
      </form>

      <section className={card} aria-labelledby="ids-h">
        <h2 id="ids-h" className="text-[18px] font-semibold text-ink">{L("Login details", "लॉगिन की जानकारी")}</h2>
        <p className="mt-1 text-[13.5px] text-body">{L("You can log in with either. A new email or mobile works only after it is verified.", "आप किसी से भी लॉगिन कर सकते हैं। नया ईमेल या मोबाइल वेरिफिकेशन के बाद ही चलेगा।")}</p>
        <div className="mt-3 grid items-start gap-3 lg:grid-cols-2"><IdentifierRow lang={lang} kind="mobile" account={account} /><IdentifierRow lang={lang} kind="email" account={account} /></div>
      </section>

      <form onSubmit={savePassword} className={card} noValidate>
        <h2 className="text-[18px] font-semibold text-ink">{account.hasPassword ? L("Change password", "पासवर्ड बदलें") : L("Set a password", "पासवर्ड बनाएँ")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {account.hasPassword && <PasswordField id="pw-cur" lang={lang} label={L("Current password", "मौजूदा पासवर्ड")} value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} autoComplete="current-password" />}
          <PasswordField id="pw-new" lang={lang} label={L("New password", "नया पासवर्ड")} value={pw.password} onChange={(v) => setPw({ ...pw, password: v })} autoComplete="new-password" />
          <PasswordField id="pw-con" lang={lang} label={L("Confirm new password", "नया पासवर्ड दोबारा")} value={pw.confirm} onChange={(v) => setPw({ ...pw, confirm: v })} autoComplete="new-password" />
        </div>
        <div className="mt-3 space-y-3"><NoteBox note={pwNote} /><button type="submit" disabled={busy === "pw" || !pw.password} className="btn-pill primary">{L("Update password", "पासवर्ड अपडेट करें")}</button></div>
      </form>

      <section className={cn(card, "flex flex-wrap gap-3")} aria-label={L("Sign out", "लॉगआउट")}><LogoutButton lang={lang} /><LogoutButton lang={lang} all /></section>
    </div>
  );
}
