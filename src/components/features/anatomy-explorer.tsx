"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Phone } from "lucide-react";
import { Icon } from "@/components/ui/icon";
import { REGIONS, type Region } from "@/content/anatomy";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/dictionaries";

type Organ = "ear" | "nose" | "throat";

export function AnatomyExplorer({ lang, services, phone }: { lang: Lang; services: Record<string, { title: string; href: string }>; phone?: string }) {
  const [organ, setOrgan] = useState<Organ>("ear");
  const [active, setActive] = useState<string>("middle-ear");
  const hi = lang === "hi";
  const regions = REGIONS.filter((r) => r.organ === organ);
  const cur: Region = REGIONS.find((r) => r.id === active) ?? regions[0]!;
  const idx = Math.max(0, regions.findIndex((r) => r.id === cur.id));
  const organs: { id: Organ; label: string; sub: string; icon: string; first: string }[] = [
    { id: "ear", label: hi ? "कान" : "Ear", sub: hi ? "सुनना और बैलेंस" : "Hearing & balance", icon: "ear", first: "middle-ear" },
    { id: "nose", label: hi ? "नाक" : "Nose", sub: hi ? "साँस और साइनस" : "Breathing & sinuses", icon: "wind", first: "septum" },
    { id: "throat", label: hi ? "गला" : "Throat", sub: hi ? "आवाज़, निगलना और गर्दन" : "Voice, swallowing & neck", icon: "mic-vocal", first: "larynx" },
  ];
  const go = (d: number) => setActive(regions[(idx + d + regions.length) % regions.length]!.id);
  const organLabel = organs.find((o) => o.id === organ)!.label;
  return (
    <div>
      {/* Organ selector */}
      <div role="tablist" aria-label={hi ? "अंग चुनें" : "Choose an organ"} className="grid gap-3 sm:grid-cols-3">
        {organs.map((o) => {
          const on = organ === o.id;
          return (
            <button key={o.id} role="tab" type="button" aria-selected={on} onClick={() => { setOrgan(o.id); setActive(o.first); }}
              className={cn("flex items-center gap-4 rounded-[14px] border-2 p-4 text-left transition-all", on ? "border-navy bg-navy text-white shadow-[var(--shadow-card)]" : "border-lavender-2 bg-white text-ink hover:border-blue-2")}>
              <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", on ? "bg-white/15 text-teal" : "bg-lavender text-navy")}><Icon name={o.icon} className="size-6" /></span>
              <span className="min-w-0"><span className="block text-[18px] font-semibold">{o.label}</span><span className={cn("block text-[13.5px]", on ? "text-white/80" : "text-body")}>{o.sub} · {REGIONS.filter((r) => r.organ === o.id).length} {hi ? "भाग" : "parts"}</span></span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Parts of the selected organ (no illustration: text cards are clearer and load instantly) */}
        <div className="panel bg-gradient-to-br from-[#eef3ff] via-white to-[#e9fbf8] p-4 shadow-[var(--shadow-card)] md:p-6">
          <p id="parts-label" className="mb-3 text-[14px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "भाग चुनें" : "Choose a part"}</p>
          <ol className="grid gap-3" aria-labelledby="parts-label">
            {regions.map((r, n) => {
              const on = cur.id === r.id;
              return (
                <li key={r.id}>
                  <button type="button" aria-pressed={on} onClick={() => setActive(r.id)}
                    className={cn("flex w-full items-start gap-4 rounded-[14px] border-2 p-4 text-left transition-all", on ? "border-teal bg-white shadow-[var(--shadow-card)]" : "border-transparent bg-white/70 hover:border-lavender-2 hover:bg-white")}>
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-semibold", on ? "bg-teal text-white" : "bg-lavender text-navy")}>{n + 1}</span>
                    <span className="min-w-0">
                      <span className={cn("block text-[16.5px] font-semibold", on ? "text-navy" : "text-ink")}>{hi ? r.nameHi : r.name}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[14px] leading-6 text-body">{hi ? r.textHi : r.text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Details */}
        <div className="overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-card)] lg:self-start" aria-live="polite">
          <div className="wave-bg bg-navy px-6 py-5 text-white">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-teal">{organLabel} · {idx + 1} / {regions.length}</p>
            <h3 className="mt-1 text-[24px] font-semibold leading-snug !text-white">{hi ? cur.nameHi : cur.name}</h3>
          </div>
          <div className="p-6">
            <p className="text-[15.5px] leading-7">{hi ? cur.textHi : cur.text}</p>
            <p className="mt-5 text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "संबंधित स्थितियाँ" : "Related conditions"}</p>
            <ul className="mt-2 flex flex-wrap gap-2">{(hi ? cur.conditionsHi : cur.conditions).map((c) => <li key={c} className="rounded-full bg-lavender px-3 py-1 text-[13.5px] font-medium text-navy">{c}</li>)}</ul>
            {cur.services.some((x) => services[x]) && <>
              <p className="mt-5 text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "उपलब्ध सेवाएँ" : "Available services"}</p>
              <ul className="mt-2 space-y-2">
                {cur.services.filter((x) => services[x]).map((x) => (
                  <li key={x}><Link href={services[x]!.href} className="group flex items-center justify-between rounded-[10px] border border-lavender bg-page px-4 py-3 text-[15px] font-medium text-ink hover:border-blue-2 hover:bg-lavender">{services[x]!.title}<ArrowRight className="size-4 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>
                ))}
              </ul>
            </>}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={hi ? "/hi/book-appointment/" : "/book-appointment/"} className="btn-pill primary">{hi ? "अपॉइंटमेंट की रिक्वेस्ट" : "Request appointment"}</Link>
              {phone && <a href={`tel:${phone}`} className="btn-pill outline"><Phone className="size-4" aria-hidden />{hi ? "कॉल करें" : "Call"}</a>}
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-lavender pt-4">
              <button type="button" onClick={() => go(-1)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[14px] font-medium text-navy hover:bg-page"><ChevronLeft className="size-4" aria-hidden />{hi ? "पिछला भाग" : "Previous part"}</button>
              <button type="button" onClick={() => go(1)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[14px] font-medium text-navy hover:bg-page">{hi ? "अगला भाग" : "Next part"}<ChevronRight className="size-4" aria-hidden /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
