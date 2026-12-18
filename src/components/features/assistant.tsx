"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Send, X, Phone, Loader2, ChevronDown, CalendarCheck, PhoneCall, MessageCircle, RotateCcw, ArrowUpRight } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/http";

interface Msg { from: "bot" | "me"; text: string; links?: { label: string; href: string }[] }
/** A suggestion either asks the assistant (`ask`) or goes straight to a real page (`href`). */
export interface Suggestion { label: string; ask?: string; href?: string }
export interface AssistantCatalog {
  specialities: { slug: string; name: string }[];
  treatments: { slug: string; title: string; kind: string; speciality: string | null }[];
  doctors: { slug: string; name: string }[];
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
  if (first === "hearing-check") return hearingSet("/hearing-check/");
  if (first === "symptom-guide" || first === "health-education" || first === "ent-anatomy") return [
    { label: L("Which department should I visit?", "किस विभाग में जाऊँ?"), ask: L("Which departments are available", "कौन-से डिपार्टमेंट हैं") },
    { label: L("Find an ENT specialist", "ईएनटी विशेषज्ञ खोजें"), href: urls.doctors },
    { label: L("Book an appointment", "अपॉइंटमेंट बुक करें"), href: urls.book() },
  ];
  return general;
}

export function Assistant({ lang, phone, phoneDisplay, whatsapp, catalog, hrefs }: { lang: Lang; phone: string; phoneDisplay: string; whatsapp: string; catalog: AssistantCatalog; hrefs: { book: string; contact: string; doctors: string; specialities: string; callback: string; prefix: string } }) {
  const hi = lang === "hi";
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  // Conversation history lives only in this browser tab (sessionStorage) and is gone when the tab closes.
  useEffect(() => {
    // Restored after hydration (sessionStorage does not exist on the server). Deferred so the state update is not synchronous.
    const t = setTimeout(() => {
      try { const raw = sessionStorage.getItem(STORE); if (raw) setMsgs(JSON.parse(raw) as Msg[]); } catch { /* ignore */ }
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

  const greeting = hi ? "नमस्ते! मैं ENT असिस्टेंट हूँ। मैं अस्पताल की जानकारी में मदद कर सकता हूँ — समय, पता, डिपार्टमेंट, अपॉइंटमेंट और बीमा। मैं बीमारी की पहचान या दवा नहीं बताता।" : "Hello! I'm the ENT Assistant. I can help with hospital information: timings, location, departments, appointments and insurance. I can't diagnose or suggest medicines.";

  useEffect(() => { if (open) { const t = setTimeout(() => inputRef.current?.focus(), 60); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy, open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, []);
  // The phone bottom bar and the "Ask ENT Assistant" card control the panel through these events.
  useEffect(() => {
    const toggle = () => setOpen((o) => !o);
    const openIt = () => setOpen(true);
    window.addEventListener("ent-ai:toggle", toggle);
    window.addEventListener("ent-ai:open", openIt);
    return () => { window.removeEventListener("ent-ai:toggle", toggle); window.removeEventListener("ent-ai:open", openIt); };
  }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("ent-ai:state", { detail: open })); }, [open]);
  // On phones the panel is a full-screen sheet: stop the page behind it from scrolling.
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 767px)").matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setBusy(true);
    const r = await apiFetch<{ answer: string; links: { label: string; href: string }[] }>("/api/assistant", { body: { message: text, lang } });
    setMsgs((m) => [...m, r.ok ? { from: "bot", text: r.data.answer, links: r.data.links } : { from: "bot", text: r.status === 0 ? (hi ? `कनेक्शन गड़बड़ी। कृपया ${phoneDisplay} पर कॉल करें।` : `Connection problem. Please call ${phoneDisplay}.`) : r.error.message, links: [{ label: phoneDisplay, href: `tel:${phone}` }] }]);
    setBusy(false);
  }
  function reset() { setMsgs([]); try { sessionStorage.removeItem(STORE); } catch { /* ignore */ } }
  function minimize() { setOpen(false); launcherRef.current?.focus(); }

  const asked = new Set(msgs.filter((m) => m.from === "me").map((m) => m.text));
  const chips = suggestions.filter((s) => !s.ask || !asked.has(s.ask)).slice(0, 4);
  const action = "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-lavender-2 bg-white px-2 text-[12.5px] font-semibold text-navy hover:bg-lavender";

  return (
    <>
      {/* Desktop launcher. On phones the launcher is the "Assistant" item in the bottom bar. */}
      <button ref={launcherRef} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? "assistant-panel" : undefined} aria-label={hi ? "ENT असिस्टेंट खोलें" : "Open ENT Assistant"}
        className={cn("fixed bottom-6 right-5 z-40 hidden h-[52px] items-center gap-2.5 rounded-full bg-teal-deep pl-4 pr-5 text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(11_37_69/0.7)] ring-2 ring-white transition-transform hover:-translate-y-0.5 hover:bg-navy md:flex", open && "md:hidden")}>
        <span className="relative grid size-7 place-items-center rounded-full bg-amber text-navy"><MessageCircle className="size-4" aria-hidden /><span className="absolute inset-0 rounded-full bg-amber/60 animate-ai-ping" aria-hidden /></span>
        {hi ? "ENT असिस्टेंट" : "ENT Assistant"}
      </button>

      {open && (
        <section id="assistant-panel" role="dialog" aria-label={hi ? "ENT असिस्टेंट" : "ENT Assistant"} aria-modal="false"
          className="animate-ai-pop fixed inset-0 z-[60] flex flex-col bg-white pt-[env(safe-area-inset-top)] md:inset-auto md:bottom-6 md:right-5 md:h-[min(640px,calc(100dvh-3rem))] md:w-[400px] md:overflow-hidden md:rounded-[var(--radius-panel)] md:border md:border-lavender-2 md:pt-0 md:shadow-[0_30px_80px_-20px_rgb(11_37_69/0.55)]">
          <header className="flex items-center gap-3 bg-teal-deep px-4 py-3 text-white">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-navy"><MessageCircle className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold leading-tight">{hi ? "ENT असिस्टेंट" : "ENT Assistant"}</span>
              <span className="block text-[12.5px] text-white/85">{hi ? "पंकज ईएनटी अस्पताल की जानकारी" : "Pankaj ENT Hospital information"}</span>
            </span>
            {msgs.length > 0 && <button type="button" onClick={reset} className="grid size-9 place-items-center rounded-md hover:bg-white/15" aria-label={hi ? "नई बातचीत" : "Start a new chat"}><RotateCcw className="size-4" /></button>}
            <button type="button" onClick={minimize} className="grid size-9 place-items-center rounded-md hover:bg-white/15" aria-label={hi ? "छोटा करें" : "Minimize"}><ChevronDown className="size-5" /></button>
            <button type="button" onClick={() => { reset(); setOpen(false); }} className="grid size-9 place-items-center rounded-md hover:bg-white/15" aria-label={hi ? "बंद करें" : "Close and clear chat"}><X className="size-5" /></button>
          </header>

          <div className="flex gap-2 border-b border-lavender-2 bg-lavender p-2">
            <a href={urls.book()} className={action}><CalendarCheck className="size-3.5" aria-hidden />{hi ? "बुक करें" : "Book"}</a>
            <a href={urls.callback} className={action}><PhoneCall className="size-3.5" aria-hidden />{hi ? "कॉल बैक" : "Callback"}</a>
            <a href={`tel:${phone}`} className={action}><Phone className="size-3.5" aria-hidden />{hi ? "कॉल" : "Call"}</a>
            <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(hi ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट के बारे में जानकारी चाहिए।" : "Hello Pankaj ENT Hospital, I would like to enquire about an appointment.")}`} target="_blank" rel="noopener noreferrer" className={action} aria-label="WhatsApp"><WhatsAppIcon className="size-3.5 text-whatsapp" />WhatsApp</a>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-white p-3" aria-live="polite">
            {[{ from: "bot", text: greeting } as Msg, ...msgs].map((m, i) => (
              <div key={i} className={cn("animate-ai-msg max-w-[88%] rounded-[10px] px-3 py-2 text-[14.5px] leading-6", m.from === "me" ? "ml-auto bg-teal-deep text-white" : "bg-lavender text-ink")}>
                <p className="whitespace-pre-line">{m.text}</p>
                {m.links && m.links.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.links.map((l) => <a key={l.href + l.label} href={l.href} className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[12.5px] font-semibold text-teal-strong hover:bg-lavender-2" {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}<ArrowUpRight className="size-3" aria-hidden /></a>)}</div>}
              </div>
            ))}
            {busy && <Loader2 className="size-4 animate-spin text-teal-strong" aria-label={hi ? "लोड हो रहा है" : "Loading"} />}
            {!busy && chips.length > 0 && (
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
          <a href={`tel:${phone}`} className="flex items-center justify-center gap-2 bg-lavender py-2 text-[13px] font-semibold text-navy"><Phone className="size-3.5" aria-hidden />{hi ? "स्टाफ़ से बात करें" : "Talk to reception"}: {phoneDisplay}</a>
        </section>
      )}
    </>
  );
}
