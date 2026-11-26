"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Send, X, Phone, Loader2 } from "lucide-react";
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
    ? ["अपॉइंटमेंट कैसे बुक करें", "कौन-से विभाग हैं", "डॉक्टर के बारे में बताइए", "ओपीडी समय", "अस्पताल का पता", "कैशलेस बीमा", "आयुष्मान भारत", "कान की सर्जरी", "साइनस का इलाज", "सुनने की जाँच (ऑडियोमेट्री)", "कॉक्लियर इम्प्लांट", "गले और आवाज़ की समस्या", "कौन-सी सुविधाएँ हैं", "चक्कर (वर्टिगो) क्लिनिक"]
    : ["How to book an appointment", "Which departments are available", "Tell me about the doctor", "OPD timings", "Hospital address", "Cashless insurance", "Ayushman Bharat", "Ear surgery", "Sinus treatment", "Hearing test (audiometry)", "Cochlear implant", "Throat and voice problems", "What facilities are available", "Vertigo clinic"];
  const asked = new Set(msgs.filter((m) => m.from === "me").map((m) => m.text));
  // Options are offered at the start and after every answer, skipping questions already asked.
  const options = quick.filter((q) => !asked.has(q)).slice(0, msgs.length === 0 ? 6 : 4);

  const greeting = hi ? "नमस्ते! मैं अस्पताल की जानकारी में मदद कर सकता हूँ — समय, पता, विभाग, अपॉइंटमेंट और बीमा।" : "Hello! I can help with hospital information — timings, location, departments, appointments and insurance.";
  useEffect(() => { if (open) { const t = setTimeout(() => inputRef.current?.focus(), 50); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [msgs]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, []);

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setBusy(true);
    const r = await apiFetch<{ answer: string; links: { label: string; href: string }[] }>("/api/assistant", { body: { message: text, lang } });
    setMsgs((m) => [...m, r.ok ? { from: "bot", text: r.data.answer, links: r.data.links } : { from: "bot", text: r.status === 0 ? (hi ? `कनेक्शन त्रुटि। कृपया ${phoneDisplay} पर कॉल करें।` : `Connection problem. Please call ${phoneDisplay}.`) : r.error.message }]);
    setBusy(false);
  }

  return (
    <>
      <div className="fixed bottom-[76px] right-3 z-40 flex flex-col gap-3 md:bottom-6 md:left-4 md:right-auto">
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(hi ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट के बारे में जानकारी चाहिए।" : "Hello Pankaj ENT Hospital, I would like to enquire about an appointment.")}`} target="_blank" rel="noopener noreferrer"
          className="hidden size-[54px] place-items-center rounded-full bg-whatsapp text-white shadow-lg ring-4 ring-whatsapp/25 md:grid" aria-label="WhatsApp">
          <WhatsAppIcon className="size-7" />
        </a>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="assistant-panel"
          className="grid size-11 place-items-center rounded-full bg-teal-deep text-white shadow-lg ring-4 ring-teal/25 md:size-[54px]" aria-label={hi ? "सहायता" : "Need help? Open information assistant"}>
          {open ? <X className="size-6" /> : <Bot className="size-6" />}
        </button>
      </div>
      {open && (
        <section id="assistant-panel" aria-label={hi ? "सूचना सहायक" : "Information assistant"} className="fixed bottom-[130px] left-3 right-3 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_30px_80px_-20px_rgb(25_34_115/0.5)] md:bottom-24 md:left-4 md:right-auto md:w-[380px]">
          <header className="bg-navy px-4 py-3 text-white">
            <p className="font-semibold">{hi ? "सहायता चाहिए?" : "Need help?"}</p>
            <p className="text-[12.5px] text-white/80">{hi ? "स्वचालित सूचना सहायक — चिकित्सा सलाह नहीं" : "Automated information assistant — not medical advice"}</p>
          </header>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-page/50 p-3" aria-live="polite">
            {[{ from: "bot", text: greeting } as Msg, ...msgs].map((m, i) => (
              <div key={i} className={cn("max-w-[88%] rounded-[12px] px-3 py-2 text-[14.5px] leading-6", m.from === "me" ? "ml-auto bg-navy text-white" : "bg-white text-ink shadow-sm")}>
                <p className="whitespace-pre-line">{m.text}</p>
                {m.links && m.links.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.links.map((l) => <a key={l.href + l.label} href={l.href} className="rounded-full bg-lavender px-2.5 py-1 text-[12.5px] font-medium text-navy hover:bg-lavender-2" {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}</a>)}</div>}
              </div>
            ))}
            {busy && <Loader2 className="size-4 animate-spin text-navy" aria-label="Loading" />}
            {!busy && options.length > 0 && (msgs.length === 0 || msgs[msgs.length - 1]!.from === "bot") && (
              <div className="pt-1"><p className="mb-1.5 text-[12px] font-medium text-body">{msgs.length === 0 ? (hi ? "आप पूछ सकते हैं:" : "You can ask:") : (hi ? "और जानें:" : "Ask something else:")}</p><div className="flex flex-wrap gap-1.5">{options.map((q) => <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-lavender-2 bg-white px-3 py-1.5 text-[13px] text-navy hover:border-navy">{q}</button>)}</div></div>
            )}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex items-center gap-2 border-t border-lavender p-2">
            <label htmlFor="assistant-input" className="sr-only">{hi ? "अपना प्रश्न लिखें" : "Type your question"}</label>
            <input id="assistant-input" ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder={hi ? "प्रश्न लिखें… (निजी जानकारी न लिखें)" : "Ask a question… (no personal details)"} className="field !h-11 flex-1" autoComplete="off" />
            <button type="submit" disabled={busy || !input.trim()} className="grid size-11 place-items-center rounded-full bg-navy text-white disabled:opacity-50" aria-label={hi ? "भेजें" : "Send"}><Send className="size-4" /></button>
          </form>
          <a href={`tel:${phone}`} className="flex items-center justify-center gap-2 bg-page py-2 text-[13px] font-medium text-navy"><Phone className="size-3.5" aria-hidden />{hi ? "स्टाफ़ से बात करें" : "Talk to reception"}: {phoneDisplay}</a>
        </section>
      )}
    </>
  );
}
