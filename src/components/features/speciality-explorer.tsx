"use client";

import Image from "@/components/ui/photo";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Icon, DISC_TONES } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export interface ExplorerSpeciality { id: string; name: string; summary: string; image: string | null; icon: string; href: string; services: { title: string; summary: string; href: string; icon: string; kind: string }[] }

/** Department explorer: tabbed categories (left, with photo) + service rows (right) — adapted from IMCH's department and "advanced care" layouts. */
export function SpecialityExplorer({ items, labels }: { items: ExplorerSpeciality[]; labels: { viewAll: string; kinds: Record<string, string>; services: string; departments: string } }) {
  const [active, setActive] = useState(0);
  const cur = items[active]!;
  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="scrollbar-none -mx-1 flex min-w-0 gap-3 overflow-x-auto px-1 py-2 max-lg:-my-2 max-lg:snap-x lg:sticky lg:top-[90px] lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0 lg:py-0" role="tablist" aria-label={labels.departments} aria-orientation="vertical"
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); setActive((active + 1) % items.length); }
          if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); setActive((active - 1 + items.length) % items.length); }
        }}>
        {items.map((s, i) => {
          const tone = DISC_TONES[i % DISC_TONES.length]!;
          return (
            <button key={s.id} id={`spec-tab-${s.id}`} type="button" role="tab" aria-selected={i === active} aria-controls={`spec-panel-${s.id}`} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
              className={cn("flex shrink-0 items-center gap-4 rounded-[12px] border p-3 text-left transition-all max-lg:snap-start max-lg:gap-3 max-lg:pr-5", i === active ? "border-transparent bg-navy text-white shadow-[var(--shadow-card)]" : "border-lavender bg-white text-ink hover:border-lavender-2")}>
              <span className="icon-disc !size-11 lg:!size-14" style={{ background: i === active ? "rgb(255 255 255 / 0.14)" : tone.bg, color: i === active ? "#fff" : tone.fg }}><Icon name={s.icon} className="size-6" /></span>
              <span className="min-w-0">
                <span className="block text-[16.5px] font-semibold">{s.name}</span>
                <span className={cn("block text-[13.5px]", i === active ? "text-white/75" : "text-body")}>{s.services.length} {labels.services}</span>
              </span>
            </button>
          );
        })}
        {cur.image && (
          <div className="relative mt-1 hidden aspect-[4/3] overflow-hidden rounded-[12px] lg:block">
            <Image key={cur.image} src={cur.image} alt="" fill sizes="380px" className="object-cover animate-fade-up" />
          </div>
        )}
      </div>

      <div id={`spec-panel-${cur.id}`} role="tabpanel" aria-labelledby={`spec-tab-${cur.id}`} className="panel lavender-lines min-w-0 bg-lavender p-5 md:p-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <h3 className="text-[26px] font-semibold text-ink">{cur.name}</h3>
            <p className="mt-2 max-w-xl text-[15.5px]">{cur.summary}</p>
          </div>
          <Link href={cur.href} className="inline-flex shrink-0 items-center gap-2 text-[15px] font-medium text-blue-1 hover:text-navy">{labels.viewAll}<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <ul className="m-slide mt-6 grid gap-3 md:grid-cols-2">
          {cur.services.map((sv) => (
            <li key={sv.href}>
              <Link href={sv.href} className="group flex h-full items-start gap-4 rounded-[10px] bg-white p-4 transition-shadow hover:shadow-[var(--shadow-card)]">
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-teal/15 text-teal-strong"><Icon name={sv.icon} className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold text-ink group-hover:text-navy">{sv.title}</span>
                    <ArrowRight className="size-4 shrink-0 text-body transition-transform group-hover:translate-x-1 group-hover:text-teal-strong" aria-hidden />
                  </span>
                  <span className="mt-0.5 block text-[12px] font-medium uppercase tracking-wide text-teal-strong">{labels.kinds[sv.kind] ?? sv.kind}</span>
                  <span className="mt-1 line-clamp-2 block text-[14px] leading-6 text-body">{sv.summary}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
