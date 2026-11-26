"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, Loader2, Phone, CalendarDays, Sun, Moon, Sunset } from "lucide-react";
import type { Dict, Lang } from "@/i18n/dictionaries";
import { cn, formatINR } from "@/lib/utils";
import { apiFetch } from "@/lib/http";
import { useTurnstile } from "./turnstile";

export interface BookingDoctor { id: string; name: string; photo: string | null; qualifications: string; designation: string; specialityIds: string[]; feePaise: number | null }
export interface BookingSpeciality { id: string; name: string }
interface Slot { session: string; start: string; end: string; remaining: number; available: boolean }

function istToday(): string { return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); }
function addDays(d: string, n: number) { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function minutesBetween(a: string, b: string) { const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)); return m(b) - m(a); }
function fmt12(t: string) { const [h, m] = t.split(":").map(Number); const ap = (h ?? 0) >= 12 ? "PM" : "AM"; return `${((h ?? 0) % 12) || 12}:${String(m).padStart(2, "0")} ${ap}`; }

export function BookingFlow({ lang, t, specialities, doctors, defaultFeePaise, advanceDays, bookingOpen, phone, phoneDisplay, preselect, compact }: {
  lang: Lang; t: Dict["booking"]; specialities: BookingSpeciality[]; doctors: BookingDoctor[]; defaultFeePaise: number | null; advanceDays: number; bookingOpen: boolean;
  phone: string; phoneDisplay: string; preselect?: { specialityId?: string; doctorId?: string; treatmentId?: string }; compact?: boolean;
}) {
  const [step, setStep] = useState(1);
  const [spec, setSpec] = useState(preselect?.specialityId ?? "");
  const [doc, setDoc] = useState(preselect?.doctorId ?? "");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", visitType: "new" as "new" | "follow_up", consent: false, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<{ reference: string; status: string; date: string; startTime: string; session: string; doctor: string } | null>(null);
  const idem = useRef<string>("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hi = lang === "hi";
  const captcha = useTurnstile(lang);

  useEffect(() => { idem.current = crypto.randomUUID() + "-" + Date.now().toString(36); }, []);
  const docsForSpec = useMemo(() => doctors.filter((d) => !spec || d.specialityIds.includes(spec)), [doctors, spec]);
  const autoDoc = step === 2 && docsForSpec.length === 1 && !doc ? docsForSpec[0]!.id : null;
  if (autoDoc) setDoc(autoDoc);
  useEffect(() => { if (step > 1) headingRef.current?.focus(); }, [step]);

  const days = useMemo(() => Array.from({ length: Math.min(advanceDays, 21) + 1 }, (_, i) => addDays(istToday(), i)), [advanceDays]);
  const doctor = doctors.find((d) => d.id === doc);
  const fee = doctor?.feePaise ?? defaultFeePaise;

  useEffect(() => {
    if (!doc || !date) return;
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) { setLoadingSlots(true); setSlots(null); setSlot(null); } });
    apiFetch<{ slots?: Slot[] }>(`/api/public/availability?doctor=${encodeURIComponent(doc)}&date=${date}`).then((r) => {
      if (cancelled) return;
      setSlots(r.ok ? (r.data.slots ?? []) : []);
      setLoadingSlots(false);
    });
    return () => { cancelled = true; };
  }, [doc, date]);

  const validateDetails = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = hi ? "पूरा नाम लिखें" : "Enter the patient's full name";
    else if (!/^[\p{L}\p{M} .'-]+$/u.test(form.name.trim())) e.name = hi ? "नाम में केवल अक्षर लिखें" : "Use letters only (no digits or symbols)";
    const d = form.phone.replace(/[\s()-]/g, "").replace(/^\+?91/, "").replace(/^0/, "");
    if (!/^[6-9]\d{9}$/.test(d)) e.phone = hi ? "मान्य 10 अंकों का मोबाइल नंबर लिखें" : "Enter a valid 10-digit Indian mobile number";
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = hi ? "मान्य ईमेल लिखें" : "Enter a valid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  async function submit() {
    if (!form.consent) { setErrors({ consent: hi ? "सहमति आवश्यक है" : "Please confirm consent to continue" }); return; }
    setSubmitting(true); setApiError(null);
    const r = await apiFetch<{ reference: string; status: string; date: string; startTime: string; session: string; doctor: string }>("/api/public/appointments", {
      body: { idempotencyKey: idem.current, specialityId: spec || null, treatmentId: preselect?.treatmentId ?? null, doctorId: doc, date, startTime: slot!.start, name: form.name, phone: form.phone, email: form.email, visitType: form.visitType, consent: true, locale: lang, website: form.website, turnstileToken: captcha.token },
    });
    setSubmitting(false);
    if (!r.ok) captcha.reset();
    if (!r.ok) {
      if (r.status === 0) { setApiError(hi ? "नेटवर्क त्रुटि। कृपया दोबारा प्रयास करें; एक ही अनुरोध दोबारा नहीं बनेगा।" : "Network error. Please try again — your request will not be duplicated."); return; }
      if (r.error.issues) { setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path, i.message]))); setStep(4); }
      setApiError(r.error.message || t.unavailable);
      if (r.error.code === "slot_full" || r.error.code === "slot_unavailable") { setStep(3); setDate(""); }
      return;
    }
    setResult(r.data);
  }

  if (!bookingOpen) return <div className="card p-8 text-center"><p className="text-[17px]">{t.unavailable}</p><a href={`tel:${phone}`} className="btn-pill primary mt-5"><Phone className="size-4" />{phoneDisplay}</a></div>;

  if (result) {
    const statusHref = hi ? "/hi/appointment-status/" : "/appointment-status/";
    return (
      <div className="card p-6 text-center md:p-10" role="status" aria-live="polite">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-teal/15 text-teal-strong"><Check className="size-8" aria-hidden /></span>
        <h3 className="mt-4 text-[26px] font-semibold text-navy">{t.successTitle}</h3>
        <p className="mx-auto mt-2 max-w-lg">{t.successBody}</p>
        <div className="mx-auto mt-6 max-w-md rounded-[12px] border-2 border-dashed border-teal bg-page p-5">
          <p className="text-[13px] font-medium uppercase tracking-wide text-teal-strong">{t.reference}</p>
          <p className="mt-1 select-all font-mono text-[28px] font-bold tracking-wider text-navy">{result.reference}</p>
        </div>
        <dl className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3 text-left text-[15px]">
          <dt className="text-body">{t.status}</dt><dd className="font-semibold text-ink">{hi ? "अनुरोधित — पुष्टि लंबित" : "Requested — awaiting confirmation"}</dd>
          <dt className="text-body">{t.doctor}</dt><dd className="font-semibold text-ink">{result.doctor}</dd>
          <dt className="text-body">{t.date}</dt><dd className="font-semibold text-ink">{new Date(`${result.date}T00:00:00Z`).toLocaleDateString(hi ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</dd>
          <dt className="text-body">{t.session}</dt><dd className="font-semibold capitalize text-ink">{(t as Record<string, string>)[result.session] ?? result.session} · {fmt12(result.startTime)}</dd>
        </dl>
        <ol className="mx-auto mt-6 max-w-md list-decimal space-y-1 pl-5 text-left text-[14.5px]">
          <li>{hi ? "रिसेप्शन टीम पुष्टि के लिए आपको कॉल करेगी।" : "Reception will call you to confirm the time."}</li>
          <li>{hi ? "पुराने पर्चे और रिपोर्ट साथ लाएँ।" : "Bring previous prescriptions and reports."}</li>
          <li>{hi ? "स्थिति कभी भी रेफरेंस और मोबाइल नंबर से देखें।" : "Check status anytime with your reference and mobile number."}</li>
        </ol>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={statusHref} className="btn-pill primary">{t.checkStatus}</Link>
          <a href={`tel:${phone}`} className="btn-pill outline"><Phone className="size-4" />{phoneDisplay}</a>
        </div>
      </div>
    );
  }

  const steps = [t.speciality, t.doctor, t.date, t.details, t.review];
  const SessionIcon = ({ s }: { s: string }) => (s === "morning" ? <Sun className="size-5" aria-hidden /> : s === "evening" ? <Moon className="size-5" aria-hidden /> : <Sunset className="size-5" aria-hidden />);

  return (
    <div className={cn("card overflow-hidden", compact ? "" : "")}>
      <ol className="flex border-b border-lavender bg-page/60 text-[12.5px] font-medium md:text-[13.5px]" aria-label="Progress">
        {steps.map((s, i) => (
          <li key={s} className={cn("flex flex-1 items-center justify-center gap-1.5 px-1 py-3 text-center", i + 1 === step ? "text-navy" : i + 1 < step ? "text-teal-strong" : "text-muted")} aria-current={i + 1 === step ? "step" : undefined}>
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[12px]", i + 1 === step ? "bg-navy text-white" : i + 1 < step ? "bg-teal text-white" : "bg-lavender text-navy")}>{i + 1 < step ? <Check className="size-3.5" aria-hidden /> : i + 1}</span>
            <span className="hidden sm:inline">{s}</span>
          </li>
        ))}
      </ol>
      <div className="p-5 md:p-8">
        {apiError && <p role="alert" className="mb-5 rounded-[8px] bg-[#fff1f1] p-3 text-[14.5px] text-[#9b1c1c]">{apiError}</p>}

        {step === 1 && (
          <fieldset>
            <legend><h3 ref={headingRef} tabIndex={-1} className="text-[22px] font-semibold text-ink outline-none">{t.chooseSpeciality}</h3></legend>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {specialities.map((s) => (
                <label key={s.id} className={cn("flex cursor-pointer items-center gap-3 rounded-[10px] border p-4 text-[15.5px] font-medium transition-colors", spec === s.id ? "border-navy bg-navy/5 text-navy" : "border-lavender-2 hover:border-blue-2")}>
                  <input type="radio" name="spec" value={s.id} checked={spec === s.id} onChange={() => { setSpec(s.id); setDoc(""); }} className="size-4 accent-[#192273]" />
                  {s.name}
                </label>
              ))}
            </div>
            <div className="mt-7 flex justify-end"><button type="button" className="btn-pill primary" disabled={!spec} onClick={() => setStep(2)}>{t.next}</button></div>
          </fieldset>
        )}

        {step === 2 && (
          <fieldset>
            <legend><h3 ref={headingRef} tabIndex={-1} className="text-[22px] font-semibold text-ink outline-none">{t.chooseDoctor}</h3></legend>
            <div className="mt-5 grid gap-3">
              {docsForSpec.length === 0 && <p>{t.unavailable}</p>}
              {docsForSpec.map((d) => (
                <label key={d.id} className={cn("flex cursor-pointer items-center gap-4 rounded-[12px] border p-3 transition-colors", doc === d.id ? "border-navy bg-navy/5" : "border-lavender-2 hover:border-blue-2")}>
                  <input type="radio" name="doc" value={d.id} checked={doc === d.id} onChange={() => setDoc(d.id)} className="size-4 accent-[#192273]" />
                  {d.photo && <Image src={d.photo} alt="" width={64} height={64} className="size-16 rounded-full object-cover object-top" />}
                  <span><span className="block text-[17px] font-semibold text-ink">{d.name}</span><span className="block text-[14px] text-body">{d.qualifications}</span><span className="block text-[13px] text-muted">{d.designation}</span></span>
                </label>
              ))}
            </div>
            <div className="mt-7 flex justify-between"><button type="button" className="btn-pill outline" onClick={() => setStep(1)}><ChevronLeft className="size-4" />{t.back}</button><button type="button" className="btn-pill primary" disabled={!doc} onClick={() => setStep(3)}>{t.next}</button></div>
          </fieldset>
        )}

        {step === 3 && (
          <div>
            <h3 ref={headingRef} tabIndex={-1} className="text-[22px] font-semibold text-ink outline-none">{t.chooseDate}</h3>
            <div className="scrollbar-none -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0" role="radiogroup" aria-label={t.date}>
              {days.map((d) => {
                const dt = new Date(`${d}T00:00:00Z`);
                return (
                  <button key={d} type="button" role="radio" aria-checked={date === d} onClick={() => setDate(d)}
                    className={cn("flex w-[68px] shrink-0 flex-col items-center rounded-[10px] border py-2.5 text-center transition-colors", date === d ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink hover:border-blue-2")}>
                    <span className="text-[12px] uppercase">{dt.toLocaleDateString(hi ? "hi-IN" : "en-IN", { weekday: "short", timeZone: "UTC" })}</span>
                    <span className="text-[20px] font-semibold leading-tight">{dt.getUTCDate()}</span>
                    <span className="text-[11.5px]">{dt.toLocaleDateString(hi ? "hi-IN" : "en-IN", { month: "short", timeZone: "UTC" })}</span>
                  </button>
                );
              })}
            </div>
            <label className="mt-3 inline-flex items-center gap-2 text-[14px] text-body"><CalendarDays className="size-4" aria-hidden />{hi ? "या तारीख लिखें:" : "Or pick a date:"}
              <input type="date" className="field !h-10 !w-auto" min={days[0]} max={addDays(istToday(), advanceDays)} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>

            {date && (
              <div className="mt-6" aria-live="polite">
                <p className="mb-3 text-[15px] font-medium text-ink">{t.chooseSlot}</p>
                {loadingSlots && <p className="flex items-center gap-2 text-[15px]"><Loader2 className="size-4 animate-spin" aria-hidden />{t.loading}</p>}
                {slots && slots.length === 0 && <p className="rounded-[8px] bg-page p-4 text-[15px]">{t.noSlots}</p>}
                {slots && slots.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t.session}>
                    {slots.map((s) => (
                      <button key={s.start} type="button" role="radio" aria-checked={slot?.start === s.start} disabled={!s.available} onClick={() => setSlot(s)}
                        className={cn("flex items-center gap-3 rounded-[10px] border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50", slot?.start === s.start ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white hover:border-blue-2")}>
                        <span className={cn("grid size-10 place-items-center rounded-full", slot?.start === s.start ? "bg-white/15" : "bg-lavender text-navy")}><SessionIcon s={s.session} /></span>
                        <span>
                          <span className="block text-[16px] font-semibold capitalize">{(t as Record<string, string>)[s.session] ?? s.session}</span>
                          <span className="block text-[14px] opacity-85">{fmt12(s.start)} – {fmt12(s.end)}</span>
                          <span className="block text-[12.5px] opacity-80">{s.available ? `${s.remaining} ${t.remaining}` : t.full}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {slots && slots.some((s) => minutesBetween(s.start, s.end) >= 60) && <p className="mt-3 text-[13.5px] text-muted">{t.sessionRequestNote}</p>}
              </div>
            )}
            <div className="mt-7 flex justify-between"><button type="button" className="btn-pill outline" onClick={() => setStep(2)}><ChevronLeft className="size-4" />{t.back}</button><button type="button" className="btn-pill primary" disabled={!slot} onClick={() => setStep(4)}>{t.next}</button></div>
          </div>
        )}

        {step === 4 && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (validateDetails()) setStep(5); }}>
            <h3 ref={headingRef} tabIndex={-1} className="text-[22px] font-semibold text-ink outline-none">{t.details}</h3>
            <p className="mt-1 text-[14px] text-muted">{t.noReports}</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="bk-name" className="label">{t.name} *</label>
                <input id="bk-name" className="field" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} aria-describedby={errors.name ? "bk-name-e" : undefined} />
                {errors.name && <p id="bk-name-e" className="mt-1 text-[13.5px] text-alert">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="bk-phone" className="label">{t.phone} *</label>
                <input id="bk-phone" className="field" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "bk-phone-e" : undefined} />
                {errors.phone && <p id="bk-phone-e" className="mt-1 text-[13.5px] text-alert">{errors.phone}</p>}
              </div>
              <div>
                <label htmlFor="bk-email" className="label">{t.email}</label>
                <input id="bk-email" className="field" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-invalid={!!errors.email} />
                {errors.email && <p className="mt-1 text-[13.5px] text-alert">{errors.email}</p>}
              </div>
              <fieldset className="md:col-span-2">
                <legend className="label">{t.visitType}</legend>
                <div className="flex gap-3">
                  {(["new", "follow_up"] as const).map((v) => (
                    <label key={v} className={cn("flex cursor-pointer items-center gap-2 rounded-[8px] border px-4 py-2.5 text-[15px]", form.visitType === v ? "border-navy bg-navy/5 text-navy" : "border-lavender-2")}>
                      <input type="radio" name="visit" checked={form.visitType === v} onChange={() => setForm({ ...form, visitType: v })} className="accent-[#192273]" />{v === "new" ? t.newVisit : t.followUp}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label></div>
            </div>
            <div className="mt-7 flex justify-between"><button type="button" className="btn-pill outline" onClick={() => setStep(3)}><ChevronLeft className="size-4" />{t.back}</button><button type="submit" className="btn-pill primary">{t.next}</button></div>
          </form>
        )}

        {step === 5 && slot && doctor && (
          <div>
            <h3 ref={headingRef} tabIndex={-1} className="text-[22px] font-semibold text-ink outline-none">{t.review}</h3>
            <dl className="mt-5 grid gap-x-6 gap-y-3 rounded-[12px] bg-page p-5 text-[15px] sm:grid-cols-[160px_1fr]">
              <dt className="text-body">{t.speciality}</dt><dd className="font-medium text-ink">{specialities.find((s) => s.id === spec)?.name}</dd>
              <dt className="text-body">{t.doctor}</dt><dd className="font-medium text-ink">{doctor.name}</dd>
              <dt className="text-body">{t.date}</dt><dd className="font-medium text-ink">{new Date(`${date}T00:00:00Z`).toLocaleDateString(hi ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</dd>
              <dt className="text-body">{t.session}</dt><dd className="font-medium capitalize text-ink">{(t as Record<string, string>)[slot.session] ?? slot.session} ({fmt12(slot.start)} – {fmt12(slot.end)})</dd>
              <dt className="text-body">{t.name}</dt><dd className="font-medium text-ink">{form.name}</dd>
              <dt className="text-body">{t.phone}</dt><dd className="font-medium text-ink">{form.phone}</dd>
              <dt className="text-body">{t.fee}</dt><dd className="font-medium text-ink">{fee ? `${formatINR(fee)} ${hi ? "(अस्पताल में देय; पुष्टि रिसेप्शन द्वारा)" : "(payable at the hospital; confirmed by reception)"}` : t.feeUnverified}</dd>
            </dl>
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-[14.5px] leading-6">
              <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-1 size-5 shrink-0 accent-[#192273]" aria-invalid={!!errors.consent} aria-describedby="bk-consent-e" />
              <span>{t.consent} <Link href={hi ? "/hi/privacy-policy/" : "/privacy-policy/"} className="text-blue-1 underline" target="_blank">{hi ? "गोपनीयता सूचना" : "Privacy notice"}</Link></span>
            </label>
            {errors.consent && <p id="bk-consent-e" className="mt-1 text-[13.5px] text-alert">{errors.consent}</p>}
            {captcha.widget}
            <div className="mt-7 flex justify-between gap-3">
              <button type="button" className="btn-pill outline" onClick={() => setStep(4)}><ChevronLeft className="size-4" />{t.back}</button>
              <button type="button" className="btn-pill primary" disabled={submitting || !captcha.ready} onClick={submit} aria-busy={submitting}>{submitting ? <><Loader2 className="size-4 animate-spin" aria-hidden />{t.submitting}</> : t.submit}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
