import Link from "next/link";
import Image from "@/components/ui/photo";
import { ArrowUpRight, Award, Mail, MapPin, MessageSquareHeart, Phone, Star } from "lucide-react";
import { HeroSearch } from "./hero-search";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

export interface HeroProps {
  lang: Lang;
  hospital: { phone: string; phoneDisplay: string; email: string; mapUrl: string };
  address: string;
  open24x7: string | null;
  /** NABH accreditation badge, shown while the hospital settings show the accreditation. */
  nabh: boolean;
  /** Google rating snapshot recorded by the hospital (content/google-reviews-manual.ts); hidden when none is recorded. */
  rating: { rating: number; count: number } | null;
  reviews: { reviewsUrl: string; writeReviewUrl: string };
  bookHref: string;
  searchHref: string;
}

/** Five stars filled to the rating (rounded to the nearest half). */
function Stars({ value }: { value: number }) {
  const v = Math.round(value * 2) / 2;
  return (
    <span className="flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="relative size-[18px]">
          <Star className="absolute inset-0 size-[18px] text-white/30" fill="currentColor" strokeWidth={0} />
          {v >= i - 0.5 && <span className="absolute inset-0 overflow-hidden" style={{ width: v >= i ? "100%" : "50%" }}><Star className="size-[18px] text-amber" fill="currentColor" strokeWidth={0} /></span>}
        </span>
      ))}
    </span>
  );
}

/**
 * Home hero. A full-width photograph of the hospital building; the left part sits behind a frosted panel that carries the
 * hospital name, address, email, feedback link and the Call / Book buttons in white; the search bar straddles the lower
 * edge; a rating and 24×7 card sits at the lower right. On phones the photograph comes first and the same panel stacks below it.
 */
export function HomeHero(p: HeroProps) {
  const hi = p.lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const photo = "/media/hospital-exterior-wide.webp";
  const row = "flex items-start gap-3 border-b border-white/25 py-3 text-[14.5px] leading-6 text-white";

  return (
    <section aria-labelledby="hero-title" className="relative mb-12 sm:mb-14">
      <div className="relative bg-navy xl:h-[600px]">
        {/* Photograph: full width. The frosted panel covers its left part on wide screens, so the building is framed to the right. */}
        <div className="relative h-[240px] overflow-hidden sm:h-[340px] xl:absolute xl:inset-0 xl:h-auto">
          <Image src={photo} alt={L("Pankaj ENT Hospital building on Seth Ghannumal Road, Singar Nagar, Alambagh, Lucknow, with the hospital ambulance outside", "सेठ घन्नूमल रोड, सिंगार नगर, आलमबाग, लखनऊ में पंकज ईएनटी अस्पताल की इमारत, बाहर अस्पताल की एम्बुलेंस")} fill priority fetchPriority="high" sizes="100vw" className="object-cover object-[50%_40%] xl:object-[72%_38%]" />
        </div>

        {/* Frosted information panel */}
        <div className="relative xl:absolute xl:inset-y-0 xl:left-0 xl:w-[42%] xl:min-w-[520px]">
          <span className="absolute inset-0 bg-gradient-to-br from-navy to-teal-deep xl:bg-none xl:bg-navy/55 xl:backdrop-blur-[18px] xl:[mask-image:linear-gradient(to_right,#000_92%,transparent)]" aria-hidden />
          <span className="absolute inset-y-0 right-0 hidden w-px bg-white/20 xl:block" aria-hidden />
          <div className="relative flex h-full flex-col justify-center px-5 py-8 sm:px-8 xl:pl-[max(28px,calc((100vw-1400px)/2+28px))] xl:pr-14 xl:pb-24 xl:pt-10">
            <ul className="mb-4 flex flex-wrap gap-2">
              {p.open24x7 && <li className="inline-flex items-center gap-2 rounded-full bg-amber px-3.5 py-1.5 text-[13px] font-bold uppercase tracking-[0.04em] text-navy"><span className="size-2 rounded-full bg-navy" aria-hidden />{hi ? "24×7 खुला" : "Open 24×7"}</li>}
              {p.nabh && <li className="inline-flex items-center gap-1.5 rounded-full bg-amber-light px-3.5 py-1.5 text-[13px] font-bold uppercase tracking-[0.04em] text-navy"><Award className="size-4" aria-hidden />{hi ? "NABH प्रमाणित" : "NABH Certified"}</li>}
            </ul>
            <h1 id="hero-title" className="text-balance font-bold leading-[1.1] tracking-[-0.01em] text-white text-[clamp(1.85rem,1.3rem+2vw,2.6rem)]">
              {hi ? <>पंकज ईएनटी अस्पताल, <span className="text-amber-light">लखनऊ</span></> : <>Pankaj ENT Hospital, <em className="font-bold italic text-amber-light">Lucknow</em></>}
            </h1>
            <p className="mt-3 text-[clamp(1.05rem,0.95rem+0.45vw,1.3rem)] font-bold leading-snug text-white">{hi ? <><span className="text-amber-light">लखनऊ का सर्वश्रेष्ठ ईएनटी अस्पताल</span>: कान, नाक और गले की विशेषज्ञ देखभाल</> : <><span className="text-amber-light">Best ENT Hospital in Lucknow</span>: expert ear, nose and throat care</>}</p>

            <dl className="mt-5 max-w-[470px]">
              <div className={cn(row, "pt-0")}>
                <dt className="mt-0.5"><MapPin className="size-5 text-white/85" aria-hidden /><span className="sr-only">{L("Address", "पता")}</span></dt>
                <dd className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-x-4 gap-y-1">
                  <address className="max-w-[300px] not-italic">{p.address}</address>
                  <a href={p.hospital.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 whitespace-nowrap text-[14px] font-semibold text-amber-light hover:underline">{L("Get Directions", "रास्ता देखें")}<ArrowUpRight className="size-4" aria-hidden /></a>
                </dd>
              </div>
              <div className={row}>
                <dt className="mt-0.5"><Mail className="size-5 text-white/85" aria-hidden /><span className="sr-only">{L("Email", "ईमेल")}</span></dt>
                <dd><a href={`mailto:${p.hospital.email}`} className="font-medium hover:underline">{p.hospital.email}</a></dd>
              </div>
              <div className={cn(row, "border-b-0")}>
                <dt className="mt-0.5"><MessageSquareHeart className="size-5 text-white/85" aria-hidden /><span className="sr-only">{L("Feedback", "फ़ीडबैक")}</span></dt>
                <dd className="flex flex-wrap gap-x-5 gap-y-1">
                  <a href={p.reviews.writeReviewUrl} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{L("Share your Feedback", "अपना फ़ीडबैक दें")}</a>
                  <a href={p.reviews.reviewsUrl} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{L("Read patient reviews", "मरीज़ों के रिव्यू पढ़ें")}</a>
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3 min-[460px]:flex-row">
              <a href={`tel:${p.hospital.phone}`} className="inline-flex h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-amber px-6 text-[16px] font-bold text-navy transition-colors hover:bg-amber-light"><Phone className="size-[18px]" aria-hidden /><span className="sr-only">{L("Call", "कॉल करें")} </span>{p.hospital.phoneDisplay}</a>
              <Link href={p.bookHref} className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-white/70 px-6 text-[16px] font-semibold text-white transition-colors hover:bg-white hover:text-navy">{L("Book Appointment", "अपॉइंटमेंट बुक करें")}<ArrowUpRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        </div>

        {(p.rating || p.open24x7) && (
          <div className="relative border-t border-white/15 bg-navy px-5 pb-12 pt-4 xl:absolute xl:bottom-24 xl:right-[max(28px,calc((100vw-1400px)/2+28px))] xl:w-auto xl:rounded-[var(--radius-card)] xl:border xl:border-white/20 xl:bg-navy/60 xl:px-6 xl:pb-4 xl:pt-4 xl:backdrop-blur-[14px]">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-8 gap-y-3 text-white sm:px-3 xl:max-w-none xl:flex-nowrap xl:gap-x-7 xl:px-0">
              {p.rating && (
                <a href={p.reviews.reviewsUrl} target="_blank" rel="noopener noreferrer" className="group block" aria-label={L(`Rated ${p.rating.rating} out of 5 on Google from ${p.rating.count} reviews (opens Google)`, `गूगल पर ${p.rating.count} रिव्यू से 5 में से ${p.rating.rating} रेटिंग (गूगल खुलेगा)`)}>
                  <Stars value={p.rating.rating} />
                  <span className="mt-1 block text-[14px] font-semibold group-hover:underline">{p.rating.rating.toFixed(1)} {L("Google Ratings", "गूगल रेटिंग")} <span className="font-normal text-white/75">· {p.rating.count} {L("reviews", "रिव्यू")}</span></span>
                </a>
              )}
              {p.rating && p.open24x7 && <span className="hidden h-10 w-px bg-white/25 sm:block" aria-hidden />}
              {p.open24x7 && (
                <p className="flex items-center gap-2.5 text-[17px] font-bold leading-tight"><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-amber opacity-70 motion-reduce:hidden" /><span className="relative inline-flex size-2.5 rounded-full bg-amber" /></span>{p.open24x7}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Search bar straddling the lower edge of the hero */}
      <div className="container-x !max-w-[1400px] relative z-20 -mb-7 -mt-7">
        <div className="mx-auto max-w-[680px] rounded-[var(--radius-card)] border border-lavender-2 bg-white p-2 shadow-[0_18px_40px_-20px_rgb(11_37_69/0.6)]">
          <HeroSearch lang={p.lang} action={p.searchHref} />
        </div>
      </div>
    </section>
  );
}
