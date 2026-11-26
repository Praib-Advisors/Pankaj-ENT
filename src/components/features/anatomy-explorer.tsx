"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { REGIONS, type Region } from "@/content/anatomy";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/dictionaries";

type Organ = "ear" | "nose" | "throat";

/** Original schematic diagrams (not to scale) — each region is keyboard-focusable. */
function Diagram({ organ, active, onPick, label }: { organ: Organ; active: string; onPick: (id: string) => void; label: (id: string) => string }) {
  const R = (id: string, children: React.ReactNode) => (
    <g key={id} role="button" tabIndex={0} aria-label={label(id)} aria-pressed={active === id} onClick={() => onPick(id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(id); } }}
      className={cn("cursor-pointer outline-none transition-opacity [&>*]:transition-all", active && active !== id && "opacity-45", "focus-visible:opacity-100")}
      style={{ filter: active === id ? "drop-shadow(0 0 6px rgb(26 204 191 / .8))" : undefined }}>
      {children}
    </g>
  );
  const stroke = { stroke: "#192273", strokeWidth: 2 };
  if (organ === "ear") return (
    <svg viewBox="0 0 400 300" className="h-auto w-full" role="group" aria-label="Ear diagram">
      <rect x="0" y="0" width="400" height="300" rx="18" fill="#f7f8ff" />
      {R("outer-ear", <>
        <path d="M70 60 C22 72 18 228 74 246 C100 254 116 228 104 206 C92 186 80 176 84 152 C88 122 112 112 106 88 C100 66 88 56 70 60 Z" fill="#f6c9b0" {...stroke} />
        <rect x="100" y="138" width="100" height="26" rx="12" fill="#f3b79a" {...stroke} />
      </>)}
      {R("eardrum", <><ellipse cx="205" cy="151" rx="6" ry="24" fill="#ffd56a" {...stroke} /></>)}
      {R("middle-ear", <>
        <circle cx="240" cy="151" r="30" fill="#dfe7ff" {...stroke} />
        <path d="M222 136 l10 10 l-4 14" fill="none" stroke="#3441b8" strokeWidth="5" strokeLinecap="round" />
        <path d="M236 142 l10 4 l2 12" fill="none" stroke="#3441b8" strokeWidth="5" strokeLinecap="round" />
        <path d="M252 152 l8 0 m0 -8 l0 16" fill="none" stroke="#3441b8" strokeWidth="5" strokeLinecap="round" />
      </>)}
      {R("inner-ear", <>
        <path d="M318 182 m-30 0 a30 30 0 1 0 30 -30 a22 22 0 1 0 -22 22 a14 14 0 1 0 14 -14 a6 6 0 1 0 -6 6" fill="none" stroke="#0f8f86" strokeWidth="9" strokeLinecap="round" />
        <path d="M282 120 c-6 -34 30 -46 40 -18 M300 118 c4 -30 40 -24 34 4 M286 128 c24 -10 46 6 40 22" fill="none" stroke="#1accbf" strokeWidth="7" strokeLinecap="round" />
      </>)}
      <text x="56" y="285" fontSize="13" fill="#192273">Outer ear</text><text x="172" y="205" fontSize="13" fill="#192273">Eardrum</text>
      <text x="212" y="105" fontSize="13" fill="#192273">Middle ear</text><text x="300" y="250" fontSize="13" fill="#192273">Inner ear</text>
    </svg>
  );
  if (organ === "nose") return (
    <svg viewBox="0 0 400 300" className="h-auto w-full" role="group" aria-label="Nose and sinus diagram (front view)">
      <rect x="0" y="0" width="400" height="300" rx="18" fill="#f7f8ff" />
      <ellipse cx="200" cy="160" rx="120" ry="140" fill="#fbe3d6" {...stroke} />
      {R("sinuses", <>
        <path d="M168 58 q32 -26 64 0 q-6 26 -32 26 q-26 0 -32 -26 Z" fill="#c9d6ff" {...stroke} />
        <path d="M120 150 q24 -22 50 -6 l-4 52 q-30 8 -46 -12 Z" fill="#c9d6ff" {...stroke} />
        <path d="M280 150 q-24 -22 -50 -6 l4 52 q30 8 46 -12 Z" fill="#c9d6ff" {...stroke} />
      </>)}
      {R("turbinates", <>
        <path d="M178 140 q-14 22 -6 60 q10 6 18 0 l0 -60 Z" fill="#f7a6a0" {...stroke} />
        <path d="M222 140 q14 22 6 60 q-10 6 -18 0 l0 -60 Z" fill="#f7a6a0" {...stroke} />
      </>)}
      {R("septum", <><rect x="194" y="112" width="12" height="104" rx="5" fill="#ffd56a" {...stroke} /></>)}
      <text x="168" y="40" fontSize="13" fill="#192273">Frontal sinus</text><text x="40" y="200" fontSize="13" fill="#192273">Maxillary sinus</text>
      <text x="212" y="248" fontSize="13" fill="#192273">Septum &amp; turbinates</text>
    </svg>
  );
  return (
    <svg viewBox="0 0 400 300" className="h-auto w-full" role="group" aria-label="Throat and neck diagram (side view)">
      <rect x="0" y="0" width="400" height="300" rx="18" fill="#f7f8ff" />
      <path d="M150 20 C70 30 60 120 90 150 L112 180 L120 290 L280 290 L270 170 C320 120 300 30 220 20 Z" fill="#fbe3d6" {...stroke} />
      <path d="M96 150 q30 18 70 10" fill="none" stroke="#c0846b" strokeWidth="3" />
      {R("salivary", <>
        <ellipse cx="236" cy="98" rx="20" ry="26" fill="#ffe2a8" {...stroke} />
        <ellipse cx="166" cy="176" rx="18" ry="11" fill="#ffe2a8" {...stroke} />
      </>)}
      {R("tonsils", <><ellipse cx="198" cy="142" rx="10" ry="15" fill="#f7a6a0" {...stroke} /></>)}
      {R("larynx", <>
        <path d="M182 196 h36 l-4 40 h-28 Z" fill="#c9d6ff" {...stroke} />
        <path d="M192 206 l8 22 l8 -22" fill="none" stroke="#3441b8" strokeWidth="3" />
      </>)}
      {R("neck", <>{[[248, 196], [256, 222], [262, 248], [150, 214], [146, 242]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#b9efe9" {...stroke} />)}</>)}
      <text x="252" y="80" fontSize="13" fill="#192273">Salivary glands</text><text x="214" y="138" fontSize="13" fill="#192273">Tonsil</text>
      <text x="150" y="266" fontSize="13" fill="#192273">Larynx</text><text x="276" y="232" fontSize="13" fill="#192273">Lymph nodes</text>
    </svg>
  );
}

export function AnatomyExplorer({ lang, services }: { lang: Lang; services: Record<string, { title: string; href: string }> }) {
  const [organ, setOrgan] = useState<Organ>("ear");
  const [active, setActive] = useState<string>("middle-ear");
  const hi = lang === "hi";
  const regions = REGIONS.filter((r) => r.organ === organ);
  const cur: Region = REGIONS.find((r) => r.id === active) ?? regions[0]!;
  const name = (id: string) => { const r = REGIONS.find((x) => x.id === id); return r ? (hi ? r.nameHi : r.name) : id; };
  const organs: { id: Organ; label: string; first: string }[] = [
    { id: "ear", label: hi ? "कान" : "Ear", first: "middle-ear" },
    { id: "nose", label: hi ? "नाक" : "Nose", first: "septum" },
    { id: "throat", label: hi ? "गला" : "Throat", first: "larynx" },
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr]">
      <div>
        <div role="tablist" aria-label="Organ" className="mb-4 inline-flex rounded-[10px] bg-white p-1 shadow-[var(--shadow-card)]">
          {organs.map((o) => (
            <button key={o.id} role="tab" type="button" aria-selected={organ === o.id} onClick={() => { setOrgan(o.id); setActive(o.first); }}
              className={cn("rounded-[8px] px-6 py-2.5 text-[15px] font-semibold", organ === o.id ? "bg-navy text-white" : "text-navy hover:bg-page")}>{o.label}</button>
          ))}
        </div>
        <div className="card overflow-hidden p-2"><Diagram organ={organ} active={active} onPick={setActive} label={name} /></div>
        <p className="mt-2 text-[12.5px] text-muted">{hi ? "सरलीकृत शैक्षिक चित्र (पैमाने के अनुसार नहीं)।" : "Simplified educational illustration, not to scale."}</p>
      </div>
      <div>
        <p className="mb-2 text-[14px] font-medium text-ink" id="region-list-label">{hi ? "भाग चुनें" : "Choose a part"}</p>
        <ul className="mb-5 flex flex-wrap gap-2" aria-labelledby="region-list-label">
          {regions.map((r) => (
            <li key={r.id}><button type="button" aria-pressed={active === r.id} onClick={() => setActive(r.id)} className={cn("rounded-[8px] border px-3 py-2 text-[14px] font-medium", active === r.id ? "border-teal bg-teal/10 text-teal-strong" : "border-lavender-2 bg-white text-ink")}>{hi ? r.nameHi : r.name}</button></li>
          ))}
        </ul>
        <div className="card p-6" aria-live="polite">
          <h3 className="text-[22px] font-semibold text-navy">{hi ? cur.nameHi : cur.name}</h3>
          <p className="mt-3 text-[15.5px] leading-7">{hi ? cur.textHi : cur.text}</p>
          <p className="mt-4 text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "संबंधित स्थितियाँ" : "Related conditions"}</p>
          <ul className="tick-list mt-2 space-y-1.5 text-[15px]">{cur.conditions.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="mt-5 text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "उपलब्ध सेवाएँ" : "Available services"}</p>
          <ul className="mt-2 space-y-2">
            {cur.services.filter((s) => services[s]).map((s) => (
              <li key={s}><Link href={services[s]!.href} className="group flex items-center justify-between rounded-[8px] bg-page px-4 py-2.5 text-[15px] font-medium text-ink hover:bg-lavender">{services[s]!.title}<ArrowRight className="size-4 text-teal-strong" aria-hidden /></Link></li>
            ))}
          </ul>
          <Link href={hi ? "/hi/book-appointment/" : "/book-appointment/"} className="btn-pill primary mt-5">{hi ? "अपॉइंटमेंट का अनुरोध" : "Request appointment"}</Link>
        </div>
      </div>
    </div>
  );
}
