"use client";
// Appointment booking in four short steps: consultation → date & time → patient details → review & payment.
// Availability, fees and payment options all come from the server; the booking is confirmed automatically when a
// real slot is chosen (no hospital approval needed).
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarCheck, Check, CreditCard, Hospital, Loader2, Pencil, Phone, Stethoscope } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import type { BookingOptions, Preselect } from "@/lib/server/booking-options";
import type { PatientView } from "@/lib/server/patient-view";
import { apiFetch } from "@/lib/http";
import { WINDOW_LABEL, fmt12 } from "@/lib/appointments";
import { cn, formatINR } from "@/lib/utils";
import { docDate, docWeekday } from "@/lib/documents/model";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { useTurnstile } from "@/components/features/turnstile";
import { AvailabilityCalendar, type MonthData } from "./calendar";
import { SlotPicker, type DayData } from "./slot-picker";
import { AppointmentPanel, type HospitalContact } from "./appointment-panel";
import { AuthPanel } from "@/components/portal/auth-panel";
import { localMobile, type PublicAccount } from "@/lib/portal";

type Step = 1 | 2 | 3 | 4;
const newKey = () => `${crypto.randomUUID()}-${Date.now().toString(36)}`;
const digits = (v: string) => v.replace(/[\s()-]/g, "").replace(/^\+?91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
const pill = "flex min-h-12 w-full items-center justify-center rounded-full border px-3 text-center text-[14.5px] font-medium transition-colors";
/** The chosen consultation, date and time survive logging in, registering or leaving the page for a moment (no personal data). */
const SAVED = "pent_booking_v1";
const formFrom = (a: PublicAccount | null) => ({ name: a?.fullName && a.fullName !== "Patient" ? a.fullName : "", age: a?.age?.toString() ?? "", gender: a?.gender ?? "", phone: localMobile(a?.phone ?? null), email: a?.email ?? "", consent: false, website: "" });

export function BookingWizard({ lang, options, preselect, entryPoint, bookingOpen, contact, collectGender, payAtHospital, account = null, otpEnabled = false }: {
  lang: Lang; options: BookingOptions; preselect: Preselect; entryPoint?: string; bookingOpen: boolean; contact: HospitalContact; collectGender: boolean; payAtHospital: boolean;
  account?: PublicAccount | null; otpEnabled?: boolean;
}) {
  const hi = lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const single = options.doctors.length === 1 ? options.doctors[0]! : null;
  const [step, setStep] = useState<Step>(1);
  const [doctorId, setDoctorId] = useState(single?.id ?? (options.doctors.some((d) => d.id === preselect.doctorId) ? preselect.doctorId : "any"));
  const [speciality, setSpeciality] = useState(preselect.speciality);
  const [visitType, setVisitType] = useState<"new" | "follow_up">("new");
  const [date, setDate] = useState(""); const [time, setTime] = useState(""); const [timeLabel, setTimeLabel] = useState("");
  const [month, setMonth] = useState<MonthData | null>(null);
  const [day, setDay] = useState<DayData | null>(null);
  const [acct, setAcct] = useState<PublicAccount | null>(account);
  const [form, setForm] = useState(() => formFrom(account));
  const restored = useRef(false);
  const [payment, setPayment] = useState<"hospital" | "online" | "">("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState<PatientView | null>(null);
  const [reload, setReload] = useState(0);
  const idem = useRef("");
  const busy = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const captcha = useTurnstile(lang);
  useEffect(() => { queueMicrotask(() => { idem.current = newKey(); }); }, []);
  // Bring back an unfinished selection (for example after visiting the login or password pages), then keep it saved.
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const v = JSON.parse(sessionStorage.getItem(SAVED) ?? "null") as null | { doctorId: string; speciality: string; visitType: "new" | "follow_up"; date: string; time: string; timeLabel: string; step: Step; ts: number };
        if (v && Date.now() - v.ts < 30 * 60_000 && v.date && (preselect.speciality === "general" || preselect.speciality === v.speciality)) {
          if (v.doctorId === "any" || options.doctors.some((d) => d.id === v.doctorId)) setDoctorId(v.doctorId);
          setSpeciality(v.speciality); setVisitType(v.visitType); setDate(v.date); setTime(v.time); setTimeLabel(v.timeLabel);
          setStep(v.time ? (Math.min(v.step, 3) as Step) : 2);
        }
      } catch { /* storage unavailable: nothing to restore */ }
      restored.current = true;
      // A date and time chosen in the ENT Assistant: selected here when that time is still open, opening on the date & time step.
      if (preselect.date) {
        const d = preselect.date, want = preselect.time ?? "";
        setDate(d); setTime(""); setStep(2);
        if (want) void apiFetch<DayData>(`/api/public/availability?doctor=${encodeURIComponent(doctorId)}&date=${d}`).then((r) => {
          if (!r.ok) return;
          const w = r.data.windows?.find((x) => x.key === want && x.available);
          const sl = r.data.slots?.find((x) => x.start === want && x.available);
          if (w) { setTime(w.key); setTimeLabel(WINDOW_LABEL[w.key][lang]); }
          else if (sl) { setTime(sl.start); setTimeLabel(`${fmt12(sl.start)} ${L("to", "से")} ${fmt12(sl.end)}`); }
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore once
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    try { if (date) sessionStorage.setItem(SAVED, JSON.stringify({ doctorId, speciality, visitType, date, time, timeLabel, step, ts: Date.now() })); } catch { /* ignore */ }
  }, [doctorId, speciality, visitType, date, time, timeLabel, step]);

  // Fee and payment choices for the chosen doctor, known before a date is picked.
  useEffect(() => {
    let off = false;
    const m = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 7);
    apiFetch<MonthData>(`/api/public/availability?doctor=${encodeURIComponent(doctorId)}&month=${m}`).then((r) => { if (!off && r.ok) setMonth(r.data); });
    return () => { off = true; };
  }, [doctorId]);

  const slotMode = (day?.mode ?? month?.mode) === "slot";
  const fee = slotMode ? month?.fees?.[visitType] ?? null : null;
  const choices = slotMode ? month?.payment?.[visitType] ?? { online: false, hospital: true } : { online: false, hospital: true };
  const methods = (["online", "hospital"] as const).filter((m) => choices[m]);
  const chosenPayment = payment && methods.includes(payment) ? payment : methods.length === 1 ? methods[0]! : methods.includes("hospital") && !choices.online ? "hospital" : "";

  const department = options.departments.find((d) => `dept:${d.id}` === speciality || d.services.some((s) => `trt:${s.id}` === speciality));
  const service = department?.services.find((s) => `trt:${s.id}` === speciality);
  const specialityLabel = service?.name ?? department?.name ?? L("General ENT Consultation", "सामान्य ईएनटी कंसल्टेशन");
  const doctor = options.doctors.find((d) => d.id === doctorId);
  const doctorLabel = doctor?.name ?? L("Any available doctor", "कोई भी उपलब्ध डॉक्टर");

  const go = (s: Step) => { setStep(s); setApiError(null); requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })); };

  /** After login or registration: fill in known details and make sure the chosen time is still free. */
  async function authed(a: PublicAccount) {
    setAcct(a); setApiError(null);
    window.dispatchEvent(new Event("pent:auth"));
    setForm((f) => { const k = formFrom(a); return { ...f, name: f.name || k.name, age: f.age || k.age, gender: f.gender || k.gender, phone: f.phone || k.phone, email: f.email || k.email }; });
    if (!date || !time) return;
    const r = await apiFetch<DayData>(`/api/public/availability?doctor=${encodeURIComponent(doctorId)}&date=${date}`);
    if (!r.ok) return;
    const free = r.data.mode === "slot" ? r.data.slots?.some((x) => x.start === time && x.available) : r.data.windows?.some((x) => x.key === time && x.available);
    if (!free) { setTime(""); setReload((n) => n + 1); setStep(2); setApiError(L("The time you chose was booked while you were logging in. Please choose another.", "आपके लॉगिन के दौरान चुना गया समय बुक हो गया। कृपया दूसरा समय चुनें।")); }
  }

  function validateDetails() {
    const e: Record<string, string> = {};
    const name = form.name.trim();
    if (name.length < 2) e.name = L("Enter the patient's full name", "मरीज़ का पूरा नाम लिखें");
    else if (!/^[\p{L}\p{M} .'-]+$/u.test(name)) e.name = L("Use letters only (no digits or symbols)", "नाम में सिर्फ़ अक्षर लिखें");
    if (!/^\d{1,3}$/.test(form.age.trim()) || Number(form.age) > 120) e.age = L("Enter age in years", "उम्र सालों में लिखें");
    if (!/^[6-9]\d{9}$/.test(digits(form.phone))) e.phone = L("Enter a valid 10-digit mobile number", "सही 10 अंकों का मोबाइल नंबर लिखें");
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = L("Enter a valid email or leave it empty", "सही ईमेल लिखें या खाली छोड़ें");
    if (!form.consent) e.consent = L("Please give consent so we can contact you about this appointment", "इस अपॉइंटमेंट के बारे में संपर्क के लिए सहमति ज़रूरी है");
    setErrors(e);
    if (Object.keys(e).length) requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (busy.current) return;
    if (slotMode && !chosenPayment) { setErrors({ payment: L("Choose how you will pay", "पेमेंट का तरीका चुनें") }); return; }
    busy.current = true; setSubmitting(true); setApiError(null);
    const r = await apiFetch<PatientView>("/api/public/appointments", {
      body: {
        idempotencyKey: idem.current, specialityId: department?.id ?? null, treatmentId: service?.id ?? null, doctorId, date,
        ...(slotMode ? { startTime: time, paymentMethod: chosenPayment } : { window: time }),
        name: form.name, age: Number(form.age), phone: form.phone, email: form.email, visitType, consent: true,
        ...(collectGender && form.gender ? { gender: form.gender } : {}),
        locale: lang, entryPoint, website: form.website, turnstileToken: captcha.token,
      },
    });
    busy.current = false; setSubmitting(false);
    if (r.ok) { try { sessionStorage.removeItem(SAVED); } catch { /* ignore */ } setView(r.data); requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })); return; }
    captcha.reset();
    if (r.error.code === "auth_required") { setAcct(null); go(3); setApiError(L("Your session ended. Please log in again; your choices are kept.", "आपका लॉगिन का समय खत्म हो गया। दोबारा लॉगिन करें; आपके चुनाव सुरक्षित हैं।")); return; }
    if (r.status === 0) { setApiError(L("Network problem. Please try again; your booking will not be duplicated.", "नेटवर्क समस्या। दोबारा कोशिश करें; बुकिंग दो बार नहीं बनेगी।")); return; }
    if (r.error.issues) { setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path, i.message]))); }
    const known: Record<string, string> = {
      duplicate_booking: L("This mobile number already has an appointment with this doctor on that date. Check its status or call us.", "इस मोबाइल नंबर से इसी डॉक्टर और तारीख का अपॉइंटमेंट पहले से है। स्थिति देखें या कॉल करें।"),
      slot_full: L("Sorry, that time was just booked by someone else. Please choose another time.", "माफ़ कीजिए, यह समय अभी किसी और ने बुक कर लिया। कृपया दूसरा समय चुनें।"),
      slot_unavailable: L("That time is no longer available. Please choose another.", "यह समय अब उपलब्ध नहीं है। दूसरा चुनें।"),
      doctor_unavailable: L("The doctor is not available on that date any more. Please choose another date.", "डॉक्टर उस तारीख पर अब उपलब्ध नहीं हैं। दूसरी तारीख चुनें।"),
      too_many_requests_for_number: L("Too many bookings for this mobile number today. Please call the hospital.", "इस नंबर से आज बहुत ज़्यादा बुकिंग हो चुकी हैं। कृपया अस्पताल को कॉल करें।"),
      rate_limited: L("Too many attempts. Please wait a few minutes or call the hospital.", "बहुत ज़्यादा कोशिशें। कुछ मिनट बाद कोशिश करें या कॉल करें।"),
    };
    setApiError(known[r.error.code] ?? r.error.message ?? L("We could not save your booking. Please call the hospital.", "बुकिंग सेव नहीं हो सकी। कृपया अस्पताल को कॉल करें।"));
    if (["slot_full", "slot_unavailable", "doctor_unavailable"].includes(r.error.code)) { setTime(""); setReload((n) => n + 1); idem.current = newKey(); go(2); }
  }

  if (!bookingOpen) {
    return <div className="card p-8 text-center"><p className="text-[17px]">{L("Online booking is currently unavailable. Please call the hospital.", "ऑनलाइन बुकिंग अभी उपलब्ध नहीं है। कृपया अस्पताल को कॉल करें।")}</p><a href={`tel:${contact.phone}`} className="btn-pill primary mt-5"><Phone className="size-4" aria-hidden />{contact.phoneDisplay}</a></div>;
  }
  if (view) {
    return (
      <div ref={topRef} className="scroll-mt-28">
        <AppointmentPanel view={view} lang={lang} contact={contact} onView={setView} autoPay payAtHospitalAllowed={payAtHospital} />
        <p className="mt-4 text-center"><button type="button" onClick={() => { idem.current = newKey(); setView(null); setStep(1); setDate(""); setTime(""); setForm(formFrom(acct)); setPayment(""); }} className="min-h-11 text-[14px] text-blue-1 underline">{L("Book another appointment", "एक और अपॉइंटमेंट बुक करें")}</button></p>
      </div>
    );
  }

  const err = (k: string) => (errors[k] ? <p id={`bw-${k}-e`} className="mt-1 text-[13.5px] text-alert">{errors[k]}</p> : null);
  const aria = (k: string) => ({ "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `bw-${k}-e` : undefined });
  const STEPS = [L("Consultation", "कंसल्टेशन"), L("Date & time", "तारीख और समय"), acct ? L("Your details", "आपकी जानकारी") : L("Login & details", "लॉगिन और जानकारी"), L("Review & pay", "जाँचें और पेमेंट")];
  const feeText = (v: "new" | "follow_up") => { const f = slotMode ? month?.fees?.[v] : null; return f ? formatINR(f) : null; };

  return (
    <div ref={topRef} className="card min-w-0 scroll-mt-28 overflow-hidden" data-testid="booking-wizard" data-step={step}>
      <ol className="grid grid-cols-4 border-b border-lavender bg-page/60" aria-label={L("Booking steps", "बुकिंग के चरण")}>
        {STEPS.map((s, i) => {
          const n = (i + 1) as Step; const done = n < step; const current = n === step;
          return (
            <li key={s} className="min-w-0">
              <button type="button" disabled={n > step} onClick={() => n < step && go(n)} aria-current={current ? "step" : undefined}
                className={cn("flex w-full flex-col items-center gap-1 px-1 py-3 text-center sm:flex-row sm:justify-center sm:gap-2 sm:px-3", current ? "text-navy" : done ? "text-teal-strong" : "text-muted")}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold", current ? "bg-navy text-white" : done ? "bg-teal-strong text-white" : "bg-white text-muted ring-1 ring-lavender-2")}>{done ? <Check className="size-4" aria-hidden /> : n}</span>
                <span className={cn("text-[11.5px] font-medium leading-tight sm:text-[13.5px]", !current && "max-sm:sr-only")}>{s}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="p-5 md:p-8">
        {apiError && <p role="alert" className="mb-4 rounded-[8px] bg-[#fff1f1] p-3 text-[14.5px] text-[#9b1c1c]">{apiError}</p>}

        {step === 1 && (
          <section aria-labelledby="s1-h" className="space-y-5">
            <h2 id="s1-h" className="text-[20px] font-semibold text-ink">{L("Choose your consultation", "अपना कंसल्टेशन चुनें")}</h2>
            {single ? null /* one doctor: no doctor choice is shown (hospital request) */ : (
              <fieldset>
                <legend className="label">{L("Doctor", "डॉक्टर")}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[{ id: "any", name: L("Any available doctor", "कोई भी उपलब्ध डॉक्टर"), designation: "", photo: null as string | null, photoAlt: null as string | null }, ...options.doctors].map((d) => (
                    <button key={d.id} type="button" aria-pressed={doctorId === d.id} onClick={() => { setDoctorId(d.id); setDate(""); setTime(""); }}
                      className={cn("flex items-center gap-3 rounded-[12px] border p-3 text-left", doctorId === d.id ? "border-navy bg-lavender/50 ring-1 ring-navy" : "border-lavender-2 bg-white hover:border-navy")}>
                      {d.photo ? <Image src={d.photo} alt={d.photoAlt ?? d.name} width={48} height={48} className="size-12 rounded-full object-cover object-top" /> : <span className="grid size-12 place-items-center rounded-full bg-lavender"><Stethoscope className="size-5 text-navy" aria-hidden /></span>}
                      <span className="min-w-0"><span className="block font-semibold text-ink">{d.name}</span>{d.designation && <span className="block truncate text-[12.5px] text-body">{d.designation}</span>}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <div>
              <label htmlFor="bw-speciality" className="label">{L("Speciality / service", "विशेषता / सेवा")}</label>
              <select id="bw-speciality" className="field" value={speciality} onChange={(e) => setSpeciality(e.target.value)}>
                <option value="general">{L("General ENT Consultation", "सामान्य ईएनटी कंसल्टेशन")}</option>
                {options.departments.map((d) => (
                  <optgroup key={d.id} label={d.name}>
                    <option value={`dept:${d.id}`}>{d.name} {L("(any service)", "(कोई भी सेवा)")}</option>
                    {d.services.map((s) => <option key={s.id} value={`trt:${s.id}`}>{s.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <fieldset>
              <legend className="label">{L("Visit type", "विज़िट का प्रकार")}</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["new", "follow_up"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={visitType === v} onClick={() => setVisitType(v)} className={cn(pill, "flex-col !rounded-[14px] py-2", visitType === v ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink hover:border-navy")}>
                    <span>{v === "new" ? L("New patient", "नया मरीज़") : L("Follow-up visit", "फॉलो-अप विज़िट")}</span>
                    {feeText(v) && <span className={cn("text-[12.5px] font-normal", visitType === v ? "text-white/80" : "text-body")}>{L("Fee", "फीस")} {feeText(v)}</span>}
                  </button>
                ))}
              </div>
              {month && slotMode && !fee && <p className="mt-2 text-[13px] text-body">{L("The consultation fee is payable at the hospital.", "कंसल्टेशन फीस अस्पताल में देनी होती है।")}</p>}
            </fieldset>
            <div className="flex justify-end"><button type="button" onClick={() => go(2)} className="btn-pill primary !h-12 !px-7" data-testid="next-1">{L("Continue", "आगे बढ़ें")}<ArrowRight className="size-4" aria-hidden /></button></div>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="s2-h" className="space-y-5">
            <h2 id="s2-h" className="text-[20px] font-semibold text-ink">{L("Choose a date and time", "तारीख और समय चुनें")}</h2>
            <AvailabilityCalendar lang={lang} doctorId={doctorId} value={date} reloadKey={reload} onData={(d) => setMonth((m) => ({ ...d, fees: d.fees ?? m?.fees, payment: d.payment ?? m?.payment }))} onChange={(d) => { setDate(d); setTime(""); }} />
            {date && (
              <div>
                <p className="mb-3 text-[15px] font-semibold text-ink">{docWeekday(date, lang)}, {docDate(date, lang)}</p>
                <SlotPicker lang={lang} doctorId={doctorId} date={date} value={time} reloadKey={reload} onData={setDay} onChange={(v, label) => { setTime(v); setTimeLabel(label); }} />
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => go(1)} className="btn-pill outline !h-12"><ArrowLeft className="size-4" aria-hidden />{L("Back", "वापस")}</button>
              <button type="button" disabled={!date || !time} onClick={() => go(3)} className="btn-pill primary !h-12 !px-7 disabled:opacity-50" data-testid="next-2">{L("Continue", "आगे बढ़ें")}<ArrowRight className="size-4" aria-hidden /></button>
            </div>
          </section>
        )}

        {step === 3 && !acct && (
          <section aria-labelledby="s3a-h" className="space-y-4">
            <h2 id="s3a-h" className="text-[20px] font-semibold text-ink">{L("Log in to continue", "आगे बढ़ने के लिए लॉगिन करें")}</h2>
            {date && time && <p className="rounded-[10px] bg-page p-3 text-[14.5px]" data-testid="kept-selection">{L("Your selection is kept:", "आपका चुनाव सुरक्षित है:")} <strong>{docDate(date, lang)}, {timeLabel}</strong> · {doctorLabel}</p>}
            <AuthPanel lang={lang} embedded otpEnabled={otpEnabled} onAuthed={(a) => void authed(a)} />
            <button type="button" onClick={() => go(2)} className="btn-pill outline !h-12"><ArrowLeft className="size-4" aria-hidden />{L("Back", "वापस")}</button>
          </section>
        )}

        {step === 3 && acct && (
          <form onSubmit={(e) => { e.preventDefault(); if (validateDetails()) go(4); }} noValidate aria-labelledby="s3-h" className="space-y-4">
            <h2 id="s3-h" className="text-[20px] font-semibold text-ink">{L("Patient details", "मरीज़ की जानकारी")}</h2>
            <p className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-page px-3 py-2 text-[13.5px]" data-testid="signed-in-as">
              <span>{L("Logged in as", "लॉगिन:")} <strong>{acct.fullName}</strong></span>
              <button type="button" className="min-h-10 text-blue-1 underline" onClick={async () => { await apiFetch("/api/portal/auth/logout", { body: {} }); setAcct(null); setForm(formFrom(null)); window.dispatchEvent(new Event("pent:auth")); }}>{L("Not you? Log out", "आप नहीं? लॉगआउट")}</button>
            </p>
            <div>
              <label htmlFor="bw-name" className="label">{L("Patient's full name", "मरीज़ का पूरा नाम")} *</label>
              <input id="bw-name" className="field" autoComplete="name" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} {...aria("name")} />
              {err("name")}
            </div>
            <div className={cn("grid gap-3", collectGender ? "grid-cols-[6.5rem_minmax(0,1fr)]" : "grid-cols-[6.5rem_minmax(0,1fr)]")}>
              <div>
                <label htmlFor="bw-age" className="label">{L("Age", "उम्र")} *</label>
                <input id="bw-age" className="field" inputMode="numeric" maxLength={3} placeholder={L("Years", "साल")} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })} {...aria("age")} />
                {err("age")}
              </div>
              <div className="min-w-0">
                <label htmlFor="bw-phone" className="label">{L("Mobile number", "मोबाइल नंबर")} *</label>
                <input id="bw-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} placeholder={L("10-digit mobile", "10 अंकों का मोबाइल")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} {...aria("phone")} />
                {err("phone")}
              </div>
            </div>
            {collectGender && (
              <fieldset>
                <legend className="label">{L("Gender (optional)", "लिंग (वैकल्पिक)")}</legend>
                <div className="grid grid-cols-3 gap-2">{([["female", L("Female", "महिला")], ["male", L("Male", "पुरुष")], ["other", L("Other", "अन्य")]] as const).map(([v, t]) => (
                  <button key={v} type="button" aria-pressed={form.gender === v} onClick={() => setForm({ ...form, gender: form.gender === v ? "" : v })} className={cn(pill, form.gender === v ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink")}>{t}</button>
                ))}</div>
              </fieldset>
            )}
            <div>
              <label htmlFor="bw-email" className="label">{L("Email (optional)", "ईमेल (वैकल्पिक)")}</label>
              <input id="bw-email" className="field" type="email" autoComplete="email" maxLength={120} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} {...aria("email")} />
              {err("email")}
            </div>
            <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label></div>
            <div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px] leading-6">
                <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-[#192273]" {...aria("consent")} />
                <span>{L("The hospital may contact me by phone, SMS or WhatsApp about this appointment.", "इस अपॉइंटमेंट के बारे में अस्पताल मुझसे फ़ोन, SMS या व्हाट्सऐप पर संपर्क कर सकता है।")} <Link href={hi ? "/hi/privacy-policy/" : "/privacy-policy/"} className="text-blue-1 underline" target="_blank">{L("Privacy notice", "प्राइवेसी सूचना")}</Link></span>
              </label>
              {err("consent")}
            </div>
            <p className="text-[13px] text-body">{L("No account is needed. Please do not enter medical reports here.", "अकाउंट बनाना ज़रूरी नहीं। कृपया यहाँ मेडिकल रिपोर्ट न लिखें।")}</p>
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => go(2)} className="btn-pill outline !h-12"><ArrowLeft className="size-4" aria-hidden />{L("Back", "वापस")}</button>
              <button type="submit" className="btn-pill primary !h-12 !px-7" data-testid="next-3">{L("Review booking", "बुकिंग जाँचें")}<ArrowRight className="size-4" aria-hidden /></button>
            </div>
          </form>
        )}

        {step === 4 && acct && (
          <section aria-labelledby="s4-h" className="space-y-5">
            <h2 id="s4-h" className="text-[20px] font-semibold text-ink">{L("Review your booking", "अपनी बुकिंग जाँचें")}</h2>
            <dl className="divide-y divide-lavender rounded-[12px] border border-lavender text-[15px]" data-testid="booking-summary">
              {([
                [L("Doctor", "डॉक्टर"), doctorLabel, 1], [L("Consultation", "कंसल्टेशन"), `${specialityLabel} · ${visitType === "new" ? L("New patient", "नया मरीज़") : L("Follow-up visit", "फॉलो-अप विज़िट")}`, 1],
                [L("Date", "तारीख"), `${docDate(date, lang)} (${docWeekday(date, lang)})`, 2], [L("Time", "समय"), slotMode ? `${timeLabel} IST` : `${timeLabel} (${L("preferred", "पसंदीदा")})`, 2],
                [L("Patient", "मरीज़"), `${form.name.trim()}, ${form.age} ${L("years", "साल")}`, 3], [L("Mobile", "मोबाइल"), form.phone, 3],
                [L("Consultation fee", "कंसल्टेशन फीस"), fee ? formatINR(fee)! : L("Payable at the hospital", "अस्पताल में देय"), 1],
              ] as [string, string, Step][]).map(([k, v, s]) => (
                <div key={k} className="flex items-start justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0"><dt className="text-[13px] text-body">{k}</dt><dd className="break-words font-semibold text-ink">{v}</dd></div>
                  <button type="button" onClick={() => go(s)} className="inline-flex min-h-10 shrink-0 items-center gap-1 text-[13px] text-blue-1 underline" aria-label={`${L("Change", "बदलें")} ${k}`}><Pencil className="size-3.5" aria-hidden />{L("Change", "बदलें")}</button>
                </div>
              ))}
            </dl>
            {slotMode ? (
              <fieldset>
                <legend className="label">{L("How would you like to pay?", "आप कैसे पेमेंट करना चाहेंगे?")}</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {/* Pay Now is always shown; it can be chosen only when the hospital's payment gateway is switched on. */}
                  {(["online", "hospital"] as const).filter((m) => m === "online" || choices[m]).map((m) => (
                    <button key={m} type="button" disabled={!choices[m]} aria-pressed={chosenPayment === m} onClick={() => { setPayment(m); setErrors({}); }} data-testid={`pay-${m}`}
                      className={cn("flex items-start gap-3 rounded-[14px] border p-4 text-left", chosenPayment === m ? "border-navy bg-lavender/40 ring-1 ring-navy" : "border-lavender-2 bg-white hover:border-navy", !choices[m] && "cursor-not-allowed !border-dashed opacity-60 hover:!border-lavender-2")}>
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", m === "online" ? "bg-[#e8f0ff] text-blue-1" : "bg-[#e6f6ec] text-[#0f7a41]")}>{m === "online" ? <CreditCard className="size-5" aria-hidden /> : <Hospital className="size-5" aria-hidden />}</span>
                      <span><span className="block font-semibold text-ink">{m === "online" ? L("Pay Now (Online)", "अभी पेमेंट करें (ऑनलाइन)") : L("Pay at Hospital", "अस्पताल में पेमेंट")}</span>
                        <span className="block text-[13px] leading-snug text-body">{m === "online" ? (choices.online ? L("UPI, cards or net banking via Razorpay. Confirmed once payment is verified.", "Razorpay द्वारा UPI, कार्ड या नेट बैंकिंग। पेमेंट कन्फ़र्म होते ही पक्का।") : L("UPI, cards or net banking. Not available at present.", "UPI, कार्ड या नेट बैंकिंग। अभी उपलब्ध नहीं है।")) : L("Confirmed now. Pay the fee at the reception on your visit.", "अभी पक्का। विज़िट पर रिसेप्शन पर फीस भरें।")}</span></span>
                    </button>
                  ))}
                </div>
                {!choices.online && <p className="mt-2 text-[13px] text-body">{L("Online payment is not available at present; please pay at the hospital.", "ऑनलाइन पेमेंट अभी उपलब्ध नहीं है; कृपया अस्पताल में पेमेंट करें।")}</p>}
                {err("payment")}
              </fieldset>
            ) : (
              <p className="rounded-[10px] bg-page p-3 text-[14.5px]">{L("This sends an appointment request. No payment now; the hospital will contact you to confirm the exact time.", "यह अपॉइंटमेंट रिक्वेस्ट भेजेगा। अभी कोई पेमेंट नहीं; सही समय पक्का करने के लिए अस्पताल आपसे संपर्क करेगा।")}</p>
            )}
            {captcha.widget}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => go(3)} className="btn-pill outline !h-12 justify-center"><ArrowLeft className="size-4" aria-hidden />{L("Back", "वापस")}</button>
              <button type="button" onClick={submit} disabled={submitting || !captcha.ready} aria-busy={submitting} className="btn-pill primary !h-[52px] justify-center !px-8 !text-[16px]" data-testid="confirm-booking">
                {submitting ? <><Loader2 className="size-5 animate-spin" aria-hidden />{L("Booking…", "बुक हो रहा है…")}</>
                  : !slotMode ? <><CalendarCheck className="size-5" aria-hidden />{L("Send appointment request", "अपॉइंटमेंट रिक्वेस्ट भेजें")}</>
                  : chosenPayment === "online" ? <><CreditCard className="size-5" aria-hidden />{L(`Pay Now${fee ? ` (${formatINR(fee)})` : ""}`, `अभी पेमेंट करें${fee ? ` (${formatINR(fee)})` : ""}`)}</>
                  : <><CalendarCheck className="size-5" aria-hidden />{L("Confirm appointment", "अपॉइंटमेंट पक्का करें")}</>}
              </button>
            </div>
          </section>
        )}
      </div>
      <div className="grid gap-3 border-t border-lavender p-5 sm:grid-cols-2 md:px-8">
        <a href={`tel:${contact.phone}`} className="btn-pill outline w-full justify-center"><Phone className="size-4" aria-hidden />{L("Call Hospital", "अस्पताल को कॉल करें")}</a>
        <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(L("Hello Pankaj ENT Hospital, I would like to book an appointment.", "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट बुक करना है।"))}`} target="_blank" rel="noopener noreferrer" className="btn-pill w-full justify-center bg-[#0f7a41] text-white hover:bg-[#0c6636]"><WhatsAppIcon className="size-5" />{L("Ask on WhatsApp", "व्हाट्सऐप पर पूछें")}</a>
      </div>
    </div>
  );
}
