"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Full-width hero video. The poster is an ordinary image, so it is the page's LCP element and paints without waiting for
 * any video bytes. The video is attached after hydration, with a phone-sized file on small screens, and is skipped for
 * visitors who prefer reduced motion or have data saver on (they keep the still poster). No text sits on the video:
 * the headline and actions live in the section below it.
 */
export function HeroVideo({ poster, src, alt, labels }: {
  /** Poster widths available at /media/hero-loop-poster-<w>.webp */
  poster: { base: string; widths: number[] };
  src: { small: string; large: string };
  alt: string;
  labels: { pause: string; play: string };
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const small = window.matchMedia("(max-width: 767px)").matches;
    // Wait for the poster to finish painting before spending bandwidth on the video.
    const t = setTimeout(() => { if (reduce || saver) setAllowed(false); else setSource(small ? src.small : src.large); }, 400);
    return () => clearTimeout(t);
  }, [src.small, src.large]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !source) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [source]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { void v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  }

  return (
    <div className="relative h-[56.25vw] max-h-[660px] min-h-[210px] w-full overflow-hidden bg-navy-deep" data-testid="hero-video">
      {/* eslint-disable-next-line @next/next/no-img-element -- the LCP poster is a plain image so it needs no JavaScript to paint */}
      <img src={`${poster.base}-${poster.widths[poster.widths.length - 1]}.webp`} srcSet={poster.widths.map((w) => `${poster.base}-${w}.webp ${w}w`).join(", ")} sizes="100vw" alt={alt} width={1280} height={720} fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover" />
      {allowed && source && (
        <video ref={ref} src={source} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} onPlaying={() => setPlaying(true)} className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${playing ? "opacity-100" : "opacity-0"}`} />
      )}
      {allowed && source && (
        <button type="button" onClick={toggle} aria-label={playing ? labels.pause : labels.play} className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-md bg-navy/70 text-white backdrop-blur hover:bg-navy sm:bottom-4 sm:right-4">
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
      )}
    </div>
  );
}
