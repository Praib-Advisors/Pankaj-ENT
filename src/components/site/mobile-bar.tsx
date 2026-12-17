"use client";

import Link from "next/link";
import { useBookHref } from "./book-link";
import { House, Phone, CalendarCheck, MapPin } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";

/** Sticky mobile quick actions (IMCH-style bottom bar with a raised centre action). */
export function MobileBar({ ariaLabel, labels, homeHref, bookHref, phone, whatsapp, mapUrl }: { ariaLabel: string; labels: { home: string; call: string; whatsapp: string; book: string; directions: string }; homeHref: string; bookHref: string; phone: string; whatsapp: string; mapUrl: string }) {
  const href = useBookHref(bookHref, "mobile-bar");
  const item = "flex flex-1 flex-col items-center justify-end gap-1 pb-2 pt-2 text-[11px] font-medium text-navy";
  return (
    <nav aria-label={ariaLabel} className="fixed inset-x-0 bottom-0 z-40 border-t border-lavender bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(25_34_115/0.4)] backdrop-blur md:hidden">
      <ul className="flex h-[62px] items-stretch">
        <li className="flex flex-1"><Link href={homeHref} className={item}><House className="size-5 text-teal-strong" aria-hidden />{labels.home}</Link></li>
        <li className="flex flex-1"><a href={`tel:${phone}`} className={item}><Phone className="size-5 text-teal-strong" aria-hidden />{labels.call}</a></li>
        <li className="relative flex flex-1">
          <Link href={href} className={`${item} relative`}>
            <span className="absolute -top-4 grid size-[52px] place-items-center rounded-full bg-gradient-to-br from-blue-1 to-blue-2 text-white shadow-lg ring-4 ring-white"><CalendarCheck className="size-6" aria-hidden /></span>
            <span className="mt-auto">{labels.book}</span>
          </Link>
        </li>
        <li className="flex flex-1"><a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello Pankaj ENT Hospital, I would like to enquire about an appointment.")}`} target="_blank" rel="noopener noreferrer" className={item}><WhatsAppIcon className="size-5 text-[#1da851]" />{labels.whatsapp}</a></li>
        <li className="flex flex-1"><a href={mapUrl} target="_blank" rel="noopener noreferrer" className={item}><MapPin className="size-5 text-teal-strong" aria-hidden />{labels.directions}</a></li>
      </ul>
    </nav>
  );
}
