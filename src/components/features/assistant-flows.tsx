"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarCheck, ChevronLeft, Phone, PhoneCall, UserRound } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { WINDOW_LABEL, fmt12, type TimeWindow } from "@/lib/appointments";
import { apiFetch } from "@/lib/http";
import { addDays, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { AssistantCatalog } from "./assistant-panel";

/**
 * Guided tasks inside the ENT Assistant: booking an appointment step by step (department, service, doctor, a real open
 * date and time from the booking calendar), browsing services, finding a doctor and asking for a callback. Booking itself
 * is completed on the Book Appointment page (sign-in and the anti-spam check live there), pre-filled with every choice made
 * here. Doctors without online booking get a WhatsApp request, a callback request or a call instead. Nothing typed here is
 * stored by the website.
 */

export type Doc = AssistantCatalog["doctors"][number];
export type Svc = AssistantCatalog["treatments"][number];
export interface Dept { key: string; name: string; specialityId?: string; slug?: string; dental?: boolean }
export type Flow =
  | { kind: "book"; step: "need" }
  | { kind: "book"; step: "service"; dept: Dept }
  | { kind: "book"; step: "doctor"; dept: Dept; svc?: Svc }
  | { kind: "book"; step: "date"; dept: Dept; svc?: Svc; doc: Doc; any?: boolean }
  | { kind: "book"; step: "time"; dept: Dept; svc?: Svc; doc: Doc; any?: boolean; date: string }
  | { kind: "book"; step: "review"; dept: Dept; svc?: Svc; doc: Doc; any?: boolean; date: string; time: { value: string; label: string } }
  | { kind: "book"; step: "offline"; dept: Dept; svc?: Svc; doc?: Doc; reason?: "doctor" | "closed" | "full" }
  | { kind: "browse"; dept?: Dept }
  | { kind: "doctors" }
  | { kind: "callback" };

export interface FlowCtx {
  lang: "en" | "hi"; catalog: AssistantCatalog; opd: string; phone: string; phoneDisplay: string; whatsapp: string;
  hrefs: { book: string; callback: string; dental: string; doctors: string; prefix: string };
  /** Moves the flow on and records the visitor's choice (and the assistant's next line) in the chat. */
  go: (next: Flow | null, choice?: string, botLine?: string) => void;
}

const chip = "rounded-full border border-teal-deep/30 bg-white px-3 py-1.5 text-left text-[13px] font-semibold text-navy transition-colors hover:border-teal-deep hover:bg-lavender";
const action = "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-bold";
const isDental = (d: Doc) => /dental|dent/i.test(d.roleEn);
const isAnaesthetist = (d: Doc) => /anaesth|anesth/i.test(d.roleEn);
export const generalDept = (hi: boolean): Dept => ({ key: "general", name: hi ? "सामान्य ईएनटी परामर्श" : "General ENT consultation" });
export const dentalDept = (hi: boolean): Dept => ({ key: "dental", name: hi ? "दाँतों की देखभाल" : "Dental care", dental: true });

const DEPT_WORDS: Array<[RegExp, string]> = [
  [/(\bears?\b|kaan|\bkan\b|कान|hearing|sunai|सुन|vertigo|chakkar|चक्कर|tinnitus|seeti)/i, "ear-hearing-balance"],
  [/(\bnose\b|naak|\bnak\b|नाक|sinus|साइनस|allerg|एलर्जी|chheenk|छींक|snor|kharrat|खर्राट)/i, "nose-sinus"],
  [/(throat|gala|gale|गला|गले|voice|awaaz|awaz|आवाज़|tonsil|टॉन्सिल|swallow|nigal)/i, "throat-voice-speech"],
  [/(\bneck\b|gardan|गर्दन|thyroid|थायरॉइड|lump|gaanth|गाँठ)/i, "head-neck"],
];

/**
 * Where a typed booking request should start: a doctor named in it ("dr gargi ko dikhana hai") goes straight to that
 * doctor, a body part or problem ("kaan me dard, appointment") to its department, anything else to the first question.
 */
export function bookingStart(text: string, catalog: AssistantCatalog, hi: boolean): Flow {
  const t = text.toLowerCase();
  // First names only: a surname such as "Kumar" is often the patient's own.
  const words = (d: Doc) => [d.slug.replace(/^dr-/, "").split("-")[0] ?? "", d.name.toLowerCase().replace(/^(dr\.?|डॉ\.?)\s*/u, "").split(/\s+/)[0] ?? ""].filter((w) => w.length > 2);
  const doc = catalog.doctors.find((d) => !isAnaesthetist(d) && words(d).some((w) => (/^[a-z]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(t) : t.includes(w))));
  if (doc) { const dept = isDental(doc) ? dentalDept(hi) : generalDept(hi); return doc.online ? { kind: "book", step: "date", dept, doc } : { kind: "book", step: "offline", dept, doc, reason: "doctor" }; }
  if (/(dental|dentist|teeth|tooth|daant|\bdant\b|दाँत|दांत)/i.test(t)) return { kind: "book", step: "doctor", dept: dentalDept(hi) };
  const slug = DEPT_WORDS.find(([re]) => re.test(t))?.[1];
  const sp = slug ? catalog.specialities.find((x) => x.slug === slug) : undefined;
  if (sp) { const dept: Dept = { key: sp.slug, name: sp.name, specialityId: sp.id, slug: sp.slug }; return catalog.treatments.some((x) => x.speciality === sp.slug) ? { kind: "book", step: "service", dept } : { kind: "book", step: "doctor", dept }; }
  return { kind: "book", step: "need" };
}

function dateLabel(d: string, hi: boolean) {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString(hi ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
function Loading({ hi }: { hi: boolean }) {
  return <span className="bot-typing inline-flex items-center gap-1 py-1" role="status" aria-label={hi ? "देख रहे हैं" : "Checking"}><span /><span /><span /></span>;
}
function Back({ onClick, hi }: { onClick: () => void; hi: boolean }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-muted hover:text-navy"><ChevronLeft className="size-3.5" aria-hidden />{hi ? "पीछे" : "Back"}</button>;
}

/** The card for the current step, shown at the end of the conversation. */
export function FlowCard({ flow, ctx }: { flow: Flow; ctx: FlowCtx }) {
  const hi = ctx.lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const { catalog, go } = ctx;
  const depts: Dept[] = [...catalog.specialities.map((s) => ({ key: s.slug, name: s.name, specialityId: s.id, slug: s.slug })), dentalDept(hi)];
  const consultDoctors = (dept: Dept) => catalog.doctors.filter((d) => (dept.dental ? isDental(d) : !isDental(d) && !isAnaesthetist(d))).sort((a, b) => Number(b.online) - Number(a.online));
  const wrap = (children: React.ReactNode) => <div className="animate-ai-msg ml-8 rounded-[12px] border border-lavender-2 bg-white p-3 shadow-[0_6px_18px_-12px_rgb(11_37_69/0.5)]">{children}</div>;
  const waLink = (text: string) => `https://wa.me/${ctx.whatsapp}?text=${encodeURIComponent(text)}`;

  if (flow.kind === "callback") {
    return wrap(<>
      <p className="text-[13.5px] text-ink">{L("Leave your name and mobile number on the callback form and the hospital team will call you back. Or reach us now:", "कॉल बैक फ़ॉर्म में नाम और मोबाइल नंबर छोड़ें, अस्पताल की टीम आपको कॉल करेगी। या अभी संपर्क करें:")}</p>
      <div className="mt-2.5 grid gap-2">
        <a href={ctx.hrefs.callback} className={cn(action, "bg-amber text-navy hover:bg-amber-light")}><PhoneCall className="size-4" aria-hidden />{L("Open the callback form", "कॉल बैक फ़ॉर्म खोलें")}</a>
        <div className="grid grid-cols-2 gap-2">
          <a href={`tel:${ctx.phone}`} className={cn(action, "bg-teal-deep text-white hover:bg-navy")}><Phone className="size-4" aria-hidden />{L("Call", "कॉल करें")}</a>
          <a href={waLink(L("Hello Pankaj ENT Hospital, please call me back.", "नमस्ते पंकज ईएनटी अस्पताल, कृपया मुझे कॉल बैक करें।"))} target="_blank" rel="noopener noreferrer" className={cn(action, "bg-whatsapp text-white hover:opacity-90")}><WhatsAppIcon className="size-4" />WhatsApp</a>
        </div>
      </div>
    </>);
  }

  if (flow.kind === "doctors") {
    const list = catalog.doctors;
    return wrap(<>
      <p className="mb-2 text-[13.5px] font-semibold text-navy">{L("Our doctors", "हमारे डॉक्टर")}</p>
      <ul className="grid gap-2">
        {list.map((d) => (
          <li key={d.slug} className="flex items-center gap-2 rounded-[10px] bg-lavender px-2.5 py-2">
            <UserRound className="size-4 shrink-0 text-teal-strong" aria-hidden />
            <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13.5px] font-bold text-navy">{d.name}</span><span className="block truncate text-[12px] text-muted">{d.role}</span></span>
            <a href={`${ctx.hrefs.prefix}/doctors/${d.slug}/`} className="shrink-0 text-[12px] font-semibold text-teal-strong hover:underline">{L("Profile", "प्रोफ़ाइल")}</a>
            {!isAnaesthetist(d) && <button type="button" onClick={() => { const dept = isDental(d) ? dentalDept(hi) : generalDept(hi); go(d.online ? { kind: "book", step: "date", dept, doc: d } : { kind: "book", step: "offline", dept, doc: d, reason: "doctor" }, L(`Book with ${d.name}`, `${d.name} के साथ बुक करें`)); }} className="shrink-0 rounded-full bg-amber px-2.5 py-1 text-[12px] font-bold text-navy hover:bg-amber-light">{L("Book", "बुक")}</button>}
          </li>
        ))}
      </ul>
      {ctx.opd && <p className="mt-2 text-[12px] leading-5 text-muted">{ctx.opd}</p>}
    </>);
  }

  if (flow.kind === "browse") {
    if (!flow.dept) return wrap(<>
      <p className="mb-2 text-[13.5px] font-semibold text-navy">{L("Choose a department to see its services", "सेवाएँ देखने के लिए विभाग चुनें")}</p>
      <div className="flex flex-wrap gap-1.5">{depts.map((d) => <button key={d.key} type="button" className={chip} onClick={() => go({ kind: "browse", dept: d }, d.name)}>{d.name}</button>)}</div>
    </>);
    const dept = flow.dept;
    const services = catalog.treatments.filter((t) => t.speciality === dept.slug);
    return wrap(<>
      <div className="mb-2 flex items-center justify-between gap-2"><p className="text-[13.5px] font-semibold text-navy">{dept.name}</p><Back hi={hi} onClick={() => go({ kind: "browse" })} /></div>
      {dept.dental
        ? <a href={ctx.hrefs.dental} className={cn(chip, "inline-flex items-center gap-1")}>{L("Dental care services", "दाँतों की सेवाएँ")}<ArrowUpRight className="size-3" aria-hidden /></a>
        : services.length > 0
          ? <div className="flex flex-wrap gap-1.5">{services.map((t) => <a key={t.slug} href={`${ctx.hrefs.prefix}/${t.slug}/`} className={cn(chip, "inline-flex items-center gap-1")}>{t.title}<ArrowUpRight className="size-3" aria-hidden /></a>)}</div>
          : <a href={`${ctx.hrefs.prefix}/specialities/${dept.slug}/`} className={cn(chip, "inline-flex items-center gap-1")}>{L("See this department", "यह विभाग देखें")}<ArrowUpRight className="size-3" aria-hidden /></a>}
      {dept.slug && <a href={`${ctx.hrefs.prefix}/specialities/${dept.slug}/`} className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-strong hover:underline">{L("All procedures in this department", "इस विभाग की सभी प्रक्रियाएँ")}<ArrowUpRight className="size-3" aria-hidden /></a>}
      <button type="button" onClick={() => go(services.length && !dept.dental ? { kind: "book", step: "service", dept } : { kind: "book", step: "doctor", dept }, L(`Book for ${dept.name}`, `${dept.name} के लिए बुक करें`))} className={cn(action, "mt-2.5 w-full bg-amber text-navy hover:bg-amber-light")}><CalendarCheck className="size-4" aria-hidden />{L("Book an appointment for this", "इसके लिए अपॉइंटमेंट बुक करें")}</button>
    </>);
  }

  // Booking
  if (flow.step === "need") return wrap(<>
    <p className="mb-2 text-[13.5px] font-semibold text-navy">{L("What is the visit for?", "किस लिए दिखाना है?")}</p>
    <div className="flex flex-wrap gap-1.5">
      {depts.map((d) => <button key={d.key} type="button" className={chip} onClick={() => go(d.dental ? { kind: "book", step: "doctor", dept: d } : catalog.treatments.some((t) => t.speciality === d.slug) ? { kind: "book", step: "service", dept: d } : { kind: "book", step: "doctor", dept: d }, d.name)}>{d.name}</button>)}
      <button type="button" className={chip} onClick={() => go({ kind: "book", step: "doctor", dept: generalDept(hi) }, L("Not sure, general ENT check-up", "पक्का नहीं, सामान्य ईएनटी जाँच"))}>{L("Not sure, general check-up", "पक्का नहीं, सामान्य जाँच")}</button>
    </div>
  </>);

  if (flow.step === "service") {
    const services = catalog.treatments.filter((t) => t.speciality === flow.dept.slug);
    return wrap(<>
      <div className="mb-2 flex items-center justify-between gap-2"><p className="text-[13.5px] font-semibold text-navy">{L("Any particular service?", "कोई खास सेवा?")}</p><Back hi={hi} onClick={() => go({ kind: "book", step: "need" })} /></div>
      <div className="flex flex-wrap gap-1.5">
        {services.map((t) => <button key={t.slug} type="button" className={chip} onClick={() => go({ kind: "book", step: "doctor", dept: flow.dept, svc: t }, t.title)}>{t.title}</button>)}
        <button type="button" className={cn(chip, "border-amber bg-[#fff6dc]")} onClick={() => go({ kind: "book", step: "doctor", dept: flow.dept }, L("Just a consultation", "सिर्फ़ परामर्श"))}>{L("Just a consultation", "सिर्फ़ परामर्श")}</button>
      </div>
    </>);
  }

  if (flow.step === "doctor") {
    const docs = consultDoctors(flow.dept);
    const firstOnline = docs.find((d) => d.online);
    return wrap(<>
      <div className="mb-2 flex items-center justify-between gap-2"><p className="text-[13.5px] font-semibold text-navy">{L("Choose a doctor", "डॉक्टर चुनें")}</p><Back hi={hi} onClick={() => go({ kind: "book", step: "need" })} /></div>
      <div className="grid gap-1.5">
        {docs.map((d) => (
          <button key={d.slug} type="button" onClick={() => go(d.online ? { kind: "book", step: "date", dept: flow.dept, svc: flow.svc, doc: d } : { kind: "book", step: "offline", dept: flow.dept, svc: flow.svc, doc: d, reason: "doctor" }, d.name)}
            className="flex items-center gap-2 rounded-[10px] border border-lavender-2 bg-white px-3 py-2 text-left hover:border-teal-deep hover:bg-lavender">
            <UserRound className="size-4 shrink-0 text-teal-strong" aria-hidden />
            <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13.5px] font-bold text-navy">{d.name}</span><span className="block truncate text-[12px] text-muted">{d.role}</span></span>
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", d.online ? "bg-amber text-navy" : "bg-lavender text-muted")}>{d.online ? L("Online slots", "ऑनलाइन स्लॉट") : L("By request", "रिक्वेस्ट से")}</span>
          </button>
        ))}
        {firstOnline && docs.length > 1 && <button type="button" className={chip} onClick={() => go({ kind: "book", step: "date", dept: flow.dept, svc: flow.svc, doc: firstOnline, any: true }, L("Any available doctor", "कोई भी उपलब्ध डॉक्टर"))}>{L("Any available doctor", "कोई भी उपलब्ध डॉक्टर")}</button>}
      </div>
    </>);
  }

  if (flow.step === "date") return wrap(<DateStep flow={flow} ctx={ctx} />);
  if (flow.step === "time") return wrap(<TimeStep flow={flow} ctx={ctx} />);

  if (flow.step === "review") {
    const q = new URLSearchParams({ from: "assistant", doctor: flow.any ? "any" : flow.doc.id, date: flow.date, time: flow.time.value });
    if (flow.svc) q.set("treatment", flow.svc.id); else if (flow.dept.specialityId) q.set("speciality", flow.dept.specialityId);
    const who = flow.any ? L("Any available doctor", "कोई भी उपलब्ध डॉक्टर") : flow.doc.name;
    const what = flow.svc?.title ?? flow.dept.name;
    const text = hi
      ? `नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट चाहिए।\nविभाग: ${what}\nडॉक्टर: ${who}\nतारीख: ${dateLabel(flow.date, true)}\nसमय: ${flow.time.label}`
      : `Hello Pankaj ENT Hospital, I would like an appointment.\nFor: ${what}\nDoctor: ${who}\nDate: ${dateLabel(flow.date, false)}\nTime: ${flow.time.label}`;
    return wrap(<>
      <p className="text-[13.5px] font-semibold text-navy">{L("Your appointment choice", "आपकी अपॉइंटमेंट पसंद")}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-[10px] bg-[#fff6dc] px-3 py-2 text-[13px]">
        <dt className="text-muted">{L("For", "किसके लिए")}</dt><dd className="font-semibold text-navy">{what}</dd>
        <dt className="text-muted">{L("Doctor", "डॉक्टर")}</dt><dd className="font-semibold text-navy">{who}</dd>
        <dt className="text-muted">{L("Date", "तारीख")}</dt><dd className="font-semibold text-navy">{dateLabel(flow.date, hi)}</dd>
        <dt className="text-muted">{L("Time", "समय")}</dt><dd className="font-semibold text-navy">{flow.time.label}</dd>
      </dl>
      <a href={`${ctx.hrefs.book}?${q.toString()}`} className={cn(action, "mt-2.5 w-full bg-amber text-navy hover:bg-amber-light")}><CalendarCheck className="size-4" aria-hidden />{L("Confirm on the booking page", "बुकिंग पेज पर पक्का करें")}</a>
      <a href={waLink(text)} target="_blank" rel="noopener noreferrer" className={cn(action, "mt-2 w-full bg-whatsapp text-white hover:opacity-90")}><WhatsAppIcon className="size-4" />{L("Or send on WhatsApp", "या व्हाट्सऐप पर भेजें")}</a>
      <p className="mt-2 text-[11.5px] leading-4 text-muted">{L("On the booking page your choices are already filled in: sign in, add the patient's name, age and mobile, and the appointment is confirmed with a reference number.", "बुकिंग पेज पर आपकी पसंद पहले से भरी होगी: लॉगिन करें, मरीज़ का नाम, उम्र और मोबाइल डालें, और रेफरेंस नंबर के साथ अपॉइंटमेंट पक्का हो जाएगा।")}</p>
      <div className="mt-1.5"><Back hi={hi} onClick={() => go({ kind: "book", step: "time", dept: flow.dept, svc: flow.svc, doc: flow.doc, any: flow.any, date: flow.date })} /></div>
    </>);
  }

  // offline: this doctor or date has no online slots; the hospital team arranges the time.
  const doc = flow.doc;
  const what = flow.svc?.title ?? flow.dept.name;
  const text = hi
    ? `नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट चाहिए।\nविभाग: ${what}${doc ? `\nडॉक्टर: ${doc.name}` : ""}\nकृपया समय बताएँ।`
    : `Hello Pankaj ENT Hospital, I would like an appointment.\nFor: ${what}${doc ? `\nDoctor: ${doc.name}` : ""}\nPlease let me know a suitable time.`;
  const why = flow.reason === "closed" ? L("Online booking is paused right now.", "ऑनलाइन बुकिंग अभी बंद है।")
    : flow.reason === "full" ? L("No online times are open in the next few weeks.", "अगले कुछ हफ़्तों में कोई ऑनलाइन समय खाली नहीं है।")
    : doc ? L(`${doc.name}'s appointments are arranged by the hospital team.`, `${doc.name} का अपॉइंटमेंट अस्पताल की टीम तय करती है।`) : "";
  return wrap(<>
    <p className="text-[13.5px] text-ink">{why} {L("Send a request on WhatsApp or ask for a callback, and we will fix a time with you.", "व्हाट्सऐप पर रिक्वेस्ट भेजें या कॉल बैक माँगें, हम आपके साथ समय तय करेंगे।")}</p>
    {(doc?.opd || ctx.opd) && <p className="mt-1.5 text-[12.5px] leading-5 text-muted">{doc?.opd ? `${L("OPD", "ओपीडी")}: ${doc.opd}` : ctx.opd}</p>}
    <div className="mt-2.5 grid gap-2">
      <a href={waLink(text)} target="_blank" rel="noopener noreferrer" className={cn(action, "bg-whatsapp text-white hover:opacity-90")}><WhatsAppIcon className="size-4" />{L("Request on WhatsApp", "व्हाट्सऐप पर रिक्वेस्ट भेजें")}</a>
      {flow.dept.dental && <a href={ctx.hrefs.dental} className={cn(action, "bg-amber text-navy hover:bg-amber-light")}><CalendarCheck className="size-4" aria-hidden />{L("Dental appointment form", "दाँतों का अपॉइंटमेंट फ़ॉर्म")}</a>}
      <div className="grid grid-cols-2 gap-2">
        <a href={ctx.hrefs.callback} className={cn(action, "border border-teal-deep/40 bg-white text-teal-strong hover:bg-lavender")}><PhoneCall className="size-4" aria-hidden />{L("Callback", "कॉल बैक")}</a>
        <a href={`tel:${ctx.phone}`} className={cn(action, "bg-teal-deep text-white hover:bg-navy")}><Phone className="size-4" aria-hidden />{L("Call", "कॉल करें")}</a>
      </div>
    </div>
    <div className="mt-1.5"><Back hi={hi} onClick={() => go({ kind: "book", step: "doctor", dept: flow.dept, svc: flow.svc })} /></div>
  </>);
}

type MonthDays = { bookingOpen: boolean; mode?: string; days?: { date: string; state: string }[] };
type DaySlots = { bookingOpen: boolean; mode?: string; slots?: { start: string; end: string; available: boolean }[]; windows?: { key: TimeWindow; available: boolean }[] };

/** The next open dates for this doctor, read from the live booking calendar (aggregate availability only). */
function DateStep({ flow, ctx }: { flow: Extract<Flow, { step: "date" }>; ctx: FlowCtx }) {
  const hi = ctx.lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const [dates, setDates] = useState<string[] | null>(null);
  const { go } = ctx;
  useEffect(() => {
    let off = false;
    const today = todayIST();
    const months = [today.slice(0, 7), addDays(`${today.slice(0, 7)}-28`, 7).slice(0, 7)];
    Promise.all(months.map((m) => apiFetch<MonthDays>(`/api/public/availability?doctor=${encodeURIComponent(flow.doc.id)}&month=${m}`))).then((rs) => {
      if (off) return;
      if (rs.some((r) => r.ok && !r.data.bookingOpen)) { go({ kind: "book", step: "offline", dept: flow.dept, svc: flow.svc, doc: flow.doc, reason: "closed" }); return; }
      const open = rs.flatMap((r) => (r.ok ? r.data.days ?? [] : [])).filter((d) => d.state === "available" || d.state === "open").map((d) => d.date).slice(0, 8);
      if (!rs.some((r) => r.ok)) { go({ kind: "book", step: "offline", dept: flow.dept, svc: flow.svc, doc: flow.doc, reason: "closed" }); return; }
      if (!open.length) { go({ kind: "book", step: "offline", dept: flow.dept, svc: flow.svc, doc: flow.doc, reason: "full" }); return; }
      setDates(open);
    });
    return () => { off = true; };
  }, [flow, go]);
  return <>
    <div className="mb-2 flex items-center justify-between gap-2"><p className="text-[13.5px] font-semibold text-navy">{L("Pick a date", "तारीख चुनें")}</p><Back hi={hi} onClick={() => go({ kind: "book", step: "doctor", dept: flow.dept, svc: flow.svc })} /></div>
    {!dates ? <Loading hi={hi} /> : (
      <div className="grid grid-cols-2 gap-1.5">
        {dates.map((d) => <button key={d} type="button" className={cn(chip, "text-center")} onClick={() => go({ kind: "book", step: "time", dept: flow.dept, svc: flow.svc, doc: flow.doc, any: flow.any, date: d }, dateLabel(d, hi))}>{dateLabel(d, hi)}</button>)}
      </div>
    )}
  </>;
}

/** Open times on the chosen date: exact slots, or morning/afternoon/evening when the hospital confirms times itself. */
function TimeStep({ flow, ctx }: { flow: Extract<Flow, { step: "time" }>; ctx: FlowCtx }) {
  const hi = ctx.lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const [opts, setOpts] = useState<{ value: string; label: string }[] | null>(null);
  const { go } = ctx;
  useEffect(() => {
    let off = false;
    apiFetch<DaySlots>(`/api/public/availability?for=booking&doctor=${encodeURIComponent(flow.doc.id)}&date=${flow.date}`).then((r) => {
      if (off) return;
      if (!r.ok || !r.data.bookingOpen) { go({ kind: "book", step: "offline", dept: flow.dept, svc: flow.svc, doc: flow.doc, reason: "closed" }); return; }
      const list = r.data.mode === "preference"
        ? (r.data.windows ?? []).filter((w) => w.available).map((w) => ({ value: w.key, label: WINDOW_LABEL[w.key][ctx.lang] }))
        : (r.data.slots ?? []).filter((s) => s.available).map((s) => ({ value: s.start, label: fmt12(s.start) }));
      setOpts(list);
    });
    return () => { off = true; };
  }, [flow, go, ctx.lang]);
  return <>
    <div className="mb-2 flex items-center justify-between gap-2"><p className="text-[13.5px] font-semibold text-navy">{L(`Times on ${dateLabel(flow.date, false)}`, `${dateLabel(flow.date, true)} के समय`)}</p><Back hi={hi} onClick={() => go({ kind: "book", step: "date", dept: flow.dept, svc: flow.svc, doc: flow.doc, any: flow.any })} /></div>
    {!opts ? <Loading hi={hi} /> : opts.length === 0
      ? <p className="text-[13px] text-muted">{L("This date just filled up. Please go back and pick another date.", "यह तारीख अभी भर गई। पीछे जाकर दूसरी तारीख चुनें।")}</p>
      : <div className="grid max-h-[176px] grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">{opts.slice(0, 24).map((o) => <button key={o.value} type="button" className={cn(chip, "px-2 text-center")} onClick={() => go({ kind: "book", step: "review", dept: flow.dept, svc: flow.svc, doc: flow.doc, any: flow.any, date: flow.date, time: o }, o.label)}>{o.label}</button>)}</div>}
  </>;
}
