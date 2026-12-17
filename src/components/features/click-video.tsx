"use client";

import Image from "@/components/ui/photo";
import { useState } from "react";
import { Play } from "lucide-react";

/** Video loads only when the visitor presses play (saves data on mobile; PDF-B "videos load only when played"). */
export function ClickVideo({ src, poster, title }: { src: string; poster?: string | null; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden rounded-[14px] bg-navy">
      {on ? (
        <video src={src} controls autoPlay playsInline className="size-full object-cover" aria-label={title} />
      ) : (
        <button type="button" onClick={() => setOn(true)} className="group absolute inset-0" aria-label={`${/[\u0900-\u097F]/.test(title) ? "वीडियो चलाएँ" : "Play video"}: ${title}`}>
          {poster && <Image src={poster} alt="" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover opacity-90 transition-opacity group-hover:opacity-100" />}
          <span className="absolute inset-0 bg-navy/35" aria-hidden />
          <span className="absolute left-1/2 top-1/2 grid size-[74px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-navy shadow-xl ring-8 ring-white/30 transition-transform group-hover:scale-110"><Play className="ml-1 size-7" aria-hidden /></span>
          <span className="absolute bottom-4 left-4 rounded-md bg-black/55 px-3 py-1 text-[14px] text-white">{title}</span>
        </button>
      )}
    </div>
  );
}
