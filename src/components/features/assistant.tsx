"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssistantProps } from "./assistant-panel";

export type { AssistantCatalog, Suggestion } from "./assistant-panel";

// The panel (chat, page-aware suggestions, history) downloads only when the visitor first opens the assistant.
const AssistantPanel = dynamic(() => import("./assistant-panel"), { ssr: false });

/**
 * ENT Assistant shell: the desktop launcher and the open/close wiring. Phones open it from the bottom bar, and the
 * "Ask ENT Assistant" buttons on pages send an "ent-ai:open" event.
 */
export function Assistant(props: AssistantProps) {
  const hi = props.lang === "hi";
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const toggle = () => { setLoaded(true); setOpen((o) => !o); };
    const openIt = () => { setLoaded(true); setOpen(true); };
    window.addEventListener("ent-ai:toggle", toggle);
    window.addEventListener("ent-ai:open", openIt);
    return () => { window.removeEventListener("ent-ai:toggle", toggle); window.removeEventListener("ent-ai:open", openIt); };
  }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("ent-ai:state", { detail: open })); }, [open]);

  const minimize = useCallback(() => { setOpen(false); launcherRef.current?.focus(); }, []);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button ref={launcherRef} type="button" onClick={() => { setLoaded(true); setOpen((o) => !o); }}
        // Warm the panel code when the pointer approaches, so opening feels instant.
        onPointerEnter={() => { void import("./assistant-panel"); }}
        aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? "assistant-panel" : undefined} aria-label={hi ? "ENT असिस्टेंट खोलें" : "Open ENT Assistant"}
        className={cn("fixed bottom-6 right-5 z-40 hidden h-[52px] items-center gap-2.5 rounded-full bg-teal-deep pl-4 pr-5 text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(11_37_69/0.7)] ring-2 ring-white transition-transform hover:-translate-y-0.5 hover:bg-navy md:flex", open && "md:hidden")}>
        <span className="relative grid size-7 place-items-center rounded-full bg-amber text-navy"><MessageCircle className="size-4" aria-hidden /><span className="absolute inset-0 rounded-full bg-amber/60 animate-ai-ping" aria-hidden /></span>
        {hi ? "ENT असिस्टेंट" : "ENT Assistant"}
      </button>
      {loaded && open && <AssistantPanel {...props} onMinimize={minimize} onClose={close} />}
    </>
  );
}
