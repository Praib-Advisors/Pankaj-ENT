"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FinderItem { name: string; sort: string; href: string }

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** Diseases and conditions by first letter, plus a search box. Letters without a condition page are shown but disabled. */
export function ConditionsFinder({ items, labels }: { items: FinderItem[]; labels: { byLetter: string; search: string; placeholder: string; help: string; empty: string; emptyLetter: string; all: string; allHref: string } }) {
  const [letter, setLetter] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const has = useMemo(() => new Set(items.map((i) => i.sort[0]!.toUpperCase())), [items]);
  const term = q.trim().toLowerCase();
  const shown = items.filter((i) => (term ? i.name.toLowerCase().includes(term) || i.sort.toLowerCase().includes(term) : letter ? i.sort[0]!.toUpperCase() === letter : false));
  return (
    <div className="rounded-[var(--radius-panel)] border border-lavender-2 bg-white p-5 shadow-[0_18px_40px_-30px_rgb(11_37_69/0.45)] md:p-7">
      <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
        <div className="rounded-[var(--radius-card)] bg-[#fdf8f1] p-5">
          <h3 className="text-[17px] font-bold text-navy">{labels.byLetter}</h3>
          <ul className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-9">
            {LETTERS.map((l) => {
              const on = has.has(l);
              return (
                <li key={l}>
                  <button type="button" aria-pressed={letter === l && !term} aria-label={on ? l : `${l} (0)`} onClick={() => { setQ(""); setLetter(letter === l ? null : l); }}
                    className={cn("grid aspect-square w-full max-w-11 place-items-center rounded-full border text-[14px] font-semibold transition-colors", letter === l && !term ? "border-amber bg-amber text-navy" : on ? "border-navy/40 text-navy hover:border-teal hover:bg-lavender" : "border-lavender-2 text-muted hover:bg-lavender")}>
                    {l}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h3 className="text-[17px] font-bold text-navy"><label htmlFor="cond-q">{labels.search}</label></h3>
          <div className="mt-4 flex h-12 items-center gap-2 rounded-full border border-lavender-2 bg-white pl-4 pr-1.5 focus-within:border-teal-deep focus-within:shadow-[0_0_0_3px_rgb(10_92_102/0.18)]">
            <input id="cond-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.placeholder} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" autoComplete="off" />
            <span className="grid size-9 place-items-center rounded-full bg-teal-deep text-white"><Search className="size-4" aria-hidden /></span>
          </div>
          <p className="mt-3 text-[14px] leading-6 text-body">{labels.help}</p>
          <Link href={labels.allHref} className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-bold text-teal-strong hover:underline">{labels.all}<ArrowRight className="size-3.5" aria-hidden /></Link>
        </div>
      </div>
      <div aria-live="polite">
        {(term || letter) && (
          shown.length ? (
            <ul className="mt-5 grid gap-2 border-t border-lavender-2 pt-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((i) => <li key={i.href}><Link href={i.href} className="flex items-center justify-between gap-2 rounded-[10px] border border-lavender-2 px-4 py-3 text-[15px] font-semibold text-navy hover:border-teal hover:bg-lavender">{i.name}<ArrowRight className="size-4 shrink-0 text-teal-strong" aria-hidden /></Link></li>)}
            </ul>
          ) : <p role="status" className="mt-5 border-t border-lavender-2 pt-5 text-[15px]">{term ? labels.empty : labels.emptyLetter.replace("{l}", letter ?? "")}</p>
        )}
      </div>
    </div>
  );
}
