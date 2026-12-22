"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Send, X, Phone, ChevronDown, CalendarCheck, RotateCcw, ArrowUpRight, Stethoscope, UserRound, PhoneCall } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/http";
import { BotAvatar } from "./bot-avatar";
import { FlowCard, bookingStart, type Flow } from "./assistant-flows";

interface Msg { from: "bot" | "me"; text: string; links?: { label: string; href: string }[] }
/** A suggestion either asks the assistant (`ask`) or goes straight to a real page (`href`). */
export interface Suggestion { label: string; ask?: string; href?: string }
export interface AssistantCatalog {
  specialities: { id: string; slug: string; name: string }[];
  treatments: { id: string; slug: string; title: string; kind: string; speciality: string | null }[];
  /** `online`: the doctor takes online bookings with live slots; others are booked through the hospital team. */
  doctors: { id: string; slug: string; name: string; role: string; roleEn: string; online: boolean; opd?: string }[];
  conditions: { slug: string; name: string; speciality: string }[];
}

const STORE = "ent-assistant-v1";

/**
 * Suggestions for the page the visitor is on. They come from the published catalogue (department, treatment and doctor
 * names passed in by the layout) and only point to pages that exist; questions use wording the assistant answers from
 * the hospital's approved content. Pages without specific context get the general set.
 */
export function suggestionsFor(pathname: string, lang: Lang, cat: AssistantCatalog, urls: { book: (page?: string) => string; contact: string; doctors: string; specialities: string; callback: string; hp: (p: string) => string }): Suggestion[] {
  const hi = lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const path = pathname.replace(/^\/hi(?=\/|$)/, "").replace(/\/+$/, "");
  const seg = path.split("/").filter(Boolean);
  const first = seg[0] ?? "";
  const slug = seg[1] ?? seg[0] ?? "";
  const general: Suggestion[] = [
    { label: L("How can I book an appointment?", "अपॉइंटमेंट कैसे बुक करें?"), ask: L("How to book an appointment", "अपॉइंटमेंट कैसे बुक करें") },
    { label: L("Find an ENT specialist", "ईएनटी विशेषज्ञ खोजें"), href: urls.doctors },
    { label: L("Explore hearing and sinus services", "सुनने और साइनस की सेवाएँ देखें"), ask: L("Which departments are available", "कौन-से डिपार्टमेंट हैं") },
    { label: L("OPD timings", "ओपीडी समय"), ask: L("OPD timings", "ओपीडी समय") },
  ];
  const hearingSet = (page: string): Suggestion[] => [
    { label: L("Explore available hearing services", "उपलब्ध सुनने की सेवाएँ देखें"), ask: L("Hearing test (audiometry)", "सुनने की जाँच (ऑडियोमेट्री)") },
    { label: L("How can I book a hearing assessment?", "सुनने की जाँच कैसे बुक करें?"), ask: L("How to book an appointment", "अपॉइंटमेंट कैसे बुक करें") },
    { label: L("Find an ear specialist", "कान के विशेषज्ञ खोजें"), href: urls.doctors },
    { label: L("Request an appointment", "अपॉइंटमेंट का अनुरोध"), href: urls.book(page) },
  ];
  const sinusSet = (page: string): Suggestion[] => [
    { label: L("Learn about available sinus procedures", "उपलब्ध साइनस प्रक्रियाओं के बारे में जानें"), ask: L("Sinus treatment", "साइनस का इलाज") },
    { label: L("Find a relevant specialist", "संबंधित विशेषज्ञ खोजें"), href: urls.doctors },
    { label: L("Request a consultation", "परामर्श का अनुरोध"), href: urls.book(page) },
    { label: L("OPD timings", "ओपीडी समय"), ask: L("OPD timings", "ओपीडी समय") },
  ];

  if (!first) return general;
  if (first === "contact-us") return [
    { label: L("Get hospital directions", "अस्पताल का रास्ता"), ask: L("Hospital address", "अस्पताल का पता") },
    { label: L("Check OPD timings", "ओपीडी समय देखें"), ask: L("OPD timings", "ओपीडी समय") },
    { label: L("Request a callback", "कॉल बैक का अनुरोध"), href: urls.callback },
    { label: L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book() },
  ];
  if (first === "doctors" && seg[1]) {
    const d = cat.doctors.find((x) => x.slug === seg[1]);
    return [
      { label: L("Check consultation availability", "परामर्श की उपलब्धता देखें"), ask: L("OPD timings", "ओपीडी समय") },
      { label: d ? L(`Book an appointment with ${d.name}`, `${d.name} के साथ अपॉइंटमेंट`) : L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book(`/doctors/${seg[1]}/`) },
      { label: L("Explore related departments", "संबंधित विभाग देखें"), href: urls.specialities },
      { label: L("Request a callback", "कॉल बैक का अनुरोध"), href: urls.callback },
    ];
  }
  if (first === "doctors") return [
    { label: L("Which doctor should I see?", "किस डॉक्टर को दिखाऊँ?"), ask: L("Tell me about the doctor", "डॉक्टर के बारे में बताइए") },
    { label: L("Check OPD timings", "ओपीडी समय देखें"), ask: L("OPD timings", "ओपीडी समय") },
    { label: L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book() },
  ];
  if (first === "specialities" && seg[1]) {
    const sp = cat.specialities.find((x) => x.slug === seg[1]);
    const page = `/specialities/${seg[1]}/`;
    if (seg[1] === "ear-hearing-balance") return hearingSet(page);
    if (seg[1] === "nose-sinus") return sinusSet(page);
    const services = cat.treatments.filter((t) => sp && t.speciality === sp.slug).slice(0, 2);
    return [
      ...services.map((t) => ({ label: L(`Tell me about ${t.title}`, `${t.title} के बारे में बताइए`), ask: L(`Tell me about ${t.title}`, `${t.title} के बारे में बताइए`) })),
      { label: L("Find a relevant specialist", "संबंधित विशेषज्ञ खोजें"), href: urls.doctors },
      { label: L("Request a consultation", "परामर्श का अनुरोध"), href: urls.book(page) },
    ];
  }
  if (first === "specialities") return [
    { label: L("Which departments are available?", "कौन-से डिपार्टमेंट हैं?"), ask: L("Which departments are available", "कौन-से डिपार्टमेंट हैं") },
    { label: L("Find an ENT specialist", "ईएनटी विशेषज्ञ खोजें"), href: urls.doctors },
    { label: L("Not sure where to start? Symptom guide", "कहाँ से शुरू करें? सिम्पटम गाइड"), href: urls.hp("/symptom-guide/") },
    { label: L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book() },
  ];
  if (first === "book-appointment" || first === "appointment-status") return [
    { label: L("How does booking work?", "बुकिंग कैसे काम करती है?"), ask: L("How to book an appointment", "अपॉइंटमेंट कैसे बुक करें") },
    { label: L("Check OPD timings", "ओपीडी समय देखें"), ask: L("OPD timings", "ओपीडी समय") },
    { label: L("Cashless insurance", "कैशलेस बीमा"), ask: L("Cashless insurance", "कैशलेस बीमा") },
    { label: L("Call the hospital", "अस्पताल को कॉल करें"), href: urls.hp("/contact-us/") },
  ];
  if (first === "insurance-tpa" || first === "ayushman-bharat") return [
    { label: L("Cashless insurance", "कैशलेस बीमा"), ask: L("Cashless insurance", "कैशलेस बीमा") },
    { label: L("Ayushman Bharat", "आयुष्मान भारत"), ask: L("Ayushman Bharat", "आयुष्मान भारत") },
    { label: L("Request a callback", "कॉल बैक का अनुरोध"), href: urls.callback },
  ];
  // A treatment, clinic or diagnostic page: the slug is looked up in the published catalogue.
  const tr = cat.treatments.find((t) => t.slug === slug);
  if (tr) {
    const page = `/${tr.slug}/`;
    if (/audiometry|hearing|cochlear|speech|vertigo|ear-/.test(tr.slug)) return hearingSet(page);
    if (/sinus|nose|allergy|endoscopy/.test(tr.slug)) return sinusSet(page);
    return [
      { label: L(`Tell me about ${tr.title}`, `${tr.title} के बारे में बताइए`), ask: L(`Tell me about ${tr.title}`, `${tr.title} के बारे में बताइए`) },
      { label: L("Find a relevant specialist", "संबंधित विशेषज्ञ खोजें"), href: urls.doctors },
      { label: L("Request a consultation", "परामर्श का अनुरोध"), href: urls.book(page) },
      { label: L("OPD timings", "ओपीडी समय"), ask: L("OPD timings", "ओपीडी समय") },
    ];
  }
  if (first === "conditions" && seg[1]) {
    const c = cat.conditions.find((x) => x.slug === seg[1]);
    const page = `/conditions/${seg[1]}/`;
    if (c?.speciality === "ear-hearing-balance") return hearingSet(page);
    if (c?.speciality === "nose-sinus") return sinusSet(page);
    return [
      { label: L("Which department treats this?", "इसका इलाज किस विभाग में होता है?"), ask: L("Which departments are available", "कौन-से डिपार्टमेंट हैं") },
      { label: L("Find a relevant specialist", "संबंधित विशेषज्ञ खोजें"), href: urls.doctors },
      { label: c ? L(`Book a consultation for ${c.name}`, `${c.name} के लिए परामर्श बुक करें`) : L("Request a consultation", "परामर्श का अनुरोध"), href: urls.book(page) },
      { label: L("OPD timings", "ओपीडी समय"), ask: L("OPD timings", "ओपीडी समय") },
    ];
  }
  if (first === "conditions") return [
    { label: L("Which department should I visit?", "किस विभाग में जाऊँ?"), ask: L("Which departments are available", "कौन-से डिपार्टमेंट हैं") },
    { label: L("Not sure? Use the symptom guide", "पक्का नहीं? सिम्पटम गाइड देखें"), href: urls.hp("/symptom-guide/") },
    { label: L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book() },
  ];
  if (first === "hearing-check") return hearingSet("/hearing-check/");
  if (first === "symptom-guide" || first === "health-education" || first === "ent-anatomy") return [
    { label: L("Which department should I visit?", "किस विभाग में जाऊँ?"), ask: L("Which departments are available", "कौन-से डिपार्टमेंट हैं") },
    { label: L("Find an ENT specialist", "ईएनटी विशेषज्ञ खोजें"), href: urls.doctors },
    { label: L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book() },
  ];
  return general;
}

export interface AssistantProps { lang: Lang; phone: string; phoneDisplay: string; whatsapp: string; opd: string; catalog: AssistantCatalog; hrefs: { book: string; contact: string; doctors: string; specialities: string; callback: string; dental: string; prefix: string } }

/** The chat panel. Loaded on first open by the small shell in assistant.tsx, so its code is not on the page's critical path. */
export default function AssistantPanel({ lang: pageLang, phone, phoneDisplay, whatsapp, opd, catalog, hrefs, onMinimize, onClose }: AssistantProps & { onMinimize: () => void; onClose: () => void }) {
  // The chat has its own English / हिन्दी switch; it starts in the page language.
  const [lang, setLang] = useState<Lang>(pageLang);
  const hi = lang === "hi";
  const [flow, setFlow] = useState<Flow | null>(null);
  const pathname = usePathname() || "/";
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Conversation history lives only in this browser tab (sessionStorage) and is gone when the tab closes.
  useEffect(() => {
    // Restored after hydration (sessionStorage does not exist on the server). Deferred so the state update is not synchronous.
    const t = setTimeout(() => {
      try { const raw = sessionStorage.getItem(STORE); if (raw) setMsgs(JSON.parse(raw) as Msg[]); const l = sessionStorage.getItem(`${STORE}-lang`); if (l === "en" || l === "hi") setLang(l); } catch { /* ignore */ }
      setReady(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (ready) { try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch { /* ignore */ } } }, [msgs, ready]);

  const urls = useMemo(() => ({
    book: (page?: string) => `${hrefs.book}?from=assistant${page ? `&page=${encodeURIComponent(page)}` : ""}`,
    contact: hrefs.contact, doctors: hrefs.doctors, specialities: hrefs.specialities, callback: hrefs.callback,
    hp: (p: string) => `${hrefs.prefix}${p}`,
  }), [hrefs]);
  const suggestions = useMemo(() => suggestionsFor(pathname, lang, catalog, urls), [pathname, lang, catalog, urls]);

  const greeting = hi ? "नमस्ते! मैं ENT असिस्टेंट हूँ। मैं अपॉइंटमेंट बुक करने, सही विभाग और डॉक्टर चुनने, सेवाएँ देखने, कॉल बैक, समय, पता और बीमा में मदद कर सकता हूँ। मैं बीमारी की पहचान या दवा नहीं बताता।" : "Hello! I'm the ENT Assistant. I can help you book an appointment, choose the right department and doctor, explore our services, request a callback, and answer questions on timings, location and insurance. I can't diagnose or suggest medicines.";

  useEffect(() => { const t = setTimeout(() => inputRef.current?.focus(), 60); return () => clearTimeout(t); }, []);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy, flow]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onMinimize(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onMinimize]);
  // On phones the panel is a full-screen sheet: stop the page behind it from scrolling.
  useEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Guided tasks. `go` moves a task on and writes the visitor's choice (and the assistant's next line) into the chat.
  const go = useCallback((next: Flow | null, choice?: string, botLine?: string) => {
    setMsgs((m) => [...m, ...(choice ? [{ from: "me" as const, text: choice }] : []), ...(botLine ? [{ from: "bot" as const, text: botLine }] : [])]);
    setFlow(next);
  }, []);
  const L = (en: string, h: string) => (hi ? h : en);
  const startTask = (kind: Flow["kind"], choice?: string, typed?: string) => {
    const line = kind === "book" ? L("Let's book your appointment. I'll check the live calendar for open times.", "चलिए अपॉइंटमेंट बुक करते हैं। मैं खाली समय लाइव कैलेंडर से देखूँगा।")
      : kind === "browse" ? L("Here are our departments. Pick one to see its services.", "ये हमारे विभाग हैं। सेवाएँ देखने के लिए एक चुनें।")
      : kind === "doctors" ? L("These are our doctors. You can open a profile or book directly.", "ये हमारे डॉक्टर हैं। प्रोफ़ाइल देखें या सीधे बुक करें।")
      : L("Sure, the hospital team can call you back.", "ज़रूर, अस्पताल की टीम आपको कॉल बैक करेगी।");
    go(kind === "book" ? (typed ? bookingStart(typed, catalog, hi) : { kind: "book", step: "need" }) : (kind === "browse" ? { kind: "browse" } : kind === "doctors" ? { kind: "doctors" } : { kind: "callback" }), choice, line);
  };
  // Typed requests for a task open the guided task instead of a text answer.
  const TASKS: Array<[RegExp, Flow["kind"]]> = [
    [/(call ?back|callback|call me|कॉल बैक|kol bak|call karo|call kijiye)/i, "callback"],
    [/(\bbook|booking|appointment|appoint|slot|बुक|अपॉइंटमेंट|अपोइंटमेंट|dikhana|dikhane|milna hai|time lena)/i, "book"],
    [/(\bservices?\b|treatments? (do you|available|list)|what do you (treat|offer)|सेवाएँ|सेवाएं|सेवा|kya kya ilaj|ilaj hota)/i, "browse"],
    [/(which doctor|find (a |an )?doctor|doctors? list|our doctors|kaun se doctor|डॉक्टर कौन|कौन से डॉक्टर)/i, "doctors"],
  ];

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    const task = TASKS.find(([re]) => re.test(text) && !/(status|cancel|reschedul|रद्द|स्थिति)/i.test(text));
    if (task) { setInput(""); startTask(task[1], text, text); return; }
    setFlow(null);
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setBusy(true);
    const r = await apiFetch<{ answer: string; links: { label: string; href: string }[] }>("/api/assistant", { body: { message: text, lang } });
    setMsgs((m) => [...m, r.ok ? { from: "bot", text: r.data.answer, links: r.data.links } : { from: "bot", text: r.status === 0 ? (hi ? `कनेक्शन गड़बड़ी। कृपया ${phoneDisplay} पर कॉल करें।` : `Connection problem. Please call ${phoneDisplay}.`) : r.error.message, links: [{ label: phoneDisplay, href: `tel:${phone}` }] }]);
    setBusy(false);
  }
  function switchLang(l: Lang) { setLang(l); try { sessionStorage.setItem(`${STORE}-lang`, l); } catch { /* ignore */ } }
  const waText = (text: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
  // Quick replies: guided tasks first (booking, services, doctors, callback), then topics the assistant answers.
  const tasks: { label: string; kind: Flow["kind"]; icon: typeof CalendarCheck }[] = [
    { label: hi ? "अपॉइंटमेंट बुक करें" : "Book Appointment", kind: "book", icon: CalendarCheck },
    { label: hi ? "हमारी सेवाएँ" : "Our Services", kind: "browse", icon: Stethoscope },
    { label: hi ? "डॉक्टर खोजें" : "Find a Doctor", kind: "doctors", icon: UserRound },
    { label: hi ? "कॉल बैक" : "Request Callback", kind: "callback", icon: PhoneCall },
  ];
  const quick: { label: string; ask: string }[] = [
    { label: hi ? "आयुष्मान भारत (PM-JAY)" : "Ayushman Bharat (PM-JAY)", ask: hi ? "आयुष्मान भारत (PM-JAY)" : "Ayushman Bharat (PM-JAY)" },
    { label: hi ? "बच्चों के सुनने की जाँच (OAE/BERA)" : "Child Hearing Test (OAE/BERA)", ask: "Child hearing test (OAE/BERA)" },
    { label: hi ? "24×7 इमरजेंसी और फँसी चीज़" : "24×7 Emergency & Foreign Body", ask: hi ? "इमरजेंसी, कुछ फँस गया" : "Emergency, foreign body stuck" },
    { label: hi ? "अस्पताल का पता और समय" : "Hospital Location & Hours", ask: "Hospital location & hours" },
    { label: hi ? "कान / नाक / गले के लक्षण" : "Ear / Nose / Throat Symptoms", ask: hi ? "कान नाक गले के लक्षण" : "Ear, nose or throat symptoms" },
  ];
  function reset() { setMsgs([]); setFlow(null); try { sessionStorage.removeItem(STORE); } catch { /* ignore */ } }

  const asked = new Set(msgs.filter((m) => m.from === "me").map((m) => m.text));
  const chips = suggestions.filter((s) => !s.ask || !asked.has(s.ask)).slice(0, 4);

  return (
        <section id="assistant-panel" role="dialog" aria-label={hi ? "ENT असिस्टेंट" : "ENT Assistant"} aria-modal="false"
          className="animate-ai-pop fixed inset-0 z-[60] flex flex-col bg-white pt-[env(safe-area-inset-top)] md:inset-auto md:bottom-6 md:right-5 md:h-[min(640px,calc(100dvh-3rem))] md:w-[400px] md:overflow-hidden md:rounded-[var(--radius-panel)] md:border md:border-lavender-2 md:pt-0 md:shadow-[0_30px_80px_-20px_rgb(11_37_69/0.55)]">
          <header className="flex items-center gap-3 bg-teal-deep px-4 py-3 text-white">
            <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white/95"><BotAvatar size={38} /><span className="absolute bottom-0 right-0 size-3 rounded-full bg-[#3ddc97] ring-2 ring-teal-deep" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold leading-tight">{hi ? "ENT असिस्टेंट" : "ENT Assistant"}</span>
              <span className="mt-1 block"><div role="group" aria-label={hi ? "चैट की भाषा" : "Chat language"} className="inline-flex h-7 shrink-0 items-center rounded-full bg-white/15 p-[3px] text-[12px] font-bold">
              {(["en", "hi"] as const).map((l) => <button key={l} type="button" onClick={() => switchLang(l)} aria-pressed={lang === l} className={cn("h-full rounded-full px-2.5", lang === l ? "bg-white text-teal-deep" : "text-white hover:bg-white/15")}>{l === "en" ? "English" : "हिन्दी"}</button>)}
            </div></span>
            </span>
            {msgs.length > 0 && <button type="button" onClick={reset} className="grid size-9 place-items-center rounded-md hover:bg-white/15" aria-label={hi ? "नई बातचीत" : "Start a new chat"}><RotateCcw className="size-4" /></button>}
            <button type="button" onClick={onMinimize} className="grid size-9 place-items-center rounded-md hover:bg-white/15" aria-label={hi ? "छोटा करें" : "Minimize"}><ChevronDown className="size-5" /></button>
            <button type="button" onClick={() => { reset(); onClose(); }} className="grid size-9 place-items-center rounded-md hover:bg-white/15" aria-label={hi ? "बंद करें" : "Close and clear chat"}><X className="size-5" /></button>
          </header>

          <div className="border-b border-lavender-2 bg-lavender px-2 py-2">
            <p className="sr-only">{hi ? "झटपट विकल्प" : "Quick replies"}</p>
            <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
              {tasks.map((t) => <button key={t.kind} type="button" onClick={() => startTask(t.kind, t.label)} className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] font-bold", t.kind === "book" ? "bg-amber text-navy hover:bg-amber-light" : "border border-teal-deep/30 bg-white text-navy hover:border-teal-deep")}><t.icon className="size-3.5" aria-hidden />{t.label}</button>)}
              {quick.map((q) => <button key={q.label} type="button" disabled={busy} onClick={() => ask(q.ask)} className="shrink-0 whitespace-nowrap rounded-full border border-teal-deep/30 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-navy hover:border-teal-deep disabled:opacity-60">{q.label}</button>)}
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-white p-3" aria-live="polite">
            {[{ from: "bot", text: greeting } as Msg, ...msgs].map((m, i, all) => (
              <div key={i} className={cn("flex items-end gap-1.5", m.from === "me" && "justify-end")}>
              {m.from === "bot" && (all[i + 1]?.from !== "bot" ? <BotAvatar size={26} animated={false} className="mb-0.5" /> : <span className="w-[26px] shrink-0" aria-hidden />)}
              <div className={cn("animate-ai-msg max-w-[84%] rounded-[12px] px-3 py-2 text-[14.5px] leading-6", m.from === "me" ? "rounded-br-[4px] bg-teal-deep text-white" : "rounded-bl-[4px] bg-lavender text-ink")}>
                <p className="whitespace-pre-line">{m.text}</p>
                {m.links && m.links.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.links.map((l) => <a key={l.href + l.label} href={l.href} className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[12.5px] font-semibold text-teal-strong hover:bg-lavender-2" {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}<ArrowUpRight className="size-3" aria-hidden /></a>)}</div>}
              </div>
              </div>
            ))}
            {busy && <div className="flex items-end gap-1.5"><BotAvatar size={26} animated={false} /><span className="bot-typing inline-flex items-center gap-1 rounded-[12px] rounded-bl-[4px] bg-lavender px-3 py-3" role="status" aria-label={hi ? "जवाब लिखा जा रहा है" : "Typing"}><span /><span /><span /></span></div>}
            {flow && !busy && <FlowCard flow={flow} ctx={{ lang, catalog, opd, phone, phoneDisplay, whatsapp, hrefs: { book: hrefs.book, callback: hrefs.callback, dental: hrefs.dental, doctors: hrefs.doctors, prefix: hrefs.prefix }, go }} />}
            {!flow && !busy && chips.length > 0 && (
              <div className="pt-1">
                <p className="mb-1.5 text-[12px] font-semibold text-muted">{msgs.length === 0 ? (hi ? "इस पेज के लिए सुझाव:" : "Suggested for this page:") : (hi ? "और जानें:" : "You may also ask:")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {chips.map((s) => s.href
                    ? <a key={s.label} href={s.href} className="inline-flex items-center gap-1 rounded-md border border-teal-deep/40 bg-white px-3 py-2 text-[13.5px] font-semibold text-teal-strong hover:bg-lavender">{s.label}<ArrowUpRight className="size-3.5" aria-hidden /></a>
                    : <button key={s.label} type="button" onClick={() => ask(s.ask!)} className="rounded-md border border-lavender-2 bg-white px-3 py-2 text-left text-[13.5px] font-semibold text-navy hover:border-teal-deep">{s.label}</button>)}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex items-center gap-2 border-t border-lavender-2 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <label htmlFor="assistant-input" className="sr-only">{hi ? "अपना सवाल लिखें" : "Type your question"}</label>
            <input id="assistant-input" ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} enterKeyHint="send" placeholder={hi ? "सवाल लिखें… (निजी जानकारी न लिखें)" : "Ask a question… (no personal details)"} className="field !h-11 flex-1 !text-[16px]" autoComplete="off" />
            <button type="submit" disabled={busy || !input.trim()} className="grid size-11 place-items-center rounded-md bg-teal-deep text-white disabled:opacity-50" aria-label={hi ? "भेजें" : "Send"}><Send className="size-4" /></button>
          </form>
          <div className="grid grid-cols-2 gap-2 bg-lavender p-2">
            <a href={`tel:${phone}`} className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-teal-deep text-[13.5px] font-bold text-white hover:bg-navy" aria-label={`${hi ? "अभी कॉल करें" : "Call Now"} ${phoneDisplay}`}><Phone className="size-4" aria-hidden />{hi ? "अभी कॉल करें" : "Call Now"}</a>
            <a href={waText(hi ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे जानकारी चाहिए।" : "Hello Pankaj ENT Hospital, I would like some information.")} target="_blank" rel="noopener noreferrer" className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-whatsapp text-[13.5px] font-bold text-white hover:opacity-90"><WhatsAppIcon className="size-4" />{hi ? "व्हाट्सऐप करें" : "WhatsApp Us"}</a>
          </div>
        </section>
  );
}
