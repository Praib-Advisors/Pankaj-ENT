"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssistantProps } from "./assistant-panel";

export type { AssistantCatalog, Suggestion } from "./assistant-panel";

// The panel (chat, page-aware suggestions, history) downloads only when the visitor first opens the assistant.
const AssistantPanel = dynamic(() => import("./assistant-panel"), { ssr: false });

/** Round launcher icon: a white disc with a teal ring and a chat bubble mark. */
function LauncherIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-full" aria-hidden>
      <defs>
        <linearGradient id="ai-ring" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse"><stop stopColor="#19a7a8" /><stop offset="1" stopColor="#0b2545" /></linearGradient>
        <linearGradient id="ai-mark" x1="14" y1="12" x2="34" y2="36" gradientUnits="userSpaceOnUse"><stop stopColor="#19a7a8" /><stop offset="1" stopColor="#0a5c66" /></linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="#fff" stroke="url(#ai-ring)" strokeWidth="2.5" />
      <path d="M13 22c0-5.5 4.9-10 11-10s11 4.5 11 10-4.9 10-11 10c-1.3 0-2.6-.2-3.7-.6L14.5 35l1.6-5.2C14.2 28.2 13 25.3 13 22Z" fill="url(#ai-mark)" />
      <circle cx="19.5" cy="22" r="1.7" fill="#fff" /><circle cx="24" cy="22" r="1.7" fill="#fff" /><circle cx="28.5" cy="22" r="1.7" fill="#f2b01e" />
    </svg>
  );
}

/** The nudge shown beside the launcher: one short, page-specific offer of help. */
function nudgeFor(pathname: string, hi: boolean, cat: AssistantProps["catalog"]): { line1: string; line2: string } {
  const L = (en: string, h: string) => (hi ? h : en);
  const seg = pathname.replace(/^\/hi(?=\/|$)/, "").split("/").filter(Boolean);
  const first = seg[0] ?? "";
  const slug = seg[1] ?? seg[0] ?? "";
  const help = L("We'll help you plan.", "हम योजना बनाने में मदद करेंगे।");
  if (!first) return { line1: L("Coming to Lucknow for ENT care?", "लखनऊ में ईएनटी इलाज के लिए आ रहे हैं?"), line2: help };
  if (first === "doctors" && seg[1]) { const d = cat.doctors.find((x) => x.slug === seg[1]); return { line1: d ? L(`Want to meet ${d.name}?`, `${d.name} से मिलना है?`) : L("Want to meet this doctor?", "इस डॉक्टर से मिलना है?"), line2: L("We'll help you book.", "हम बुकिंग में मदद करेंगे।") }; }
  if (first === "doctors") return { line1: L("Not sure which doctor to see?", "पक्का नहीं किस डॉक्टर को दिखाएँ?"), line2: L("We'll help you choose.", "हम चुनने में मदद करेंगे।") };
  if (first === "book-appointment" || first === "appointment-status") return { line1: L("Need help with your appointment?", "अपॉइंटमेंट में मदद चाहिए?"), line2: L("Ask us anything.", "कुछ भी पूछें।") };
  if (first === "contact-us") return { line1: L("Looking for directions or OPD timings?", "रास्ता या ओपीडी समय चाहिए?"), line2: L("Ask us.", "हमसे पूछें।") };
  if (first === "insurance-tpa" || first === "ayushman-bharat") return { line1: L("Questions about insurance or Ayushman?", "बीमा या आयुष्मान पर सवाल?"), line2: L("We'll guide you.", "हम बताएँगे।") };
  if (first === "dental-care") return { line1: L("Planning a dental visit?", "दाँत दिखाने की योजना है?"), line2: help };
  if (first === "conditions") { const c = cat.conditions.find((x) => x.slug === seg[1]); return { line1: c ? L(`Questions about ${c.name}?`, `${c.name} पर सवाल?`) : L("Not sure what you have?", "पक्का नहीं समस्या क्या है?"), line2: L("We'll point you to the right department.", "हम सही विभाग बताएँगे।") }; }
  if (first === "specialities" && seg[1]) { const sp = cat.specialities.find((x) => x.slug === seg[1]); return { line1: sp ? L(`Need ${sp.name} care?`, `${sp.name} की देखभाल चाहिए?`) : L("Need this care?", "यह देखभाल चाहिए?"), line2: help }; }
  const tr = cat.treatments.find((t) => t.slug === slug);
  if (tr) return { line1: L(`Want to know about ${tr.title}?`, `${tr.title} के बारे में जानना है?`), line2: help };
  if (first === "symptom-guide" || first === "health-education" || first === "ent-anatomy" || first === "hearing-check") return { line1: L("Wondering which department to visit?", "सोच रहे हैं किस विभाग में जाएँ?"), line2: L("We'll help you find out.", "हम पता करने में मदद करेंगे।") };
  return { line1: L("Need help finding something?", "कुछ ढूँढने में मदद चाहिए?"), line2: help };
}

/**
 * ENT Assistant shell: the desktop launcher (round icon with a nudge bubble that changes with the page) and the open/close
 * wiring. Phones open it from the bottom bar, and the "Ask ENT Assistant" buttons on pages send an "ent-ai:open" event.
 */
export function Assistant(props: AssistantProps) {
  const hi = props.lang === "hi";
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [nudge, setNudge] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const toggle = () => { setLoaded(true); setOpen((o) => !o); };
    const openIt = () => { setLoaded(true); setOpen(true); };
    window.addEventListener("ent-ai:toggle", toggle);
    window.addEventListener("ent-ai:open", openIt);
    return () => { window.removeEventListener("ent-ai:toggle", toggle); window.removeEventListener("ent-ai:open", openIt); };
  }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("ent-ai:state", { detail: open })); }, [open]);

  // The nudge appears a few seconds after each page loads, and stays closed for the rest of the tab once dismissed.
  useEffect(() => {
    const t = setTimeout(() => {
      let gone = false;
      try { gone = sessionStorage.getItem("ent-assistant-nudge") === "off"; } catch { /* ignore */ }
      setNudge(!gone);
    }, 2500);
    return () => { clearTimeout(t); setNudge(false); };
  }, [pathname]);

  const minimize = useCallback(() => { setOpen(false); launcherRef.current?.focus(); }, []);
  const close = useCallback(() => setOpen(false), []);
  const openPanel = () => { setLoaded(true); setOpen(true); setNudge(false); };
  const dismiss = () => { setNudge(false); try { sessionStorage.setItem("ent-assistant-nudge", "off"); } catch { /* ignore */ } };
  const msg = nudgeFor(pathname, hi, props.catalog);

  return (
    <>
      <div className={cn("fixed bottom-6 right-5 z-40 hidden items-end gap-3 md:flex", open && "md:hidden")}>
        {nudge && (
          <div role="status" className="animate-ai-pop relative mb-1 w-[250px] rounded-[14px] bg-amber px-4 py-3 pr-9 text-[14px] font-semibold leading-snug text-navy shadow-[0_14px_30px_-12px_rgb(11_37_69/0.55)]">
            <button type="button" onClick={openPanel} className="block text-left">{msg.line1}<br />{msg.line2}</button>
            <button type="button" onClick={dismiss} aria-label={hi ? "सुझाव बंद करें" : "Dismiss suggestion"} className="absolute right-2 top-2 grid size-6 place-items-center rounded-full border border-navy/50 hover:bg-white/50"><X className="size-3.5" aria-hidden /></button>
            <span className="absolute -right-1.5 bottom-5 size-3.5 rotate-45 rounded-[2px] bg-amber" aria-hidden />
          </div>
        )}
        <button ref={launcherRef} type="button" onClick={() => { setLoaded(true); setOpen((o) => !o); setNudge(false); }}
          // Warm the panel code when the pointer approaches, so opening feels instant.
          onPointerEnter={() => { void import("./assistant-panel"); }}
          aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? "assistant-panel" : undefined} aria-label={hi ? "ENT असिस्टेंट खोलें" : "Open ENT Assistant"}
          className="relative size-[64px] shrink-0 rounded-full bg-white shadow-[0_14px_30px_-10px_rgb(11_37_69/0.6)] transition-transform hover:scale-105">
          <LauncherIcon />
          <span className="absolute right-0.5 top-0.5 size-3.5 rounded-full bg-amber ring-2 ring-white" aria-hidden />
        </button>
      </div>
      {loaded && open && <AssistantPanel {...props} onMinimize={minimize} onClose={close} />}
    </>
  );
}
