"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, PenLine, Star } from "lucide-react";
import type { ReviewsResult, PublicReview } from "@/lib/server/google-reviews";

type Lang = "en" | "hi";
const T = {
  en: {
    heading: "Patient Reviews on Google", rating: "Google rating", reviews: "reviews", viewAll: "View All Google Reviews", write: "Write a Review",
    loading: "Loading Google reviews…", fallback: "Read what patients say about Pankaj ENT Hospital, or share your own experience, on Google.",
    selection: "A selection of reviews provided by Google. Reviews are the personal views of reviewers, shown unedited; individual experiences and outcomes differ.",
    prev: "Previous reviews", next: "Next reviews", outOf: "out of 5 stars", readOnGoogle: "Read on Google", source: "Reviews from Google Maps",
  },
  hi: {
    heading: "गूगल पर मरीज़ों की समीक्षाएँ", rating: "गूगल रेटिंग", reviews: "समीक्षाएँ", viewAll: "सभी गूगल समीक्षाएँ देखें", write: "समीक्षा लिखें",
    loading: "गूगल समीक्षाएँ लोड हो रही हैं…", fallback: "गूगल पर पढ़ें कि मरीज़ पंकज ईएनटी अस्पताल के बारे में क्या कहते हैं, या अपना अनुभव साझा करें।",
    selection: "गूगल द्वारा उपलब्ध कराई गई चुनिंदा समीक्षाएँ। समीक्षाएँ समीक्षकों के निजी विचार हैं और बिना बदलाव के दिखाई गई हैं; हर मरीज़ का अनुभव व परिणाम अलग होता है।",
    prev: "पिछली समीक्षाएँ", next: "अगली समीक्षाएँ", outOf: "5 में से स्टार", readOnGoogle: "गूगल पर पढ़ें", source: "समीक्षाएँ: गूगल मैप्स",
  },
};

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

function ReviewCard({ r, t, locale }: { r: PublicReview; t: (typeof T)["en"]; locale: string }) {
  const date = r.publishTime ? new Date(r.publishTime) : null;
  const name = r.authorUrl ? <a href={r.authorUrl} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{r.author}</a> : r.author;
  return (
    <article className="flex h-full flex-col rounded-[14px] bg-white p-5 shadow-sm ring-1 ring-lavender-2/60">
      <header className="flex items-center gap-3">
        {r.photo
          // eslint-disable-next-line @next/next/no-img-element -- remote Google profile photo, shown as supplied
          ? <img src={r.photo} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-full bg-page object-cover" />
          : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal/15 font-semibold text-teal-strong" aria-hidden>{r.author.charAt(0)}</span>}
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{name}</p>
          {date && <p className="text-[12.5px] text-muted"><time dateTime={r.publishTime!}>{date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}</time>{r.relativeTime ? ` · ${r.relativeTime}` : ""}</p>}
        </div>
      </header>
      <div className="mt-3"><Stars value={r.rating} label={t.outOf} /></div>
      {r.text && <p lang={r.lang ?? undefined} className="mt-3 line-clamp-[7] whitespace-pre-line text-[14.5px] leading-6 text-body">{r.text}</p>}
      {r.reviewUrl && <a href={r.reviewUrl} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[13.5px] font-medium text-blue-1 hover:text-navy">{t.readOnGoogle}<ExternalLink className="size-3.5" aria-hidden /></a>}
    </article>
  );
}

/**
 * Google reviews for the hospital, loaded after the page (it never delays the page and fails quietly to links).
 * "slider": horizontally scrolling row with previous/next buttons (no autoplay). "grid": all returned reviews in a grid.
 */
export function GoogleReviews({ lang, layout = "slider", fallbackLinks }: { lang: Lang; layout?: "slider" | "grid"; fallbackLinks: { reviewsUrl: string; writeReviewUrl: string } }) {
  const t = T[lang];
  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const [data, setData] = useState<ReviewsResult | null>(null);
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/public/google-reviews/?lang=${lang}`)
      .then((r) => (r.ok ? (r.json() as Promise<ReviewsResult>) : Promise.reject(new Error(String(r.status)))))
      .then((d: ReviewsResult) => { if (live) setData(d); })
      .catch(() => { if (live) setData({ status: "unavailable", links: fallbackLinks }); });
    return () => { live = false; };
  }, [lang, fallbackLinks]);

  const ok = data?.status === "ok" && data.reviews.length > 0 ? data : null;
  const links = ok ? { reviewsUrl: ok.place.reviewsUrl, writeReviewUrl: ok.place.writeReviewUrl } : data && data.status !== "ok" ? data.links : fallbackLinks;
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * ((card?.clientWidth ?? 320) + 16), behavior: reduce ? "auto" : "smooth" });
  };

  const buttons = (
    <div className="flex flex-wrap gap-3">
      <a href={links.reviewsUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary"><ExternalLink className="size-4" aria-hidden />{t.viewAll}</a>
      <a href={links.writeReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-pill outline"><PenLine className="size-4" aria-hidden />{t.write}</a>
    </div>
  );

  return (
    <div aria-live="polite" aria-busy={data === null}>
      {ok && (
        <div className="flex flex-col gap-4 rounded-[14px] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="text-[40px] font-semibold leading-none text-ink">{ok.place.rating?.toFixed(1) ?? "–"}</span>
            <div>
              {ok.place.rating !== null && <Stars value={ok.place.rating} label={t.outOf} size="size-5" />}
              <p className="mt-1 text-[14px] text-body">{t.rating}{ok.place.count !== null ? ` · ${ok.place.count.toLocaleString(locale)} ${t.reviews}` : ""}</p>
            </div>
          </div>
          {buttons}
        </div>
      )}

      {data === null && <p className="rounded-[14px] bg-white p-6 text-center text-[15px] text-body">{t.loading}</p>}

      {ok && (
        <div className="relative mt-5">
          <ul ref={track} className={layout === "slider"
            ? "flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 motion-reduce:scroll-auto [scrollbar-width:thin]"
            : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
            {ok.reviews.map((r, i) => (
              <li key={`${r.author}-${r.publishTime ?? i}`} className={layout === "slider" ? "w-[86%] shrink-0 snap-start sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]" : ""}>
                <ReviewCard r={r} t={t} locale={locale} />
              </li>
            ))}
          </ul>
          {layout === "slider" && ok.reviews.length > 1 && (
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => scroll(-1)} aria-label={t.prev} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-sm hover:bg-lavender"><ChevronLeft className="size-5" aria-hidden /></button>
              <button type="button" onClick={() => scroll(1)} aria-label={t.next} className="grid size-10 place-items-center rounded-full bg-white text-navy shadow-sm hover:bg-lavender"><ChevronRight className="size-5" aria-hidden /></button>
            </div>
          )}
        </div>
      )}

      {data !== null && !ok && (
        <div className="flex flex-col items-center gap-4 rounded-[14px] bg-white p-6 text-center shadow-sm md:p-8">
          <p className="max-w-2xl text-[15.5px] leading-7 text-body">{t.fallback}</p>
          {buttons}
        </div>
      )}

      {ok && (
        <p className="mt-4 flex flex-wrap items-center gap-x-2 text-[12.5px] leading-5 text-muted">
          <span className="font-semibold text-ink">{t.source}</span><span aria-hidden>·</span><span>{t.selection}</span>
        </p>
      )}
    </div>
  );
}
