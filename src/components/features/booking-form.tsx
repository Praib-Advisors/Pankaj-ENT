"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Loader2, Phone, CalendarCheck } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import type { BookingOptions, Preselect } from "@/lib/server/booking-options";
import { WINDOW_LABEL, fmt12, formatDate, timeText, whatsappRequestText, whatsappUrl, type TimeWindow } from "@/lib/appointments";
import { apiFetch } from "@/lib/http";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { useTurnstile } from "./turnstile";

interface Availability { mode: "preference" | "slot"; windows?: { key: TimeWindow; available: boolean }[]; slots?: { session: string; start: string; end: string; available: boolean }[] }
interface Saved { reference: string; status: string; date: string; startTime: string; session: string; requestMode: string; anyDoctor: boolean }

const istToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const newKey = () => `${crypto.randomUUID()}-${Date.now().toString(36)}`;
const digits = (v: string) => v.replace(/[\s()-]/g, "").replace(/^\+?91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");

const pill = "flex min-h-12 cursor-pointer items-center justify-center rounded-full border px-3 text-center text-[14.5px] font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-teal peer-disabled:cursor-not-allowed peer-disabled:opacity-45";
const pillOff = "border-lavender-2 bg-white text-ink hover:border-blue-2";
const pillOn = "border-navy bg-navy text-white";
const waButton = "btn-pill w-full justify-center bg-[#0f7a41] text-white hover:bg-[#0c6636]";

export function BookingForm({ lang, options, preselect, advanceDays, bookingOpen, phone, phoneDisplay, whatsapp, entryPoint, autoDate = false }: {
  lang: Lang; options: BookingOptions; preselect: Preselect; advanceDays: number; bookingOpen: boolean;
  phone: string; phoneDisplay: string; whatsapp: string; entryPoint?: string;
  /** Starts on tomorrow's date so the time buttons are ready at once (booking page). */
  autoDate?: boolean;
}) {
  const hi = lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const [speciality, setSpeciality] = useState(preselect.speciality);
  const [doctorId, setDoctorId] = useState(preselect.doctorId);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [timesError, setTimesError] = useState(false);
  const [reload, setReload] = useState(0);
  const [form, setForm] = useState({ name: "", age: "", phone: "", visitType: "new" as "new" | "follow_up", message: "", consent: false, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [copied, setCopied] = useState(false);
  const [today, setToday] = useState("");
  const idem = useRef("");
  const busy = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const captcha = useTurnstile(lang);

  // Dates depend on the visitor's clock, so they are filled in after hydration.
  // A date picked in the ENT Assistant is used when it is still bookable; otherwise the booking page starts on tomorrow.
  const wantedTime = useRef(preselect.time ?? "");
  useEffect(() => {
    queueMicrotask(() => {
      idem.current = newKey(); const now = istToday(); setToday(now);
      const pick = preselect.date && preselect.date >= now && preselect.date <= addDays(now, advanceDays) ? preselect.date : "";
      if (pick) setDate(pick); else if (autoDate) setDate(addDays(now, 1));
    });
  }, [autoDate, preselect.date, advanceDays]);
  const days = useMemo(() => (today ? Array.from({ length: Math.min(advanceDays, 60) + 1 }, (_, i) => addDays(today, i)) : []), [today, advanceDays]);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) { setLoadingTimes(true); setTimesError(false); setAvailability(null); setTime(""); } });
    apiFetch<Availability>(`/api/public/availability?for=booking&doctor=${encodeURIComponent(doctorId)}&date=${date}`).then((r) => {
      if (cancelled) return;
      if (r.ok) setAvailability(r.data); else setTimesError(true);
      setLoadingTimes(false);
    });
    return () => { cancelled = true; };
  }, [date, doctorId, reload]);

  const department = options.departments.find((d) => `dept:${d.id}` === speciality || d.services.some((s) => `trt:${s.id}` === speciality));
  const service = department?.services.find((s) => `trt:${s.id}` === speciality);
  const specialityLabel = service?.name ?? department?.name ?? L("General ENT Consultation", "सामान्य ईएनटी कंसल्टेशन");
  const doctorLabel = options.doctors.find((d) => d.id === doctorId)?.name ?? L("Any available doctor", "कोई भी उपलब्ध डॉक्टर");
  const preference = availability?.mode !== "slot";
  const choices = availability
    ? availability.mode === "preference"
      ? (availability.windows ?? []).map((w) => ({ value: w.key as string, label: WINDOW_LABEL[w.key][lang], available: w.available }))
      : (availability.slots ?? []).map((s) => ({ value: s.start, label: `${fmt12(s.start)} ${L("to", "से")} ${fmt12(s.end)}`, available: s.available }))
    : [];
  const noneOpen = Boolean(availability) && !choices.some((c) => c.available);
  // The time picked in the ENT Assistant is selected once that date's times load, if it is still open.
  useEffect(() => {
    const want = wantedTime.current;
    if (!availability || !want) return;
    wantedTime.current = "";
    const open = availability.mode === "preference" ? (availability.windows ?? []).some((w) => w.key === want && w.available) : (availability.slots ?? []).some((s) => s.start === want && s.available);
    if (open) queueMicrotask(() => setTime(want));
  }, [availability]);

  function validate() {
    const e: Record<string, string> = {};
    if (!date) e.date = L("Choose a preferred date", "पसंदीदा तारीख चुनें");
    if (!time) e.window = L("Choose a preferred time", "पसंदीदा समय चुनें");
    const name = form.name.trim();
    if (name.length < 2) e.name = L("Enter the patient's full name", "मरीज़ का पूरा नाम लिखें");
    else if (!/^[\p{L}\p{M} .'-]+$/u.test(name)) e.name = L("Use letters only (no digits or symbols)", "नाम में सिर्फ़ अक्षर लिखें");
    if (!/^\d{1,3}$/.test(form.age.trim()) || Number(form.age) > 120) e.age = L("Enter age in years", "उम्र सालों में लिखें");
    if (!/^[6-9]\d{9}$/.test(digits(form.phone))) e.phone = L("Enter a valid 10-digit mobile number", "सही 10 अंकों का मोबाइल नंबर लिखें");
    if (!form.consent) e.consent = L("Please give consent so we can contact you", "संपर्क के लिए सहमति ज़रूरी है");
    setErrors(e);
    if (Object.keys(e).length) requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus());
    return Object.keys(e).length === 0;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (busy.current || !validate()) return;
    busy.current = true; setSubmitting(true); setApiError(null);
    const r = await apiFetch<Saved>("/api/public/appointments", {
      body: {
        idempotencyKey: idem.current, specialityId: department?.id ?? null, treatmentId: service?.id ?? null, doctorId, date,
        ...(preference ? { window: time } : { startTime: time }),
        name: form.name, age: Number(form.age), phone: form.phone, visitType: form.visitType, message: form.message, consent: true,
        locale: lang, entryPoint, website: form.website, turnstileToken: captcha.token,
      },
    });
    busy.current = false; setSubmitting(false);
    if (r.ok) { setSaved(r.data); requestAnimationFrame(() => doneRef.current?.focus()); return; }
    captcha.reset();
    if (r.status === 0) { setApiError(L("Network problem. Please try again; your request will not be duplicated.", "नेटवर्क समस्या। दोबारा कोशिश करें; रिक्वेस्ट दो बार नहीं जाएगी।")); return; }
    if (r.error.issues) setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path, i.message])));
    const known: Record<string, string> = {
      duplicate_booking: L("This mobile number already has an active request with this doctor on that date. Check its status or call us.", "इस मोबाइल नंबर से इसी डॉक्टर और तारीख की रिक्वेस्ट पहले से दर्ज है। स्थिति देखें या कॉल करें।"),
      slot_full: L("That time is now full. Please choose another.", "यह समय अब भर गया है। दूसरा समय चुनें।"),
      slot_unavailable: L("That time is not open on this date. Please choose another.", "इस तारीख पर यह समय उपलब्ध नहीं है। दूसरा चुनें।"),
      too_many_requests_for_number: L("Too many requests for this mobile number today. Please call the hospital.", "इस नंबर से आज बहुत ज़्यादा रिक्वेस्ट हो चुकी हैं। कृपया अस्पताल को कॉल करें।"),
      rate_limited: L("Too many requests. Please wait a few minutes or call the hospital.", "बहुत ज़्यादा रिक्वेस्ट। कुछ मिनट बाद कोशिश करें या कॉल करें।"),
    };
    setApiError(known[r.error.code] ?? r.error.message ?? L("We could not save your request. Please call the hospital.", "रिक्वेस्ट सेव नहीं हो सकी। कृपया अस्पताल को कॉल करें।"));
    if (r.error.code === "slot_full" || r.error.code === "slot_unavailable") setReload((n) => n + 1);
  }

  function another() {
    idem.current = newKey(); setSaved(null); setCopied(false); setDate(autoDate ? addDays(istToday(), 1) : ""); setTime(""); setAvailability(null); setErrors({});
    setForm({ name: "", age: "", phone: "", visitType: "new", message: "", consent: false, website: "" });
  }

  const call = (
    <a href={`tel:${phone}`} className="btn-pill outline w-full justify-center"><Phone className="size-4" aria-hidden />{L("Call Hospital", "अस्पताल को कॉल करें")}</a>
  );

  if (!bookingOpen) {
    return <div className="card p-8 text-center"><p className="text-[17px]">{L("Online booking is currently unavailable. Please call the hospital.", "ऑनलाइन बुकिंग अभी उपलब्ध नहीं है। कृपया अस्पताल को कॉल करें।")}</p><a href={`tel:${phone}`} className="btn-pill primary mt-5"><Phone className="size-4" aria-hidden />{phoneDisplay}</a></div>;
  }

  if (saved) {
    const requested = timeText({ request_mode: saved.requestMode, session: saved.session, start_time: saved.startTime }, lang);
    const message = whatsappRequestText({ reference: saved.reference, name: form.name.trim(), doctor: doctorLabel, date: formatDate(saved.date, lang), time: requested }, lang);
    const rows: [string, string][] = [
      [L("Speciality", "डिपार्टमेंट / सेवा"), specialityLabel],
      [L("Preferred doctor", "पसंदीदा डॉक्टर"), doctorLabel],
      [L("Requested date", "चुनी हुई तारीख"), formatDate(saved.date, lang)],
      [L("Requested time", "चुना हुआ समय"), requested],
      [L("Current status", "मौजूदा स्थिति"), L("Pending: awaiting hospital confirmation", "बाकी: अस्पताल से कन्फ़र्म होना")],
    ];
    return (
      <div className="card min-w-0 p-5 md:p-8" data-testid="booking-confirmation">
        <div className="text-center" role="status">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-teal/15 text-teal-strong"><Check className="size-8" aria-hidden /></span>
          <h2 ref={doneRef} tabIndex={-1} className="mt-4 text-[24px] font-semibold text-navy outline-none md:text-[26px]">{L("Appointment request received", "अपॉइंटमेंट रिक्वेस्ट मिल गई")}</h2>
          <p className="mx-auto mt-2 max-w-lg text-[15px]">{L("Your appointment is not confirmed yet. The hospital will contact you to confirm it.", "आपका अपॉइंटमेंट अभी पक्का नहीं है। कन्फ़र्म करने के लिए अस्पताल आपसे संपर्क करेगा।")}</p>
        </div>
        <div className="mt-6 rounded-[12px] border-2 border-dashed border-teal bg-page p-4 text-center">
          <p className="text-[13px] font-medium uppercase tracking-wide text-teal-strong">{L("Reference number", "रेफरेंस नंबर")}</p>
          <p className="mt-1 select-all font-mono text-[24px] font-bold tracking-wider text-navy md:text-[28px]" data-testid="reference">{saved.reference}</p>
        </div>
        <dl className="mt-5 divide-y divide-lavender rounded-[12px] border border-lavender text-[15px]">
          {rows.map(([k, v]) => <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_1fr]"><dt className="text-body">{k}</dt><dd className="font-semibold text-ink">{v}</dd></div>)}
        </dl>
        <section className="mt-6 rounded-[12px] bg-page p-4" aria-labelledby="wa-h">
          <h3 id="wa-h" className="text-[16px] font-semibold text-ink">{L("Send it on WhatsApp (optional)", "व्हाट्सऐप पर भेजें (वैकल्पिक)")}</h3>
          <p className="mt-1 text-[14px] leading-6">{L("Your request is already saved. WhatsApp opens with this message; review it and press send yourself.", "आपकी रिक्वेस्ट सेव हो गई है। व्हाट्सऐप इस मैसेज के साथ खुलेगा; जाँचकर स्वयं भेजें।")}</p>
          <details className="mt-2"><summary className="flex min-h-11 cursor-pointer items-center text-[14px] font-medium text-navy">{L("See the message", "मैसेज देखें")}</summary>
            <pre className="whitespace-pre-wrap break-words rounded-[10px] border border-lavender-2 bg-white p-3 font-sans text-[13.5px] leading-6 text-ink" data-testid="wa-preview">{message}</pre>
          </details>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <a href={whatsappUrl(whatsapp, message)} target="_blank" rel="noopener noreferrer" className={waButton} data-testid="wa-continue"><WhatsAppIcon className="size-5" />{L("Continue on WhatsApp", "व्हाट्सऐप पर जारी रखें")}</a>
            <button type="button" className="btn-pill outline w-full justify-center" onClick={() => { navigator.clipboard?.writeText(message).then(() => setCopied(true), () => setCopied(false)); }}><Copy className="size-4" aria-hidden />{copied ? L("Copied", "कॉपी हो गया") : L("Copy message", "मैसेज कॉपी करें")}</button>
          </div>
          <p className="mt-3 text-[13px] text-body">{L(`If WhatsApp does not open, send the copied message to ${phoneDisplay} or call us.`, `व्हाट्सऐप न खुले तो कॉपी किया मैसेज ${phoneDisplay} पर भेजें या कॉल करें।`)}</p>
        </section>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link href={`${hi ? "/hi" : ""}/appointment-status/?ref=${saved.reference}`} className="btn-pill primary w-full justify-center">{L("Check status", "स्थिति देखें")}</Link>
          {call}
        </div>
        <p className="mt-4 text-center text-[14px]">{L("Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल")} · <a href={`tel:${phone}`} className="font-semibold text-navy">{phoneDisplay}</a></p>
        <p className="mt-2 text-center"><button type="button" onClick={another} className="min-h-11 text-[14px] text-blue-1 underline">{L("Book another appointment", "एक और अपॉइंटमेंट बुक करें")}</button></p>
      </div>
    );
  }

  const err = (k: string) => (errors[k] ? <p id={`bk-${k}-e`} className="mt-1 text-[13.5px] text-alert">{errors[k]}</p> : null);
  const aria = (k: string) => ({ "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `bk-${k}-e` : undefined });

  return (
    <div className="card min-w-0 p-5 md:p-8">
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-4">
        {apiError && <p role="alert" className="rounded-[8px] bg-[#fff1f1] p-3 text-[14.5px] text-[#9b1c1c]">{apiError}</p>}
        <div>
          <label htmlFor="bk-name" className="label">{L("Patient's full name", "मरीज़ का पूरा नाम")} *</label>
          <input id="bk-name" className="field" autoComplete="name" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} {...aria("name")} />
          {err("name")}
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
          <div>
            <label htmlFor="bk-age" className="label">{L("Age", "उम्र")} *</label>
            <input id="bk-age" className="field" inputMode="numeric" maxLength={3} placeholder={L("Years", "साल")} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })} {...aria("age")} />
            {err("age")}
          </div>
          <div className="min-w-0">
            <label htmlFor="bk-phone" className="label">{L("Mobile number", "मोबाइल नंबर")} *</label>
            <input id="bk-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} placeholder={L("10-digit mobile", "10 अंकों का मोबाइल")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} {...aria("phone")} />
            {err("phone")}
          </div>
        </div>
          <div className="min-w-0">
            <label htmlFor="bk-speciality" className="label">{L("Speciality", "डिपार्टमेंट / सेवा")}</label>
            <select id="bk-speciality" className="field" value={speciality} onChange={(e) => setSpeciality(e.target.value)}>
              <option value="general">{L("General ENT Consultation", "सामान्य ईएनटी कंसल्टेशन")}</option>
              {options.departments.map((d) => (
                <optgroup key={d.id} label={d.name}>
                  <option value={`dept:${d.id}`}>{d.name} {L("(any service)", "(कोई भी सेवा)")}</option>
                  {d.services.map((s) => <option key={s.id} value={`trt:${s.id}`}>{s.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        <div>
          <label htmlFor="bk-date" className="label">{L("Preferred date", "पसंदीदा तारीख")} *</label>
          <select id="bk-date" className="field" value={date} onChange={(e) => setDate(e.target.value)} {...aria("date")}>
            <option value="">{L("Choose a date", "तारीख चुनें")}</option>
            {days.map((d, i) => <option key={d} value={d}>{formatDate(d, lang)}{i === 0 ? ` (${L("today", "आज")})` : ""}</option>)}
          </select>
          {err("date")}
        </div>
        <fieldset>
          <legend className="label">{availability?.mode === "slot" ? L("Available time", "उपलब्ध समय") : L("Preferred time", "पसंदीदा समय")} *</legend>
          <div aria-live="polite">
            {!date && <p className="text-[14px] text-body">{L("Choose a date first.", "पहले तारीख चुनें।")}</p>}
            {loadingTimes && <p className="flex items-center gap-2 text-[14.5px]"><Loader2 className="size-4 animate-spin" aria-hidden />{L("Loading times…", "समय लोड हो रहा है…")}</p>}
            {timesError && <p role="alert" className="text-[14.5px] text-alert">{L("Could not load times.", "समय लोड नहीं हो सका।")} <button type="button" className="underline" onClick={() => setReload((n) => n + 1)}>{L("Retry", "दोबारा कोशिश करें")}</button></p>}
            {noneOpen && <p className="rounded-[8px] bg-page p-3 text-[14.5px]">{L("Nothing is open on this date. Please choose another date or call the hospital.", "इस तारीख पर समय उपलब्ध नहीं है। दूसरी तारीख चुनें या कॉल करें।")}</p>}
          </div>
          {choices.length > 0 && !noneOpen && (
            <div className={cn("grid gap-2", availability?.mode === "preference" ? "grid-cols-3" : "grid-cols-1 sm:grid-cols-2")}>
              {choices.map((c) => (
                <label key={c.value} className="block">
                  <input type="radio" name="time" value={c.value} checked={time === c.value} disabled={!c.available} onChange={() => setTime(c.value)} className="peer sr-only" data-invalid={Boolean(errors.window)} />
                  <span className={cn(pill, time === c.value ? pillOn : pillOff)}>{c.label}</span>
                </label>
              ))}
            </div>
          )}
          {availability?.mode === "preference" && !noneOpen && <p className="mt-2 text-[13px] text-body">{L("The hospital will confirm the exact time.", "सही समय अस्पताल बताएगा।")}</p>}
          {err("window")}
        </fieldset>
        <details className="rounded-[12px] border border-lavender px-4 py-1" open={preselect.doctorId !== "any"}>
          <summary className="flex min-h-11 cursor-pointer items-center text-[14.5px] font-medium text-navy">{L("Doctor, visit type, message (optional)", "डॉक्टर, विज़िट का प्रकार, मैसेज (वैकल्पिक)")}</summary>
          <div className="space-y-4 pb-3 pt-2">
          <div className="min-w-0">
            <label htmlFor="bk-doctor" className="label">{L("Preferred doctor", "पसंदीदा डॉक्टर")}</label>
            <select id="bk-doctor" className="field" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="any">{L("Any available doctor", "कोई भी उपलब्ध डॉक्टर")}</option>
              {options.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        <fieldset>
          <legend className="label">{L("Visit type", "विज़िट का प्रकार")}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["new", "follow_up"] as const).map((v) => (
              <label key={v} className="block">
                <input type="radio" name="visit" checked={form.visitType === v} onChange={() => setForm({ ...form, visitType: v })} className="peer sr-only" />
                <span className={cn(pill, form.visitType === v ? pillOn : pillOff)}>{v === "new" ? L("New patient", "नया मरीज़") : L("Follow-up visit", "फॉलो-अप विज़िट")}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="bk-message" className="label">{L("Message (optional)", "मैसेज (वैकल्पिक)")}</label>
          <textarea id="bk-message" className="field !min-h-[90px]" maxLength={500} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} {...aria("message")} />
          <p className="mt-1 text-[13px] text-body">{L("Please do not include medical reports.", "मेडिकल रिपोर्ट न लिखें।")}</p>
          {err("message")}
        </div>
          </div>
        </details>
        <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label></div>
        <div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px] leading-6">
            <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-[#192273]" {...aria("consent")} />
            <span>{L("The hospital may contact me by phone or WhatsApp about this request.", "इस रिक्वेस्ट के लिए अस्पताल मुझसे फ़ोन या व्हाट्सऐप पर संपर्क कर सकता है।")} <Link href={hi ? "/hi/privacy-policy/" : "/privacy-policy/"} className="text-blue-1 underline" target="_blank">{L("Privacy notice", "प्राइवेसी सूचना")}</Link></span>
          </label>
          {err("consent")}
        </div>
        {captcha.widget}
        <button type="submit" disabled={submitting || !captcha.ready || !today} aria-busy={submitting} className="btn-pill primary !h-[52px] w-full justify-center !text-[16px]">
          {submitting ? <><Loader2 className="size-5 animate-spin" aria-hidden />{L("Saving…", "सहेजा जा रहा है…")}</> : <><CalendarCheck className="size-5" aria-hidden />{L("Request Appointment", "अपॉइंटमेंट की रिक्वेस्ट भेजें")}</>}
        </button>
      </form>
      <div className="mt-5 border-t border-lavender pt-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {call}
          <a href={whatsappUrl(whatsapp, L("Hello Pankaj ENT Hospital, I would like to book an appointment.", "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट बुक करना है।"))} target="_blank" rel="noopener noreferrer" className={waButton}><WhatsAppIcon className="size-5" />{L("Book on WhatsApp", "व्हाट्सऐप से बुक करें")}</a>
        </div>
      </div>
    </div>
  );
}
