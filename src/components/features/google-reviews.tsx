"use client";

import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, MessageSquareHeart, PenLine, Quote, Star } from "lucide-react";
import type { ReviewsResult, PublicReview } from "@/lib/server/google-reviews";
import { cn } from "@/lib/utils";

type Lang = "en" | "hi";
type Links = { reviewsUrl: string; writeReviewUrl: string };
export type ReviewSummary = { rating: number; count: number; checkedOn: string } | null;
/** A patient testimonial: no rating, no date, not a Google review (no Google branding on its card). */
export type SiteTestimonial = { name: string; photo: string | null; title: string | null; text: string };
type Item = { kind: "google"; r: PublicReview } | { kind: "website"; t: SiteTestimonial };

const T = {
  en: {
    rating: "Google rating", reviews: "reviews", viewAll: "View All Google Reviews", write: "Write a Review",
    loading: "Loading Google reviews…", fallback: "Read what patients say about Pankaj ENT Hospital, or share your own experience, on Google.",
    live: "A selection of reviews provided by Google. Reviews are the personal views of reviewers, shown unedited; individual experiences and outcomes differ.",
    manual: "Selected Google reviews, copied unedited from the hospital's Google Maps listing and shown with the hospital's approval. This is not a live feed; read every review on Google.",
    prev: "Previous reviews", next: "Next reviews", outOf: "out of 5 stars", viewOnGoogle: "View on Google", postedOn: "Posted on Google",
    more: "Read more", less: "Read less", checked: "Checked on", updated: "Updated", slide: "Review", region: "Google reviews", source: "Reviews from Google Maps",
    website: "Patient testimonial",
    websiteCaption: "Patient testimonials are the personal views of patients, shown unedited. Individual experiences and outcomes differ.",
    snapshot: "The Google rating and review count were read from the hospital's Google listing on the date shown; see the current figures on Google.",
  },
  hi: {
    rating: "गूगल रेटिंग", reviews: "समीक्षाएँ", viewAll: "सभी गूगल समीक्षाएँ देखें", write: "समीक्षा लिखें",
    loading: "गूगल समीक्षाएँ लोड हो रही हैं…", fallback: "गूगल पर पढ़ें कि मरीज़ पंकज ईएनटी अस्पताल के बारे में क्या कहते हैं, या अपना अनुभव साझा करें।",
    live: "गूगल द्वारा उपलब्ध कराई गई चुनिंदा समीक्षाएँ। समीक्षाएँ समीक्षकों के निजी विचार हैं और बिना बदलाव के दिखाई गई हैं; हर मरीज़ का अनुभव व परिणाम अलग होता है।",
    manual: "अस्पताल के गूगल मैप्स पेज से बिना बदलाव के ली गई चुनिंदा गूगल समीक्षाएँ, अस्पताल की स्वीकृति से। यह लाइव फ़ीड नहीं है; सभी समीक्षाएँ गूगल पर पढ़ें।",
    prev: "पिछली समीक्षाएँ", next: "अगली समीक्षाएँ", outOf: "5 में से स्टार", viewOnGoogle: "गूगल पर देखें", postedOn: "गूगल पर पोस्ट की गई",
    more: "और पढ़ें", less: "कम पढ़ें", checked: "जाँचा गया", updated: "अपडेट", slide: "समीक्षा", region: "गूगल समीक्षाएँ", source: "समीक्षाएँ: गूगल मैप्स",
    website: "मरीज़ का अनुभव",
    websiteCaption: "मरीज़ों के अनुभव उनके निजी विचार हैं, बिना बदलाव के दिखाए गए हैं। हर मरीज़ का अनुभव व परिणाम अलग होता है।",
    snapshot: "गूगल रेटिंग और समीक्षाओं की संख्या दिखाई गई तारीख़ को अस्पताल के गूगल पेज से ली गई है; वर्तमान आँकड़े गूगल पर देखें।",
  },
};

/** How long the page waits for the reviews API before showing the manual reviews or the Google links instead. */
const REVIEWS_TIMEOUT_MS = 8000;
const AUTOPLAY_MS = 5500;
/** Longer reviews are clamped with Read more / Read less (keeps the cards the same height). */
const LONG_TEXT = 220;
// Avatar colours from the site palette; all pass WCAG AA with white initials.
const AVATAR = ["#192273", "#097068", "#3441b8", "#13609f", "#6b3fa0", "#b4436c", "#9a5b00", "#2f6f3e"];

/** Google "G" mark in its four brand colours (attribution for content from Google Maps). */
export function GoogleG({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function Stars({ value, label, size = "size-4" }: { value: number; label: string; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} ${label}`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className={`relative inline-block ${size}`} aria-hidden>
            <Star className={`absolute inset-0 ${size} text-[#d6dbe8]`} fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}><Star className={`${size} text-[#f5a623]`} fill="currentColor" strokeWidth={0} /></span>
          </span>
        );
      })}
    </span>
  );
}

// Fixed time zone so the server and the browser print the same date (no hydration mismatch).
const fmtDate = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]!.toUpperCase()).join("");
const colourFor = (name: string) => AVATAR[Array.from(name).reduce((a, c) => (a * 31 + c.codePointAt(0)!) >>> 0, 7) % AVATAR.length];

function ReviewCard({ item, t, locale }: { item: Item; t: (typeof T)["en"]; locale: string }) {
  const [open, setOpen] = useState(false);
  const g = item.kind === "google" ? item.r : null;
  const w = item.kind === "website" ? item.t : null;
  const author = g ? g.author : w!.name;
  const photo = g ? g.photo : w!.photo;
  const text = g ? g.text : w!.text;
  const long = text.length > LONG_TEXT;
  const name = g?.authorUrl ? <a href={g.authorUrl} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{author}</a> : author;
  return (
    <article className="flex h-full flex-col rounded-[16px] border border-lavender-2/70 bg-white p-5 shadow-[0_10px_30px_-18px_rgb(25_34_115/0.35)] md:p-6">
      <header className="flex items-start gap-3">
        {photo
          // eslint-disable-next-line @next/next/no-img-element -- reviewer's own profile photo, shown as supplied
          ? <img src={photo} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" className="size-11 shrink-0 rounded-full bg-page object-cover" />
          : <span className="grid size-11 shrink-0 place-items-center rounded-full text-[15px] font-semibold text-white" style={{ background: colourFor(author) }} aria-hidden>{initials(author)}</span>}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15.5px] font-semibold text-ink">{name}</p>
          {g?.publishTime && <p className="text-[13px] text-muted"><time dateTime={g.publishTime.slice(0, 10)}>{fmtDate(g.publishTime, locale)}</time></p>}
        </div>
        {g ? <GoogleG className="size-6 shrink-0" /> : <Quote className="size-6 shrink-0 text-teal" aria-hidden />}
      </header>
      {g && (
        <div className="mt-3 flex items-center gap-2">
          <Stars value={g.rating} label={t.outOf} />
          <span className="text-[14px] font-semibold text-ink">{g.rating.toFixed(1)}</span>
        </div>
      )}
      <div className="mt-3 flex-1">
        {w?.title && <p className="mb-1 text-[15px] font-semibold text-navy">{w.title}</p>}
        <p lang={g?.lang ?? "en"} className={cn("whitespace-pre-line text-[14.5px] leading-6 text-body", long && !open && "line-clamp-5")}>{text}</p>
        {long && <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1.5 text-[13.5px] font-semibold text-blue-1 hover:text-navy">{open ? t.less : t.more}</button>}
      </div>
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-lavender/80 pt-3 text-[13px]">
        {g ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-muted"><GoogleG className="size-4" />{t.postedOn}</span>
            {g.reviewUrl && <a href={g.reviewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-blue-1 hover:text-navy">{t.viewOnGoogle}<ExternalLink className="size-3.5" aria-hidden /></a>}
          </>
        ) : <span className="inline-flex items-center gap-1.5 text-muted"><MessageSquareHeart className="size-4 text-teal-strong" aria-hidden />{t.website}</span>}
      </footer>
    </article>
  );
}

function ReviewCarousel({ items, t, locale }: { items: Item[]; t: (typeof T)["en"]; locale: string }) {
  const [emblaRef, api] = useEmblaCarousel({ loop: items.length > 3, align: "start", duration: 28, inViewThreshold: 0.6 }, [
    // Pausing is handled below (hover, keyboard focus, any user interaction) so it covers the arrows and dots too.
    Autoplay({ delay: AUTOPLAY_MS, playOnInit: false, stopOnInteraction: false, stopOnMouseEnter: false, stopOnFocusIn: false }),
  ]);
  // "auto" = may play; "hold" = paused while hovered/focused; "off" = stopped for good (reduced motion or interaction).
  const mode = useRef<"auto" | "hold" | "off">("auto");
  const [index, setIndex] = useState(0);
  const [snaps, setSnaps] = useState<number[]>([]);
  const [inView, setInView] = useState<number[]>([0, 1, 2]);

  useEffect(() => {
    if (!api) return;
    const sync = () => { setIndex(api.selectedScrollSnap()); setSnaps(api.scrollSnapList()); setInView(api.slidesInView()); };
    sync();
    api.on("select", sync).on("reInit", sync).on("slidesInView", sync);
    // Swiping or dragging counts as interaction: autoplay stops for good.
    const interacted = () => { mode.current = "off"; autoplay()?.stop(); };
    api.on("pointerDown", interacted);
    // Autoplay only when the visitor has not asked for reduced motion.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) mode.current = "off";
    else autoplay()?.play();
    return () => { api.off("select", sync).off("reInit", sync).off("slidesInView", sync).off("pointerDown", interacted); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- autoplay() reads from api
  }, [api]);

  function autoplay() { return api?.plugins()?.autoplay as { play: () => void; stop: () => void } | undefined; }
  const hold = () => { if (mode.current === "auto") { mode.current = "hold"; autoplay()?.stop(); } };
  const resume = (root: HTMLElement) => {
    // Resume only when neither the pointer nor keyboard focus is still inside the carousel.
    if (mode.current === "hold" && !root.matches(":hover") && !root.contains(document.activeElement)) { mode.current = "auto"; autoplay()?.play(); }
  };
  const go = (fn: () => void) => { mode.current = "off"; autoplay()?.stop(); fn(); };

  return (
    <div aria-roledescription="carousel" aria-label={t.region} onMouseEnter={hold} onFocus={hold} onMouseLeave={(e) => resume(e.currentTarget)} onBlur={(e) => { const root = e.currentTarget; if (!root.contains(e.relatedTarget as Node | null)) requestAnimationFrame(() => resume(root)); }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(() => api?.scrollPrev()); if (e.key === "ArrowRight") go(() => api?.scrollNext()); }}>
      <div ref={emblaRef} className="-mx-2 overflow-hidden px-2 py-3">
        <div className="-ml-4 flex touch-pan-y">
          {items.map((it, i) => (
            <div key={it.kind === "google" ? `g-${it.r.author}-${it.r.publishTime ?? i}` : `w-${it.t.name}`} className="flex min-w-0 shrink-0 grow-0 basis-full pl-4 sm:basis-1/2 lg:basis-1/3"
              role="group" aria-roledescription="slide" aria-label={`${t.slide} ${i + 1} / ${items.length}`} aria-hidden={!inView.includes(i)} {...(!inView.includes(i) ? { inert: true } : {})}>
              <div className="w-full"><ReviewCard item={it} t={t} locale={locale} /></div>
            </div>
          ))}
        </div>
      </div>
      {snaps.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-2">
          <button type="button" onClick={() => go(() => api?.scrollPrev())} aria-label={t.prev} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-sm ring-1 ring-lavender hover:bg-page"><ChevronLeft className="size-5" aria-hidden /></button>
          <div className="flex items-center gap-1 px-1" role="tablist" aria-label={t.region}>
            {snaps.map((_, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === index} aria-label={`${t.slide} ${i + 1}`} onClick={() => go(() => api?.scrollTo(i))} className="group grid h-6 min-w-6 place-items-center">
                <span aria-hidden className={cn("block h-2.5 rounded-full transition-all motion-reduce:transition-none", i === index ? "w-7 bg-teal-strong" : "w-2.5 bg-lavender-2 group-hover:bg-blue-2")} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => go(() => api?.scrollNext())} aria-label={t.next} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-sm ring-1 ring-lavender hover:bg-page"><ChevronRight className="size-5" aria-hidden /></button>
        </div>
      )}
    </div>
  );
}

/**
 * Patient reviews. Google cards come from the live Places API (when `active`: flag ON and key + Place ID set),
 * otherwise from the hospital-approved manual selection (src/content/google-reviews-manual.ts); live replaces manual,
 * never both. Patient testimonials (src/content/testimonials-website.ts) follow them, labelled "Patient testimonial" (no Google
 * branding, rating or date). It never sits in a loading state: inactive = no fetch; no answer = fallback after
 * REVIEWS_TIMEOUT_MS.
 */
export function GoogleReviews({ lang, fallbackLinks, active = true, manual = [], manualSummary = null, testimonials = [] }: {
  lang: Lang; fallbackLinks: Links; active?: boolean; manual?: PublicReview[]; manualSummary?: ReviewSummary; testimonials?: SiteTestimonial[];
}) {
  const t = T[lang];
  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const [data, setData] = useState<ReviewsResult | null>(active ? null : { status: "disabled", links: fallbackLinks });

  useEffect(() => {
    if (!active) return;
    let live = true;
    const ctrl = new AbortController();
    const fail = () => { if (live) setData({ status: "unavailable", links: fallbackLinks }); };
    const timer = setTimeout(() => { ctrl.abort(); fail(); }, REVIEWS_TIMEOUT_MS);
    fetch(`/api/public/google-reviews/?lang=${lang}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<ReviewsResult>) : Promise.reject(new Error(String(r.status)))))
      .then((d: ReviewsResult) => { if (live) setData(d); })
      .catch(fail)
      .finally(() => clearTimeout(timer));
    return () => { live = false; clearTimeout(timer); ctrl.abort(); };
  }, [lang, fallbackLinks, active]);

  const liveOk = data?.status === "ok" && data.reviews.length > 0 ? data : null;
  const loading = data === null;
  const reviews = liveOk ? liveOk.reviews : manual;
  const items: Item[] = [...reviews.map((r) => ({ kind: "google" as const, r })), ...testimonials.map((x) => ({ kind: "website" as const, t: x }))];
  const links: Links = liveOk ? { reviewsUrl: liveOk.place.reviewsUrl, writeReviewUrl: liveOk.place.writeReviewUrl } : data && data.status !== "ok" ? data.links : fallbackLinks;
  const summary = liveOk
    ? (liveOk.place.rating !== null ? { rating: liveOk.place.rating, count: liveOk.place.count, date: liveOk.fetchedAt, dateLabel: t.updated } : null)
    : manualSummary ? { rating: manualSummary.rating, count: manualSummary.count as number | null, date: `${manualSummary.checkedOn}T00:00:00Z`, dateLabel: t.checked } : null;

  const buttons = (
    <div className="flex flex-wrap justify-center gap-3">
      <a href={links.reviewsUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary"><GoogleG className="size-4 rounded-full bg-white p-[1px]" />{t.viewAll}</a>
      <a href={links.writeReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-pill outline"><PenLine className="size-4" aria-hidden />{t.write}</a>
    </div>
  );

  return (
    <div aria-busy={loading && items.length === 0}>
      {(summary || items.length > 0) && (
        <div className="flex flex-col items-center gap-4 rounded-[16px] border border-lavender-2/70 bg-white p-5 shadow-sm md:flex-row md:justify-between md:px-7">
          <div className="flex items-center gap-4">
            <GoogleG className="size-9 shrink-0" />
            {summary ? (
              <div>
                <p className="flex items-center gap-2"><span className="text-[32px] font-semibold leading-none text-ink">{summary.rating.toFixed(1)}</span><Stars value={summary.rating} label={t.outOf} size="size-5" /></p>
                <p className="mt-1 text-[13.5px] text-body">{t.rating}{summary.count !== null ? ` · ${summary.count.toLocaleString(locale)} ${t.reviews}` : ""} · {summary.dateLabel} {fmtDate(summary.date, locale)}</p>
              </div>
            ) : <p className="text-[15px] font-semibold text-ink">{t.source}</p>}
          </div>
          {buttons}
        </div>
      )}

      {items.length > 0 && <div className="mt-4"><ReviewCarousel key={liveOk ? "live" : "manual"} items={items} t={t} locale={locale} /></div>}

      {items.length === 0 && !summary && (
        <div className="flex flex-col items-center gap-4 rounded-[16px] border border-lavender-2/70 bg-white p-6 text-center shadow-sm md:p-8">
          <GoogleG className="size-9" />
          <p className="max-w-2xl text-[15.5px] leading-7 text-body" aria-live="polite">{loading ? t.loading : t.fallback}</p>
          {buttons}
        </div>
      )}

      <div className="mt-3 space-y-1 text-center text-[12.5px] leading-5 text-muted">
        {reviews.length > 0 && <p>{liveOk ? t.live : t.manual}</p>}
        {testimonials.length > 0 && <p>{t.websiteCaption}</p>}
        {summary && !liveOk && <p>{t.snapshot}</p>}
      </div>
    </div>
  );
}
