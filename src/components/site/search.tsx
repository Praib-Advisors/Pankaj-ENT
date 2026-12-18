"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight, Loader2 } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

interface Hit { group: string; title: string; description: string; href: string }

const GROUPS: Record<Lang, Record<string, string>> = {
  en: { doctors: "Doctors", specialties: "Specialties", treatments: "Treatments", diagnostics: "Diagnostics & clinics", conditions: "Conditions", articles: "Health library", patient: "Patient services" },
  hi: { doctors: "डॉक्टर", specialties: "विशेषताएँ", treatments: "इलाज", diagnostics: "जाँच और क्लिनिक", conditions: "समस्याएँ", articles: "हेल्थ लाइब्रेरी", patient: "मरीज़ सेवाएँ" },
};

/** Search field with autocomplete (categorised suggestions, arrow-key navigation, Enter opens the full results page). */
export function SearchForm({ lang, initial = "", action, autoFocus, onNavigate, className }: { lang: Lang; initial?: string; action: string; autoFocus?: boolean; onNavigate?: () => void; className?: string }) {
  const hi = lang === "hi";
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState(initial);
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/public/search?q=${encodeURIComponent(term)}&lang=${lang}`, { signal: ctl.signal });
        const d = (await r.json()) as { hits?: Hit[] };
        setHits(d.hits ?? []); setActive(-1); setBusy(false);
      } catch { if (!ctl.signal.aborted) setBusy(false); }
    }, 180);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [q, lang]);

  useEffect(() => {
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, []);

  const go = (url: string) => { setOpen(false); onNavigate?.(); router.push(url); };
  const submit = () => { if (active >= 0 && hits[active]) go(hits[active]!.href); else if (q.trim()) go(`${action}?q=${encodeURIComponent(q.trim())}`); };
  const showList = open && q.trim().length >= 2;
  const shownHits = showList ? hits : [];

  return (
    <div ref={box} className={cn("relative", className)}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label htmlFor={`${id}-q`} className="sr-only">{hi ? "साइट में खोजें" : "Search the website"}</label>
        <div className="flex h-[52px] items-center gap-2 rounded-[var(--radius-card)] border border-lavender-2 bg-white px-3 focus-within:border-teal-deep focus-within:shadow-[0_0_0_3px_rgb(10_92_102/0.18)]">
          <Search className="size-5 shrink-0 text-teal-strong" aria-hidden />
          <input
            id={`${id}-q`} type="search" value={q} autoFocus={autoFocus} autoComplete="off" maxLength={80}
            placeholder={hi ? "डॉक्टर, इलाज या समस्या खोजें…" : "Search doctors, treatments, conditions…"}
            role="combobox" aria-expanded={showList} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(hits.length - 1, a + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
              else if (e.key === "Escape") { setOpen(false); }
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {busy ? <Loader2 className="size-4 animate-spin text-muted" aria-label={hi ? "खोज रहे हैं" : "Searching"} /> : q && <button type="button" onClick={() => { setQ(""); setHits([]); }} className="grid size-8 place-items-center rounded-full text-muted hover:bg-lavender" aria-label={hi ? "साफ़ करें" : "Clear"}><X className="size-4" /></button>}
          <button type="submit" className="btn-pill primary !h-10 !px-4">{hi ? "खोजें" : "Search"}</button>
        </div>
      </form>
      {showList && (
        <ul id={`${id}-list`} role="listbox" aria-label={hi ? "सुझाव" : "Suggestions"} className="absolute inset-x-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-[var(--radius-card)] border border-lavender-2 bg-white p-1 shadow-[var(--shadow-header)]">
          {shownHits.length === 0 && !busy && <li className="px-3 py-3 text-[14.5px] text-body">{hi ? "कोई सुझाव नहीं। Enter दबाकर पूरी खोज देखें।" : "No suggestions. Press Enter for full search."}</li>}
          {shownHits.map((x, i) => (
            <li key={x.href + x.title} id={`${id}-o${i}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(x.href)} className={cn("flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left", i === active ? "bg-lavender" : "hover:bg-lavender/60")}>
                <span className="min-w-0"><span className="block truncate font-semibold text-navy">{x.title}</span><span className="block text-[12.5px] font-semibold uppercase tracking-wide text-teal-strong">{GROUPS[lang][x.group] ?? x.group}</span></span>
                <ArrowRight className="size-4 shrink-0 text-teal-strong" aria-hidden />
              </button>
            </li>
          ))}
          {q.trim() && <li role="presentation"><button type="button" onClick={() => go(`${action}?q=${encodeURIComponent(q.trim())}`)} className="w-full rounded-md px-3 py-2.5 text-left text-[14px] font-semibold text-teal-strong hover:bg-lavender">{hi ? `“${q.trim()}” के सभी नतीजे देखें` : `See all results for “${q.trim()}”`}</button></li>}
        </ul>
      )}
    </div>
  );
}
