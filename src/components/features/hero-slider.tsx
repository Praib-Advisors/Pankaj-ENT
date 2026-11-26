"use client";

import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Slide { id: string; eyebrow: string | null; title: string; subtitle: string | null; image: string; imageMobile: string | null; alt: string; cta: { label: string; href: string } | null; cta2: { label: string; href: string } | null }

export function HeroSlider({ slides, doctorLine, labels }: { slides: Slide[]; doctorLine: { name: string; quals: string; photo: string } | null; labels: { prev: string; next: string; pause: string; play: string; slide: string } }) {
  const [emblaRef, api] = useEmblaCarousel({ loop: true, duration: 32 }, [Autoplay({ delay: 6500, stopOnInteraction: false, stopOnMouseEnter: true, stopOnFocusIn: true })]);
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
    <section aria-roledescription="carousel" aria-label="Highlights" className="inset-x-panel relative mt-3 overflow-hidden rounded-[var(--radius-panel)] bg-navy lg:mt-[10px]"
      onKeyDown={(e) => { if (e.key === "ArrowLeft") api?.scrollPrev(); if (e.key === "ArrowRight") api?.scrollNext(); }}>
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {slides.map((s, i) => (
            <div key={s.id} className="relative min-w-0 flex-[0_0_100%]" role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`} aria-hidden={i !== index}>
              <div className="relative flex h-full flex-col md:block md:min-h-[600px] lg:min-h-[clamp(430px,calc(100svh_-_190px),720px)]">
                {/* Phones: the photograph has its own clear area above the text. Wider screens: it fills the slide. */}
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden md:absolute md:inset-0 md:aspect-auto">
                  <Image src={s.image} alt={s.alt} fill loading="eager" fetchPriority={i === 0 ? "high" : "low"} sizes="(max-width: 767px) 180vw, 100vw" className={cn("object-cover", i === index && "md:motion-safe:animate-[kenburns_7s_ease-out_both]")} />
                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-b from-transparent to-navy md:hidden" aria-hidden />
                </div>
                {/* IMCH-style: light wash on the left for text, image visible on the right; dark wash on mobile */}
                <div className="absolute inset-0 hidden bg-gradient-to-r from-[#f3f6ff] via-[#f3f6ff]/85 to-transparent to-[68%] md:block" aria-hidden />
                <div className="container-x relative flex flex-1 flex-col justify-center pb-24 pt-3 md:min-h-[600px] md:pt-10 lg:min-h-[clamp(430px,calc(100svh_-_190px),720px)] lg:pb-[76px] lg:pt-6 lg:max-[1499px]:pl-[84px]">
                  <div className="max-w-[760px]">
                    {s.eyebrow && <span className="chip-tag">{s.eyebrow}</span>}
                    {i === 0
                      ? <h1 className="mt-[clamp(12px,2.4vh,24px)] max-w-[720px] text-balance text-[clamp(2rem,min(1.1rem_+_3.6vw,7.6vh),3.9rem)] font-extrabold capitalize leading-[1.12] text-white md:text-hero">{s.title}</h1>
                      : <p className="mt-[clamp(12px,2.4vh,24px)] max-w-[720px] text-balance text-[clamp(2rem,min(1.1rem_+_3.6vw,7.6vh),3.9rem)] font-extrabold capitalize leading-[1.12] text-white md:text-hero" role="heading" aria-level={2}>{s.title}</p>}
                    {s.subtitle && <p className="mt-[clamp(12px,2.4vh,24px)] max-w-[600px] text-[16px] leading-[1.75] text-white md:text-[clamp(15.5px,2.4vh,19px)] md:text-[#222]"><span className="md:hero-text-bg">{s.subtitle}</span></p>}
                    <div className="mt-[clamp(18px,3.6vh,36px)] flex flex-wrap gap-4">
                      {s.cta && <Link href={s.cta.href} className="btn-split primary" tabIndex={i === index ? 0 : -1}><span className="lbl">{s.cta.label}</span><span className="arr" aria-hidden><ArrowRight className="size-4" /></span></Link>}
                      {s.cta2 && <Link href={s.cta2.href} className="btn-split outline" tabIndex={i === index ? 0 : -1}><span className="lbl">{s.cta2.label}</span><span className="arr" aria-hidden><ArrowRight className="size-4" /></span></Link>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Factual credibility strip (replaces IMCH's "Trusted by 1000+ patients"; no unverifiable counts) */}
      {doctorLine && (
        <div className="container-x pointer-events-none absolute inset-x-0 bottom-5 hidden lg:max-[1499px]:pl-[84px] lg:[@media(min-height:800px)]:block">
          <div className="pointer-events-auto inline-flex items-center gap-3 rounded-full bg-white/90 py-1.5 pl-1.5 pr-5 shadow-md">
            <Image src={doctorLine.photo} alt="" width={44} height={44} className="size-11 rounded-full object-cover object-top" />
            <p className="text-[14.5px] leading-tight text-ink"><span className="font-semibold">{doctorLine.name}</span><br /><span className="text-body">{doctorLine.quals}</span></p>
          </div>
        </div>
      )}

      <div className="absolute bottom-5 right-4 flex items-center gap-2 md:right-8">
        <button type="button" onClick={() => api?.scrollPrev()} className="grid size-11 place-items-center rounded-full bg-white/90 text-navy shadow hover:bg-white" aria-label={labels.prev}><ChevronLeft className="size-5" /></button>
        <div className="flex items-center gap-1.5 px-1" role="tablist" aria-label="Choose slide">
          {slides.map((s, i) => (
            <button key={s.id} type="button" role="tab" aria-selected={i === index} aria-label={`${labels.slide} ${i + 1}`} onClick={() => api?.scrollTo(i)}
              className={cn("h-2.5 rounded-full transition-all", i === index ? "w-7 bg-teal" : "w-2.5 bg-white/80")} />
          ))}
        </div>
        <button type="button" onClick={() => api?.scrollNext()} className="grid size-11 place-items-center rounded-full bg-white/90 text-navy shadow hover:bg-white" aria-label={labels.next}><ChevronRight className="size-5" /></button>
        {!reduced && <button type="button" onClick={toggle} className="grid size-11 place-items-center rounded-full bg-navy/80 text-white shadow" aria-label={playing ? labels.pause : labels.play}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>}
      </div>
    </section>
  );
}
