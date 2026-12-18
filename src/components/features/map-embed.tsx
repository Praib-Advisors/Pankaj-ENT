"use client";

import { useState } from "react";
import { MapPin, Map as MapIcon, ExternalLink } from "lucide-react";

/**
 * Google Map that loads only when asked. The embed pulls in about 260 KB of Google scripts, so the page shows the
 * address and a "Show map" button first; "Open in Google Maps" always works without loading anything.
 */
export function MapEmbed({ src, title, address, mapUrl, labels }: { src: string; title: string; address: string; mapUrl: string; labels: { show: string; open: string } }) {
  const [on, setOn] = useState(false);
  if (on) return <iframe title={title} src={src} className="h-[360px] min-h-[360px] w-full flex-1 border-0 sm:h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />;
  return (
    <div className="flex h-[360px] min-h-[360px] flex-1 flex-col items-center justify-center gap-4 bg-lavender p-6 text-center sm:h-[420px]">
      <span className="grid size-14 place-items-center rounded-full bg-white text-teal-strong"><MapPin className="size-7" aria-hidden /></span>
      <address className="max-w-sm text-[15.5px] font-medium not-italic leading-7 text-navy">{address}</address>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => setOn(true)} className="btn-pill primary"><MapIcon className="size-4" aria-hidden />{labels.show}</button>
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="btn-pill outline"><ExternalLink className="size-4" aria-hidden />{labels.open}</a>
      </div>
    </div>
  );
}
