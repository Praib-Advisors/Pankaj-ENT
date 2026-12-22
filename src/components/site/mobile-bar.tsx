"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBookHref } from "./book-link";
import { House, Phone, CalendarCheck, Search } from "lucide-react";
import { BotAvatar } from "@/components/features/bot-avatar";

/** Phone bottom bar: home, call, a raised appointment action, search and the ENT Assistant. Hidden from 768px up. */
export function MobileBar({ ariaLabel, labels, homeHref, bookHref, searchHref, phone }: { ariaLabel: string; labels: { home: string; call: string; book: string; search: string; assistant: string; assistantLong: string }; homeHref: string; bookHref: string; searchHref: string; phone: string }) {
  const href = useBookHref(bookHref, "mobile-bar");
  const [open, setOpen] = useState(false);
  useEffect(() => { const s = (e: Event) => setOpen(Boolean((e as CustomEvent<boolean>).detail)); window.addEventListener("ent-ai:state", s); return () => window.removeEventListener("ent-ai:state", s); }, []);
  const item = "flex flex-1 flex-col items-center justify-end gap-1 pb-2 pt-2 text-[11px] font-semibold text-navy";
  return (
    <nav aria-label={ariaLabel} className="fixed inset-x-0 bottom-0 z-40 border-t border-lavender-2 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(11_37_69/0.45)] md:hidden">
      <ul className="flex h-[62px] items-stretch">
        <li className="flex flex-1"><Link href={homeHref} className={item}><House className="size-5 text-teal-strong" aria-hidden />{labels.home}</Link></li>
        <li className="flex flex-1"><a href={`tel:${phone}`} className={item}><Phone className="size-5 text-teal-strong" aria-hidden />{labels.call}</a></li>
        <li className="relative flex flex-1">
          <Link href={href} className={`${item} relative`}>
            <span className="absolute -top-4 grid size-12 place-items-center rounded-full bg-amber text-navy shadow-lg ring-4 ring-white"><CalendarCheck className="size-6" aria-hidden /></span>
            <span className="mt-auto">{labels.book}</span>
          </Link>
        </li>
        <li className="flex flex-1"><Link href={searchHref} className={item}><Search className="size-5 text-teal-strong" aria-hidden />{labels.search}</Link></li>
        <li className="flex flex-1">
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("ent-ai:toggle"))} aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? "assistant-panel" : undefined} aria-label={labels.assistantLong} className={item}>
            <BotAvatar size={26} />{labels.assistant}
          </button>
        </li>
      </ul>
    </nav>
  );
}
