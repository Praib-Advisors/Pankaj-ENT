"use client";

import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { Children, useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Home hero slider. Slides are server-rendered and passed in as children; this component only adds the carousel
 * behaviour: loop, autoplay (paused on hover/focus and off for reduced motion), previous/next, dots and pause.
 * Controls sit below the slides so they never cover the artwork or the photographs. Hidden slides are inert.
 */
export function HeroCarousel({ children, labels }: { children: React.ReactNode; labels: { prev: string; next: string; pause: string; play: string; slide: string; region: string } }) {
  const slides = Children.toArray(children);
  const [emblaRef, api] = useEmblaCarousel({ loop: true, duration: 30 }, [Autoplay({ delay: 7000, stopOnInteraction: false, stopOnMouseEnter: true, stopOnFocusIn: true })]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (!api) return;
    const on = () => setIndex(api.selectedScrollSnap());
    api.on("select", on);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      (api.plugins()?.autoplay as { stop: () => void } | undefined)?.stop();
      queueMicrotask(() => { setReduced(true); setPlaying(false); });
    }
    return () => { api.off("select", on); };
  }, [api]);

  const toggle = useCallback(() => {
    const ap = api?.plugins()?.autoplay as { play: () => void; stop: () => void } | undefined;
    if (!ap) return;
    if (playing) ap.stop(); else ap.play();
    setPlaying(!playing);
  }, [api, playing]);

  return (
    <div aria-roledescription="carousel" aria-label={labels.region} onKeyDown={(e) => { if (e.key === "ArrowLeft") api?.scrollPrev(); if (e.key === "ArrowRight") api?.scrollNext(); }}>
      <div ref={emblaRef} className="overflow-hidden sm:rounded-[var(--radius-panel)]">
        <div className="flex">
          {slides.map((s, i) => (
            <div key={i} className="flex min-w-0 flex-[0_0_100%]" role="group" aria-roledescription="slide" aria-label={`${labels.slide} ${i + 1} / ${slides.length}`} aria-hidden={i !== index} {...(i !== index ? { inert: true } : {})}>
              <div className="h-full w-full [&>[data-slide]]:h-full">{s}</div>
            </div>
          ))}
        </div>
      </div>
      {slides.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <button type="button" onClick={() => api?.scrollPrev()} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-sm ring-1 ring-lavender hover:bg-page" aria-label={labels.prev}><ChevronLeft className="size-5" /></button>
          <div className="flex items-center gap-1.5 px-1" role="tablist" aria-label={labels.region}>
            {slides.map((_, i) => (
              // 24px tap target (WCAG 2.5.8) around the small visible dot.
              <button key={i} type="button" role="tab" aria-selected={i === index} aria-label={`${labels.slide} ${i + 1}`} onClick={() => api?.scrollTo(i)} className="group grid h-6 min-w-6 place-items-center">
                <span aria-hidden className={cn("block h-2.5 rounded-full transition-all", i === index ? "w-7 bg-[#075CCB]" : "w-2.5 bg-lavender-2 group-hover:bg-blue-2")} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => api?.scrollNext()} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-sm ring-1 ring-lavender hover:bg-page" aria-label={labels.next}><ChevronRight className="size-5" /></button>
          {!reduced && <button type="button" onClick={toggle} className="grid size-10 place-items-center rounded-full bg-navy text-white shadow-sm" aria-label={playing ? labels.pause : labels.play}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>}
        </div>
      )}
    </div>
  );
}
