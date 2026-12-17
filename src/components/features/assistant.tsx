"use client";

import { useEffect, useRef, useState } from "react";
import { Send, X, Phone, Loader2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/http";

interface Msg { from: "bot" | "me"; text: string; links?: { label: string; href: string }[] }

export function Assistant({ lang, phone, phoneDisplay, whatsapp }: { lang: Lang; phone: string; phoneDisplay: string; whatsapp: string }) {
  const hi = lang === "hi";
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const quick = hi
    ? ["अपॉइंटमेंट कैसे बुक करें", "कौन-से डिपार्टमेंट हैं", "डॉक्टर के बारे में बताइए", "ओपीडी समय", "अस्पताल का पता", "कैशलेस बीमा", "आयुष्मान भारत", "कान की सर्जरी", "साइनस का इलाज", "सुनने की जाँच (ऑडियोमेट्री)", "कॉक्लियर इम्प्लांट", "गले और आवाज़ की समस्या", "कौन-सी सुविधाएँ हैं", "चक्कर (वर्टिगो) क्लिनिक"]
    : ["How to book an appointment", "Which departments are available", "Tell me about the doctor", "OPD timings", "Hospital address", "Cashless insurance", "Ayushman Bharat", "Ear surgery", "Sinus treatment", "Hearing test (audiometry)", "Cochlear implant", "Throat and voice problems", "What facilities are available", "Vertigo clinic"];
  const asked = new Set(msgs.filter((m) => m.from === "me").map((m) => m.text));
  // Options are offered at the start and after every answer, skipping questions already asked.
  const options = quick.filter((q) => !asked.has(q)).slice(0, msgs.length === 0 ? 6 : 4);

  const greeting = hi ? "नमस्ते! मैं अस्पताल की जानकारी में मदद कर सकता हूँ — समय, पता, डिपार्टमेंट, अपॉइंटमेंट और बीमा।" : "Hello! I can help with hospital information — timings, location, departments, appointments and insurance.";
  // On phones the launcher steps aside while the page is scrolling. When scrolling stops it comes back where no text
  // sits under it: moved up into the nearest free space, or tucked into the screen edge if there is none nearby.
  const [scrolling, setScrolling] = useState(false);
  const [lift, setLift] = useState(0);
  const [tucked, setTucked] = useState(false);
  const launcherRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const textRects = (band: { top: number; bottom: number; left: number; right: number }) => {
      const rects: DOMRect[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !n.textContent?.trim() || el.closest("#assistant-panel,nav[class*='fixed'],[aria-hidden='true'],.sr-only") || launcherRef.current?.contains(el)) continue;
        const pr = el.getBoundingClientRect();
        if (pr.bottom < band.top || pr.top > band.bottom || pr.right < band.left || pr.left > band.right) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width && r.right > band.left && r.left < band.right && r.bottom > band.top && r.top < band.bottom) rects.push(r);
      }
      return rects;
    };
    const place = () => {
      const box = launcherRef.current;
      const apply = (up: number, tuck: boolean) => { liftRef.current = up; setLift(up); setTucked(tuck); };
      if (!box || window.innerWidth >= 768) { apply(0, false); return; }
      const r = box.getBoundingClientRect();
      const right = document.documentElement.clientWidth - 12; // right-3, measured before any tuck
      const base = { top: r.top + liftRef.current, bottom: r.bottom + liftRef.current, left: right - r.width, right };
      const MAX = 220, STEP = 8, GAP = 8;
      const rects = textRects({ top: base.top - MAX - GAP, bottom: base.bottom + GAP, left: base.left - GAP, right: base.right + GAP });
      for (let up = 0; up <= MAX; up += STEP) {
        const top = base.top - up - GAP, bottom = base.bottom - up + GAP;
        if (!rects.some((q) => q.bottom > top && q.top < bottom)) { apply(up, false); return; }
      }
      apply(0, true);
    };
    const onScroll = () => { if (window.innerWidth >= 768) return; setScrolling(true); clearTimeout(t); t = setTimeout(() => { place(); setScrolling(false); t = setTimeout(place, 800); }, 900); };
    const first = setTimeout(place, 1200);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", place);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", place); clearTimeout(t); clearTimeout(first); };
  }, []);
  useEffect(() => { if (open) { const t = setTimeout(() => inputRef.current?.focus(), 50); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [msgs]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, []);

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setBusy(true);
    const r = await apiFetch<{ answer: string; links: { label: string; href: string }[] }>("/api/assistant", { body: { message: text, lang } });
    setMsgs((m) => [...m, r.ok ? { from: "bot", text: r.data.answer, links: r.data.links } : { from: "bot", text: r.status === 0 ? (hi ? `कनेक्शन गड़बड़ी। कृपया ${phoneDisplay} पर कॉल करें।` : `Connection problem. Please call ${phoneDisplay}.`) : r.error.message }]);
    setBusy(false);
  }

  return (
    <>
      <div ref={launcherRef} style={!open && (lift || tucked) ? { transform: tucked ? "translateX(calc(100% - 4px))" : `translateY(-${lift}px)` } : undefined} className={cn("fixed bottom-[78px] right-3 z-40 flex flex-col items-end gap-3 transition-[opacity,transform,translate] duration-300 md:bottom-6 md:right-4 md:!transform-none", scrolling && !open && "pointer-events-none translate-y-3 opacity-0 md:translate-y-0 md:opacity-100")}>
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(hi ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट के बारे में जानकारी चाहिए।" : "Hello Pankaj ENT Hospital, I would like to enquire about an appointment.")}`} target="_blank" rel="noopener noreferrer"
          className="hidden size-[54px] place-items-center rounded-full bg-whatsapp text-white shadow-lg ring-4 ring-whatsapp/25 md:grid" aria-label="WhatsApp">
          <WhatsAppIcon className="size-7" />
        </a>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="assistant-panel"
          className={cn("group relative isolate flex h-10 items-center justify-center md:h-11 self-end rounded-[14px] bg-gradient-to-br from-teal via-teal-strong to-navy text-white shadow-[0_12px_28px_-10px_rgb(15_110_99/0.85)] ring-1 ring-white/40 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-10px_rgb(15_110_99/0.95)] md:h-[54px] md:rounded-[16px]",
            open ? "w-10 md:w-[54px]" : "animate-ai-float w-10 gap-1.5 md:w-auto md:gap-2 md:px-4")}
          aria-label={open ? (hi ? "सहायक बंद करें" : "Close ENT AI Assistant") : (hi ? "ENT AI सहायक खोलें" : "ENT AI Assistant (open)")}>
          {open ? <X className="size-6" /> : (
            <>
              {/* soft pulse ring and a light sweep, so the launcher reads as "live" without being distracting */}
              <span className="absolute inset-0 -z-10 rounded-[inherit] bg-teal/60 animate-ai-ping" aria-hidden />
              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden><span className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-ai-shine" /></span>
              {/* Visible text "ENT AI" (with a real space) starts the accessible name, as WCAG 2.5.3 asks. */}
              <span className="hidden text-[15px] font-extrabold leading-none tracking-[0.06em] md:inline md:text-[17px]" aria-hidden>ENT</span>{" "}
              <span className="rounded-[6px] bg-white px-1.5 py-[3px] text-[11px] font-extrabold leading-none text-navy" aria-hidden>AI</span>
            </>
          )}
        </button>
      </div>
      {open && (
        <section id="assistant-panel" aria-label={hi ? "सूचना सहायक" : "Information assistant"} className="animate-ai-pop fixed bottom-[130px] left-3 right-3 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_30px_80px_-20px_rgb(25_34_115/0.5)] md:bottom-24 md:left-auto md:right-4 md:w-[380px]">
          <header className="flex items-center gap-3 bg-navy px-4 py-3 text-white">
            <span className="relative grid size-11 shrink-0 place-items-center rounded-[12px] bg-gradient-to-br from-teal to-teal-strong text-[12.5px] font-extrabold tracking-[0.06em] ring-1 ring-white/40" aria-hidden>
              ENT
              <span className="absolute -bottom-1 -right-1 rounded-[5px] bg-white px-1 text-[9px] font-extrabold leading-[14px] text-navy">AI</span>
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2 font-semibold">{hi ? "ईएनटी एआई सहायक" : "ENT AI Assistant"}<span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10.5px] font-medium"><span className="size-1.5 rounded-full bg-[#4ade80] animate-pulse" />{hi ? "ऑनलाइन" : "Online"}</span></span>
              <span className="block text-[12.5px] text-white/80">{hi ? "सेवाएँ, समय और अपॉइंटमेंट के बारे में पूछें" : "Ask about services, timings and appointments"}</span>
            </span>
          </header>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-page/50 p-3" aria-live="polite">
            {[{ from: "bot", text: greeting } as Msg, ...msgs].map((m, i) => (
              <div key={i} className={cn("animate-ai-msg max-w-[88%] rounded-[12px] px-3 py-2 text-[14.5px] leading-6", m.from === "me" ? "ml-auto bg-navy text-white" : "bg-white text-ink shadow-sm")}>
                <p className="whitespace-pre-line">{m.text}</p>
                {m.links && m.links.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.links.map((l) => <a key={l.href + l.label} href={l.href} className="rounded-full bg-lavender px-2.5 py-1 text-[12.5px] font-medium text-navy hover:bg-lavender-2" {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}</a>)}</div>}
              </div>
            ))}
            {busy && <Loader2 className="size-4 animate-spin text-navy" aria-label={hi ? "लोड हो रहा है" : "Loading"} />}
            {!busy && options.length > 0 && (msgs.length === 0 || msgs[msgs.length - 1]!.from === "bot") && (
              <div className="pt-1"><p className="mb-1.5 text-[12px] font-medium text-body">{msgs.length === 0 ? (hi ? "आप पूछ सकते हैं:" : "You can ask:") : (hi ? "और जानें:" : "Ask something else:")}</p><div className="flex flex-wrap gap-1.5">{options.map((q) => <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-lavender-2 bg-white px-3 py-1.5 text-[13px] text-navy hover:border-navy">{q}</button>)}</div></div>
            )}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex items-center gap-2 border-t border-lavender p-2">
            <label htmlFor="assistant-input" className="sr-only">{hi ? "अपना सवाल लिखें" : "Type your question"}</label>
            <input id="assistant-input" ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder={hi ? "सवाल लिखें… (निजी जानकारी न लिखें)" : "Ask a question… (no personal details)"} className="field !h-11 flex-1" autoComplete="off" />
            <button type="submit" disabled={busy || !input.trim()} className="grid size-11 place-items-center rounded-full bg-navy text-white disabled:opacity-50" aria-label={hi ? "भेजें" : "Send"}><Send className="size-4" /></button>
          </form>
          <a href={`tel:${phone}`} className="flex items-center justify-center gap-2 bg-page py-2 text-[13px] font-medium text-navy"><Phone className="size-3.5" aria-hidden />{hi ? "स्टाफ़ से बात करें" : "Talk to reception"}: {phoneDisplay}</a>
        </section>
      )}
    </>
  );
}
