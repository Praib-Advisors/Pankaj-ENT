"use client";

import Link from "next/link";
import Image from "@/components/ui/photo";
import { useRef, useState } from "react";
import { ArrowRight, AudioLines, Baby, CalendarCheck, Ear, MicVocal, Orbit, ShieldPlus, Stethoscope, UserRound, Wind, ClipboardList, ScanSearch, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { ear: Ear, nose: Wind, throat: MicVocal, paediatric: Baby, "head-neck": ShieldPlus, rehab: AudioLines, vertigo: Orbit } as const;

export interface SpecialtyLink { label: string; href: string }
export interface SpecialtyView {
  id: string; label: string; intro: string;
  image: string; imageAlt: string;
  /** Procedures & treatments, clinics, and diagnostic services: each list holds only existing pages or facility anchors. */
  procedures: SpecialtyLink[]; clinics: SpecialtyLink[]; diagnostics: SpecialtyLink[];
  conditions: (SpecialtyLink | { label: string; href?: undefined })[];
  specialists: { name: string; role: string; href: string; photo: string | null; photoAlt: string }[];
  exploreHref: string; bookHref: string;
}
export interface SpecialtyLabels { tabs: string; procedures: string; clinics: string; diagnostics: string; conditions: string; specialists: string; explore: string; book: string; profile: string; count: string }

/**
 * Interactive ENT specialties: choosing a specialty shows its photograph, introduction, procedures, clinics, diagnostic
 * services, the conditions it evaluates and who to consult. Every panel is in the HTML (inactive ones `hidden`), so links stay
 * crawlable and work without JavaScript for the first specialty. Tabs follow the WAI-ARIA pattern (arrow keys, Home/End).
 */
export function SpecialtyExplorer({ items, labels }: { items: SpecialtyView[]; labels: SpecialtyLabels }) {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (n: number) => { const k = (n + items.length) % items.length; setI(k); refs.current[k]?.focus(); };
  return (
    <div>
      <div role="tablist" aria-label={labels.tabs} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 scrollbar-none md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(i + 1); }
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(i - 1); }
          else if (e.key === "Home") { e.preventDefault(); move(0); }
          else if (e.key === "End") { e.preventDefault(); move(items.length - 1); }
        }}>
        {items.map((x, k) => {
          const Icon = ICONS[x.id as keyof typeof ICONS] ?? Stethoscope;
          const on = k === i;
          return (
            <button key={x.id} ref={(el) => { refs.current[k] = el; }} type="button" role="tab" id={`sp-tab-${x.id}`} aria-selected={on} aria-controls={`sp-panel-${x.id}`} tabIndex={on ? 0 : -1} onClick={() => setI(k)}
              className={cn("group flex shrink-0 snap-start items-center gap-2.5 rounded-full border py-2 pl-2 pr-4 text-[14.5px] font-semibold transition-colors", on ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-navy hover:border-teal hover:bg-lavender")}>
              <span className={cn("grid size-8 place-items-center rounded-full", on ? "bg-amber text-navy" : "bg-lavender text-teal-strong")}><Icon className="size-4" aria-hidden /></span>
              {x.label}
            </button>
          );
        })}
      </div>

      {items.map((c, k) => {
        const groups = [
          { key: "procedures", title: labels.procedures, icon: Stethoscope, list: c.procedures },
          { key: "clinics", title: labels.clinics, icon: Building2, list: c.clinics },
          { key: "diagnostics", title: labels.diagnostics, icon: ScanSearch, list: c.diagnostics },
        ].filter((g) => g.list.length);
        // On phones the specialist follows the details; on wide screens it sits under the photograph.
        const consult = c.specialists.length > 0 ? (
                  <div className="mt-4">
                    <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-teal-strong">{labels.specialists}</p>
                    <ul className="mt-2 space-y-2">
                      {c.specialists.map((d) => (
                        <li key={d.href}>
                          <Link href={d.href} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-2.5 hover:border-teal">
                            <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-lavender">{d.photo ? <Image src={d.photo} alt={d.photoAlt} fill sizes="48px" className="object-cover object-top" /> : <UserRound className="m-3 size-6 text-teal-strong" aria-hidden />}</span>
                            <span className="min-w-0 text-[14px] leading-5"><span className="block font-bold text-navy">{d.name}</span><span className="line-clamp-2 text-[13px] text-muted">{d.role}</span></span>
                            <span className="ml-auto hidden shrink-0 text-[13px] font-semibold text-teal-strong sm:inline">{labels.profile}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
        ) : null;
        return (
          <div key={c.id} id={`sp-panel-${c.id}`} role="tabpanel" aria-labelledby={`sp-tab-${c.id}`} hidden={k !== i} tabIndex={0}
            className="mt-5 overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white shadow-[0_18px_40px_-30px_rgb(11_37_69/0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">
            <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              {/* Photo column: the photograph stays clean; the specialist sits below it. */}
              <div className="border-lavender-2 bg-lavender/60 p-4 md:p-5 lg:border-r">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-lavender lg:aspect-[4/3]">
                  <Image src={c.image} alt={c.imageAlt} fill sizes="(min-width:1024px) 480px, 100vw" className="object-cover" />
                </div>
                <div className="hidden lg:block">{consult}</div>
              </div>

              <div className="p-5 md:p-7">
                <h3 className="text-[1.45rem] font-bold leading-tight text-navy md:text-[1.65rem]">{c.label}</h3>
                <p className="mt-3 max-w-[62ch] text-[15.5px] leading-7">{c.intro}</p>

                {c.conditions.length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-teal-strong">{labels.conditions}</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {c.conditions.map((x) => <li key={x.label}>{x.href ? <Link href={x.href} className="inline-flex rounded-full border border-teal/40 bg-white px-3 py-1 text-[13.5px] font-medium text-navy hover:bg-lavender">{x.label}</Link> : <span className="inline-flex rounded-full bg-lavender px-3 py-1 text-[13.5px] font-medium text-navy">{x.label}</span>}</li>)}
                    </ul>
                  </div>
                )}

                {/* Care map: how the specialty connects to its procedures, clinics and tests. */}
                <div className={cn("mt-6 grid gap-4", groups.length >= 3 ? "md:grid-cols-3" : groups.length === 2 ? "md:grid-cols-2" : "")}>
                  {groups.map((g) => (
                    <div key={g.key} className="rounded-[var(--radius-card)] border border-lavender-2 p-4">
                      <p className="flex items-center gap-2 text-[13px] font-bold text-navy"><g.icon className="size-4 text-teal-strong" aria-hidden />{g.title}<span className="ml-auto rounded bg-lavender px-1.5 text-[12px] font-semibold text-muted" aria-label={labels.count.replace("{n}", String(g.list.length))}>{g.list.length}</span></p>
                      <ul className="mt-2.5 space-y-1">
                        {g.list.map((s) => <li key={s.href + s.label}><Link href={s.href} className="group/l flex items-start justify-between gap-2 rounded px-1 py-1 text-[14.5px] font-medium leading-snug text-navy hover:bg-lavender hover:text-teal-strong">{s.label}<ArrowRight className="mt-0.5 size-3.5 shrink-0 text-teal-strong opacity-60 transition-transform group-hover/l:translate-x-0.5 group-hover/l:opacity-100" aria-hidden /></Link></li>)}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="lg:hidden">{consult}</div>
                <div className="mt-6 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
                  <Link href={c.bookHref} className="btn-pill amber !h-11"><CalendarCheck className="size-4" aria-hidden />{labels.book}</Link>
                  <Link href={c.exploreHref} className="btn-pill outline !h-11"><ClipboardList className="size-4" aria-hidden />{labels.explore}</Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
