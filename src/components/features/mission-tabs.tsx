"use client";

import Image from "@/components/ui/photo";
import { useState } from "react";
import { Target, Compass, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = [Target, Compass, ShieldCheck];

/** IMCH "Foundation of our work" tabs: navy panel, three tab buttons (active = teal), text left + image right. */
export function MissionTabs({ tabs }: { tabs: { title: string; body: string[]; image: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  const cur = tabs[i]!;
  return (
    <div>
      <div role="tablist" aria-label="Mission, approach and values" className="scrollbar-none -mx-1 flex gap-2.5 overflow-x-auto px-1 max-sm:snap-x sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:px-0">
        {tabs.map((t, k) => {
          const I = ICONS[k] ?? Target;
          return (
            <button key={t.title} id={`mt-${k}`} role="tab" type="button" aria-selected={k === i} aria-controls={`mp-${k}`} tabIndex={k === i ? 0 : -1} onClick={() => setI(k)}
              onKeyDown={(e) => { if (e.key === "ArrowRight") setI((i + 1) % tabs.length); if (e.key === "ArrowLeft") setI((i - 1 + tabs.length) % tabs.length); }}
              className={cn("flex h-[52px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border px-4 text-[16px] max-sm:snap-start sm:h-[60px] sm:gap-3 sm:text-[18px] font-semibold transition-colors md:text-[21px]", k === i ? "border-teal bg-teal text-white" : "border-white/30 text-white hover:border-white/70")}>
              <I className="size-5" aria-hidden />{t.title}
            </button>
          );
        })}
      </div>
      <div id={`mp-${i}`} role="tabpanel" aria-labelledby={`mt-${i}`} className="mt-10 grid items-center gap-8 lg:grid-cols-2">
        <div className="animate-fade-up space-y-5 text-[17px] leading-[1.85] text-white md:text-[19px]" key={i}>
          {cur.body.map((p) => <p key={p}>{p}</p>)}
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-[14px]">
          <Image key={cur.image} src={cur.image} alt={cur.alt} fill sizes="(min-width:1024px) 640px, 100vw" className="object-cover animate-fade-up" />
        </div>
      </div>
    </div>
  );
}
