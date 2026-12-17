"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBookHref } from "./book-link";
import { House, Phone, CalendarCheck, MapPin } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

/** Sticky mobile quick actions (IMCH-style bottom bar with a raised centre action). */
export function MobileBar({ ariaLabel, labels, homeHref, bookHref, phone, whatsapp, mapUrl }: { ariaLabel: string; labels: { home: string; call: string; whatsapp: string; book: string; directions: string; ai: string }; homeHref: string; bookHref: string; phone: string; whatsapp: string; mapUrl: string }) {
  const href = useBookHref(bookHref, "mobile-bar");
  const [aiOpen, setAiOpen] = useState(false);
  useEffect(() => { const s = (e: Event) => setAiOpen(Boolean((e as CustomEvent<boolean>).detail)); window.addEventListener("ent-ai:state", s); return () => window.removeEventListener("ent-ai:state", s); }, []);
  const item = "flex flex-1 flex-col items-center justify-end gap-1 pb-2 pt-2 text-[11px] font-medium text-navy";
  return (
    <nav aria-label={ariaLabel} className="fixed inset-x-0 bottom-0 z-40 border-t border-lavender bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(25_34_115/0.4)] backdrop-blur md:hidden">
      <ul className="flex h-[62px] items-stretch">
        <li className="flex flex-1"><Link href={homeHref} className={item}><House className="size-5 text-teal-strong" aria-hidden />{labels.home}</Link></li>
        <li className="flex flex-1"><a href={`tel:${phone}`} className={item}><Phone className="size-5 text-teal-strong" aria-hidden />{labels.call}</a></li>
        <li className="relative flex flex-1">
          <Link href={href} className={`${item} relative`}>
            <span className="absolute -top-1 grid size-11 place-items-center rounded-full bg-gradient-to-br from-blue-1 to-blue-2 text-white shadow-lg ring-2 ring-white"><CalendarCheck className="size-6" aria-hidden /></span>
            <span className="mt-auto">{labels.book}</span>
          </Link>
        </li>
        <li className="flex flex-1"><a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello Pankaj ENT Hospital, I would like to enquire about an appointment.")}`} target="_blank" rel="noopener noreferrer" className={item}><WhatsAppIcon className="size-5 text-[#1da851]" />{labels.whatsapp}</a></li>
        <li className="flex flex-1"><a href={mapUrl} target="_blank" rel="noopener noreferrer" className={item}><MapPin className="size-5 text-teal-strong" aria-hidden />{labels.directions}</a></li>
        {/* ENT AI assistant: part of the bar on phones, so it never covers page text or cards. */}
        <li className="flex flex-1">
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("ent-ai:toggle"))} aria-expanded={aiOpen} aria-controls="assistant-panel" aria-label={labels.ai} className={item}>
            <span className="relative isolate grid h-6 place-items-center rounded-[7px] bg-gradient-to-br from-teal via-teal-strong to-navy px-1.5 text-[10px] font-extrabold leading-none tracking-[0.04em] text-white shadow-[0_6px_14px_-6px_rgb(15_110_99/0.9)]" aria-hidden>
              <span className="absolute inset-0 -z-10 rounded-[inherit] bg-teal/60 animate-ai-ping" />
              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"><span className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-ai-shine" /></span>
              AI
            </span>
            ENT AI
          </button>
        </li>
      </ul>
    </nav>
  );
}
