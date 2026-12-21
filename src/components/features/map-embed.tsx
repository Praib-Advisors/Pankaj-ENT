import { ExternalLink } from "lucide-react";

/**
 * Live Google Map of the hospital (client request, 21 Dec 2026: the map shows straight away). The iframe loads lazily, so it
 * costs nothing until the visitor scrolls near it; "Open in Google Maps" sits on the map for directions in the Maps app.
 */
export function MapEmbed({ src, title, address, mapUrl, labels }: { src: string; title: string; address: string; mapUrl: string; labels: { show?: string; open: string } }) {
  return (
    <div className="relative flex min-h-[360px] flex-1 flex-col bg-lavender sm:min-h-[420px]">
      <iframe title={title} src={src} className="h-full min-h-[360px] w-full flex-1 border-0 sm:min-h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      <a href={mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`${labels.open}: ${address}`}
        className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[14px] font-bold text-teal-strong shadow-[0_8px_24px_-10px_rgb(11_37_69/0.5)] hover:bg-lavender">
        <ExternalLink className="size-4" aria-hidden />{labels.open}
      </a>
    </div>
  );
}
