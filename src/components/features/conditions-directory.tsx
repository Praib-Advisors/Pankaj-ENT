"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ConditionItem {
  id: string; label: string; guidance: string;
  /** Full condition page, when one exists. */
  page?: { href: string; label: string };
  speciality: { label: string; href: string };
  services: { label: string; href: string }[];
}

/** Searchable, letter-filterable directory of the conditions the hospital evaluates. Each entry links to its department and services. */
export function ConditionsDirectory({ items, lang, labels }: { items: ConditionItem[]; lang: "en" | "hi"; labels: { search: string; all: string; empty: string; department: string; services: string; count: string; showAll: string } }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [letter, setLetter] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => [...items].sort((a, b) => a.label.localeCompare(b.label, lang === "hi" ? "hi" : "en")), [items, lang]);
  const letters = useMemo(() => (lang === "en" ? [...new Set(sorted.map((x) => x.label[0]!.toUpperCase()))] : []), [sorted, lang]);
  const term = q.trim().toLowerCase();
  const shown = sorted.filter((x) => (!letter || x.label[0]!.toUpperCase() === letter) && (!term || `${x.label} ${x.guidance} ${x.services.map((s) => s.label).join(" ")}`.toLowerCase().includes(term)));
  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative md:w-[360px]">
          <label htmlFor={`${id}-q`} className="sr-only">{labels.search}</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-teal-strong" aria-hidden />
          <input id={`${id}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="field !pl-9" autoComplete="off" />
        </div>
        {letters.length > 0 && (
          <div role="group" aria-label="A–Z" className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={letter === null} onClick={() => setLetter(null)} className={cn("h-9 rounded-md border px-3 text-[13.5px] font-bold", letter === null ? "border-teal-deep bg-teal-deep text-white" : "border-lavender-2 bg-white text-navy hover:bg-lavender")}>{labels.all}</button>
            {letters.map((l) => <button key={l} type="button" aria-pressed={letter === l} onClick={() => setLetter(letter === l ? null : l)} className={cn("size-9 rounded-md border text-[13.5px] font-bold", letter === l ? "border-teal-deep bg-teal-deep text-white" : "border-lavender-2 bg-white text-navy hover:bg-lavender")}>{l}</button>)}
          </div>
        )}
      </div>
      <p className="mt-4 text-[13.5px] text-muted" aria-live="polite">{labels.count.replace("{n}", String(shown.length))}</p>
      {shown.length === 0 ? (
        <p className="mt-4 rounded-[var(--radius-card)] bg-lavender p-5 text-[15px]">{labels.empty}</p>
      ) : (
        <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(all || term || letter ? shown : shown.slice(0, 9)).map((x) => (
            <li key={x.id} className="flex flex-col rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5">
              <h3 className="text-[17px] font-bold text-navy">{x.page ? <Link href={x.page.href} className="hover:text-teal-strong hover:underline">{x.label}</Link> : x.label}</h3>
              <p className="mt-2 flex-1 text-[14.5px] leading-6">{x.guidance}</p>
              <p className="mt-3 text-[12px] font-bold uppercase tracking-wide text-teal-strong">{labels.department}</p>
              <Link href={x.speciality.href} className="mt-1 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-navy hover:text-teal-strong">{x.speciality.label}<ArrowRight className="size-3.5" aria-hidden /></Link>
              {x.page && <Link href={x.page.href} className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong hover:underline">{x.page.label}<ArrowRight className="size-3.5" aria-hidden /></Link>}
              {x.services.length > 0 && (
                <>
                  <p className="mt-3 text-[12px] font-bold uppercase tracking-wide text-teal-strong">{labels.services}</p>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">{x.services.map((s) => <li key={s.href}><Link href={s.href} className="rounded bg-lavender px-2 py-1 text-[13px] font-medium text-navy hover:bg-lavender-2">{s.label}</Link></li>)}</ul>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {!all && !term && !letter && shown.length > 9 && <div className="mt-6 text-center"><button type="button" onClick={() => setAll(true)} className="btn-pill outline">{labels.showAll.replace("{n}", String(shown.length))}</button></div>}
    </div>
  );
}
