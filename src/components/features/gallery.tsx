"use client";

import Image from "@/components/ui/photo";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GalleryItem { id: string; url: string; alt: string; category: string; video: string | null; title: string | null; representative: boolean }

export function Gallery({ items, categories, limit, labels }: { items: GalleryItem[]; categories: { id: string; label: string }[]; limit?: number; labels: { all: string; close: string; prev: string; next: string; loadMore: string; categories?: string; representative: string } }) {
  const [cat, setCat] = useState("all");
  const [shown, setShown] = useState(limit ?? items.length);
  const [open, setOpen] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const filtered = items.filter((i) => cat === "all" || i.category === cat);
  const visible = filtered.slice(0, shown);
  const cur = open !== null ? filtered[open] : null;
  // A video whose poster is also shown as a photo gets a plain tile, so the same photograph never appears twice.
  const photoUrls = new Set(items.filter((i) => !i.video).map((i) => i.url));

  useEffect(() => {
    if (open === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % filtered.length));
      if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : (o - 1 + filtered.length) % filtered.length));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; lastFocus.current?.focus(); };
  }, [open, filtered.length]);

  return (
    <div>
      <div role="tablist" aria-label={labels.categories ?? "Gallery categories"} className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:justify-center md:px-0">
        {[{ id: "all", label: labels.all }, ...categories].filter((c) => c.id === "all" || items.some((i) => i.category === c.id)).map((c) => (
          <button key={c.id} role="tab" type="button" aria-selected={cat === c.id} onClick={() => { setCat(c.id); setShown(limit ?? items.length); }}
            className={cn("shrink-0 rounded-[8px] border px-4 py-2 text-[14.5px] font-medium", cat === c.id ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-navy hover:border-navy")}>{c.label}</button>
        ))}
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {visible.map((it, i) => (
          <li key={it.id}>
            <button type="button" onClick={(e) => { lastFocus.current = e.currentTarget; setOpen(i); }} className="group relative block aspect-[16/11] w-full overflow-hidden rounded-[12px] bg-lavender shadow-[0_8px_18px_-12px_rgb(25_34_115/0.5)]" aria-label={`${it.video ? "Play video: " : "Open image: "}${it.title ?? it.alt}`}>
              {it.video && photoUrls.has(it.url)
                ? <span className="absolute inset-0 bg-gradient-to-br from-navy to-blue-1" aria-hidden><span className="absolute inset-x-3 bottom-3 text-left text-[13.5px] font-medium leading-snug text-white">{it.title ?? it.alt}</span></span>
                : <Image src={it.url} alt={it.alt} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />}
              {it.video && <span className="absolute inset-0 grid place-items-center bg-navy/30"><span className="grid size-14 place-items-center rounded-full bg-white/95 text-navy shadow-lg"><Play className="ml-0.5 size-6" aria-hidden /></span></span>}
              {it.representative && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">{labels.representative}</span>}
            </button>
          </li>
        ))}
      </ul>
      {shown < filtered.length && (
        <div className="mt-8 text-center"><button type="button" onClick={() => setShown((s) => s + 8)} className="btn-pill teal uppercase">{labels.loadMore}</button></div>
      )}

      {cur && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0b0f33]/92 p-3 md:p-10" role="dialog" aria-modal="true" aria-label={cur.title ?? cur.alt}>
          <button ref={closeRef} type="button" onClick={() => setOpen(null)} className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label={labels.close}><X className="size-6" /></button>
          <button type="button" onClick={() => setOpen((open! - 1 + filtered.length) % filtered.length)} className="absolute left-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label={labels.prev}><ChevronLeft className="size-6" /></button>
          <button type="button" onClick={() => setOpen((open! + 1) % filtered.length)} className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label={labels.next}><ChevronRight className="size-6" /></button>
          <figure className="flex max-h-full w-full max-w-5xl flex-col items-center">
            {cur.video
              ? <video src={cur.video} controls autoPlay playsInline className="max-h-[78vh] w-full rounded-lg bg-black" />
              : <div className="relative h-[72vh] w-full"><Image src={cur.url} alt={cur.alt} fill sizes="100vw" className="object-contain" /></div>}
            <figcaption className="mt-3 text-center text-[14.5px] text-white/90">{cur.title ?? cur.alt}{cur.representative ? ` · ${labels.representative}` : ""}</figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
