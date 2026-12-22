"use client";

import Link from "next/link";
import Image from "@/components/ui/photo";
import { useRef } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Phone, UserRound } from "lucide-react";

export interface DoctorCard {
  slug: string; name: string; role: string; meta: string | null;
  photo: string | null; photoAlt: string; profileHref: string;
  /** Primary action: online booking where the doctor takes it, otherwise the department or callback page. */
  action: { label: string; href: string };
}

/** Doctor cards in a row that scrolls sideways (arrows on wide screens, swipe on phones), each with a booking and call action. */
export function DoctorRail({ doctors, phone, labels }: { doctors: DoctorCard[]; phone: string; labels: { call: string; location: string; prev: string; next: string; profile: string } }) {
  const rail = useRef<HTMLUListElement>(null);
  const scroll = (dir: number) => { const el = rail.current; if (el) el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" }); };
  return (
    <div>
      <div className="mb-4 hidden justify-end gap-2 md:flex">
        <button type="button" onClick={() => scroll(-1)} aria-label={labels.prev} className="grid size-10 place-items-center rounded-full border border-lavender-2 bg-white text-navy hover:border-teal hover:bg-lavender"><ArrowLeft className="size-4" aria-hidden /></button>
        <button type="button" onClick={() => scroll(1)} aria-label={labels.next} className="grid size-10 place-items-center rounded-full border border-lavender-2 bg-white text-navy hover:border-teal hover:bg-lavender"><ArrowRight className="size-4" aria-hidden /></button>
      </div>
      <ul ref={rail} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 scrollbar-none md:mx-0 md:px-0">
        {doctors.map((d) => (
          <li key={d.slug} className="flex w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white shadow-[0_14px_30px_-24px_rgb(11_37_69/0.5)] sm:w-[340px]">
            <Link href={d.profileHref} className="group flex flex-1 items-start gap-3.5 p-4">
              <span className="relative h-[128px] w-[100px] shrink-0 overflow-hidden rounded-[10px] bg-lavender sm:h-[150px] sm:w-[118px]">
                {d.photo ? <Image src={d.photo} alt={d.photoAlt} fill sizes="(min-width:640px) 118px, 100px" className="object-cover object-top" /> : <UserRound className="absolute inset-0 m-auto size-12 text-teal-strong" aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[17px] font-bold leading-snug text-navy group-hover:text-teal-strong">{d.name}</span>
                <span className="mt-1 text-[14px] font-medium leading-snug text-teal-strong">{d.role}</span>
                {d.meta && <span className="mt-1 text-[13px] leading-snug text-muted">{d.meta}</span>}
                <span className="mt-2 flex items-start gap-1.5 text-[13px] leading-snug text-body"><MapPin className="mt-0.5 size-3.5 shrink-0 text-teal-strong" aria-hidden />{labels.location}</span>
              </span>
            </Link>
            <div className="grid grid-cols-2 border-t border-lavender-2">
              <Link href={d.action.href} className="flex h-11 items-center justify-center gap-1.5 bg-amber text-[14px] font-bold text-navy hover:bg-amber-light">{d.action.label}<ArrowUpRight className="size-4" aria-hidden /></Link>
              <a href={`tel:${phone}`} className="flex h-11 items-center justify-center gap-1.5 text-[14px] font-bold text-teal-strong hover:bg-lavender"><Phone className="size-4" aria-hidden />{labels.call}</a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
