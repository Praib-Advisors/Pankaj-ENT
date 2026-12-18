"use client";

import Link from "next/link";
import Image from "@/components/ui/photo";
import { useRef, useState } from "react";
import { ArrowRight, CalendarCheck, Check, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CentreView {
  id: string; label: string; intro: string;
  image: string; imageAlt: string;
  conditions: string[];
  services: { label: string; href: string }[];
  specialist: { name: string; role: string; href: string } | null;
  exploreHref: string; bookHref: string;
}

/** Tabbed explorer for the centres of ENT expertise. Tabs follow the WAI-ARIA tabs pattern (arrow keys, Home/End). */
export function CentresExplorer({ centres, labels }: { centres: CentreView[]; labels: { conditions: string; services: string; specialist: string; explore: string; book: string; tabs: string } }) {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const c = centres[i]!;
  const move = (n: number) => { const k = (n + centres.length) % centres.length; setI(k); refs.current[k]?.focus(); };
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-8">
      <div role="tablist" aria-label={labels.tabs} aria-orientation="vertical" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0"
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); move(i + 1); }
          else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); move(i - 1); }
          else if (e.key === "Home") { e.preventDefault(); move(0); }
          else if (e.key === "End") { e.preventDefault(); move(centres.length - 1); }
        }}>
        {centres.map((x, k) => (
          <button key={x.id} ref={(el) => { refs.current[k] = el; }} role="tab" id={`centre-tab-${x.id}`} aria-selected={k === i} aria-controls="centre-panel" tabIndex={k === i ? 0 : -1} onClick={() => setI(k)}
            className={cn("shrink-0 whitespace-nowrap rounded-md border px-4 py-3 text-left text-[15px] font-semibold transition-colors lg:whitespace-normal", k === i ? "border-teal-deep bg-teal-deep text-white" : "border-lavender-2 bg-white text-navy hover:bg-lavender")}>
            {x.label}
          </button>
        ))}
      </div>
      <div id="centre-panel" role="tabpanel" aria-labelledby={`centre-tab-${c.id}`} tabIndex={0} className="overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="relative aspect-[16/10] bg-lavender lg:aspect-auto lg:min-h-[420px]">
          <Image key={c.id} src={c.image} alt={c.imageAlt} fill sizes="(min-width:1024px) 420px, 100vw" className="object-cover" />
        </div>
        <div className="p-5 md:p-7">
          <h3 className="text-[1.5rem] font-bold leading-tight text-navy">{c.label}</h3>
          <p className="mt-3 text-[15.5px] leading-7">{c.intro}</p>
          {c.conditions.length > 0 && (
            <>
              <p className="mt-5 text-[13px] font-bold uppercase tracking-wide text-teal-strong">{labels.conditions}</p>
              <ul className="mt-2 grid gap-x-4 gap-y-1.5 text-[15px] sm:grid-cols-2">{c.conditions.map((x) => <li key={x} className="flex items-start gap-2"><Check className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{x}</li>)}</ul>
            </>
          )}
          {c.services.length > 0 && (
            <>
              <p className="mt-5 text-[13px] font-bold uppercase tracking-wide text-teal-strong">{labels.services}</p>
              <ul className="mt-2 flex flex-wrap gap-2">{c.services.map((s) => <li key={s.href + s.label}><Link href={s.href} className="inline-flex items-center gap-1.5 rounded-md bg-lavender px-3 py-1.5 text-[14px] font-semibold text-navy hover:bg-lavender-2">{s.label}<ArrowRight className="size-3.5 text-teal-strong" aria-hidden /></Link></li>)}</ul>
            </>
          )}
          {c.specialist && (
            <Link href={c.specialist.href} className="mt-5 flex items-center gap-3 rounded-md border border-lavender-2 p-3 hover:bg-lavender/60">
              <span className="grid size-10 place-items-center rounded-md bg-lavender text-teal-strong"><UserRound className="size-5" aria-hidden /></span>
              <span className="text-[14px] leading-5"><span className="block text-[12px] font-semibold uppercase tracking-wide text-muted">{labels.specialist}</span><span className="font-semibold text-navy">{c.specialist.name}</span> · {c.specialist.role}</span>
            </Link>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={c.exploreHref} className="btn-pill outline">{labels.explore}<ArrowRight className="size-4" aria-hidden /></Link>
            <Link href={c.bookHref} className="btn-pill amber"><CalendarCheck className="size-4" aria-hidden />{labels.book}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
