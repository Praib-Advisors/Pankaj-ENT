import Image from "next/image";
import { SplitButton } from "@/components/site/blocks";

/**
 * Home hero, built from the approved banner design: light-blue panel with the hospital-name pill, headline, appointment
 * buttons and director line on the left; the original exterior photograph on the right behind a curved edge. Everything
 * is real text and links (not baked into an image), so it stays clickable, translatable and readable by screen readers.
 * On phones the photograph follows the copy. The photo is the LCP element: loaded eagerly with high priority, and its box
 * is reserved before it loads (no layout shift).
 */
/**
 * Optional designed banner (desktop only). Its buttons are painted into the image, so real links are laid over them;
 * positions are fractions of the 1920×800 artwork. The coded hero below remains for phones/tablets and other languages.
 */
export interface HeroLink { label: string; href: string; box: [number, number, number, number]; arrow?: [number, number, number, number]; animate?: "always" | "hover" }
/** Optional phone/tablet artwork (shown below lg at its own aspect ratio, so nothing is cropped). */
export interface HeroMobileArt { src: string; width: number; height: number; links: HeroLink[] }
export interface HeroBanner { src: string; width: number; height: number; alt: string; links: HeroLink[]; mobile?: HeroMobileArt | null }

const pct = (b: [number, number, number, number]) => ({ left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${b[2] * 100}%`, height: `${b[3] * 100}%` });

/**
 * Clickable areas over the painted buttons. Where the artwork's teal arrow pill position is known, a live copy of the
 * pill is laid exactly over it so the arrow can move: continuously for the primary action, on hover for the other.
 * The animation is switched off for visitors who prefer reduced motion (globals.css).
 */
function LinkOverlays({ links }: { links: HeroLink[] }) {
  return <>{links.map((l) => {
    const [bx, by, bw, bh] = l.box;
    // arrow box relative to the link box
    const a = l.arrow ? ([(l.arrow[0] - bx) / bw, (l.arrow[1] - by) / bh, l.arrow[2] / bw, l.arrow[3] / bh] as [number, number, number, number]) : null;
    return (
      <a key={l.href} href={l.href} aria-label={l.label} style={pct(l.box)}
        className="group absolute rounded-full transition-[box-shadow,background-color] duration-200 hover:bg-white/10 hover:shadow-[0_0_0_3px_rgb(255_255_255/0.95),0_0_0_6px_rgb(49_210_181/0.85),0_12px_28px_-8px_rgb(25_34_115/0.6)] focus-visible:shadow-[0_0_0_3px_rgb(255_255_255/0.95),0_0_0_6px_rgb(49_210_181/0.85)] focus-visible:outline-none">
        {a && (
          <span aria-hidden className="pointer-events-none absolute grid place-items-center overflow-hidden rounded-full border border-[#17a88f] bg-gradient-to-b from-[#45e0c4] to-[#22c3a6]" style={pct(a)}>
            <svg viewBox="0 0 48 24" className={`h-[42%] w-auto ${l.animate === "always" ? "animate-arrow-nudge" : "transition-transform duration-300 group-hover:translate-x-[18%]"}`}>
              <path d="M2 12h40M32 3l10 9-10 9" fill="none" stroke="#0b1530" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </a>
    );
  })}</>;
}

export function HomeHero({ eyebrow, title, subtitle, image, alt, cta, cta2, doctorLine, banner }: {
  eyebrow: string | null; title: string; subtitle: string | null; image: string; alt: string;
  cta: { label: string; href: string } | null; cta2: { label: string; href: string } | null;
  doctorLine: { name: string; quals: string } | null; banner?: HeroBanner | null;
}) {
  const m = banner?.mobile;
  if (banner && m) {
    // Artwork on every screen size: one screen-reader heading, desktop and mobile artwork with clickable button overlays.
    return (
      <section className="container-x mt-4 lg:mt-5" aria-labelledby="hero-title-banner">
        <h1 id="hero-title-banner" className="sr-only">{title}</h1>
        <div className="relative hidden overflow-hidden rounded-[var(--radius-panel)] shadow-[var(--shadow-card)] lg:block" style={{ aspectRatio: `${banner.width} / ${banner.height}` }}>
          <Image src={banner.src} alt={banner.alt} fill loading="eager" fetchPriority="high" sizes="(min-width:1290px) 1242px, calc(100vw - 48px)" className="object-cover" />
          <LinkOverlays links={banner.links} />
        </div>
        <div className="relative mx-auto max-w-[560px] overflow-hidden rounded-[var(--radius-panel)] shadow-[var(--shadow-card)] lg:hidden" style={{ aspectRatio: `${m.width} / ${m.height}` }}>
          <Image src={m.src} alt={banner.alt} fill loading="eager" fetchPriority="high" sizes="(min-width:600px) 560px, calc(100vw - 32px)" className="object-cover" />
          <LinkOverlays links={m.links} />
        </div>
      </section>
    );
  }
  return (
    <section className="container-x mt-4 lg:mt-5" aria-labelledby="hero-title">
      {banner && (
        <div className="relative hidden overflow-hidden rounded-[var(--radius-panel)] shadow-[var(--shadow-card)] lg:block" style={{ aspectRatio: `${banner.width} / ${banner.height}` }}>
          <h1 id="hero-title-banner" className="sr-only">{title}</h1>
          <Image src={banner.src} alt={banner.alt} fill loading="eager" fetchPriority="high" sizes="(min-width:1290px) 1242px, calc(100vw - 48px)" className="object-cover" />
          <LinkOverlays links={banner.links} />
        </div>
      )}
      <div className={banner ? "lg:hidden" : undefined}>
      <div className="relative grid overflow-hidden rounded-[var(--radius-panel)] bg-gradient-to-br from-[#f1f6ff] via-[#e9f1ff] to-[#dce8ff] shadow-[var(--shadow-card)] lg:min-h-[470px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)]">
        {/* soft decorative circles, as in the banner design */}
        <span className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-[#cfe0ff]/70" aria-hidden />
        <span className="pointer-events-none absolute -bottom-28 left-1/4 size-64 rounded-full bg-[#d7e6ff]/80" aria-hidden />

        <div className="relative z-10 flex min-w-0 flex-col justify-center px-5 py-8 sm:px-8 lg:py-10 lg:pl-12 lg:pr-6">
          {eyebrow && (
            <p className="inline-flex max-w-full self-start rounded-full bg-gradient-to-r from-[#1b6f64] via-[#2a8f80] to-[#4fb3a3] px-5 py-2.5 text-[clamp(1rem,0.8rem+0.9vw,1.55rem)] font-bold leading-tight text-white shadow-[0_10px_24px_-12px_rgb(15_110_99/0.8)] ring-2 ring-white/70">{eyebrow}</p>
          )}
          <h1 id="hero-title" className="mt-6 text-balance text-[clamp(1.8rem,1.2rem+2.1vw,2.9rem)] font-bold leading-[1.15] text-navy">{title}</h1>
          <span className="mt-4 block h-[3px] w-24 rounded-full bg-teal" aria-hidden />
          {subtitle && <p className="mt-4 max-w-[540px] text-[15.5px] leading-[1.7] text-body md:text-[16.5px]">{subtitle}</p>}
          <div className="mt-6 flex flex-wrap gap-3 sm:gap-4">
            {cta && <SplitButton href={cta.href}>{cta.label}</SplitButton>}
            {cta2 && <SplitButton href={cta2.href} variant="outline">{cta2.label}</SplitButton>}
          </div>
          {doctorLine && (
            <p className="mt-6 border-l-2 border-navy/70 pl-3 text-[14.5px] leading-snug text-ink">
              <span className="font-semibold">{doctorLine.name}</span><br /><span className="text-body">{doctorLine.quals}</span>
            </p>
          )}
        </div>

        <div className="relative mx-4 mb-4 aspect-[3/2] sm:mx-8 sm:mb-8 lg:m-0 lg:aspect-auto">
          <div className="absolute inset-0 overflow-hidden rounded-[14px] lg:rounded-none lg:[clip-path:url(#hero-wave)]">
          <Image src={image} alt={alt} fill loading="eager" fetchPriority="high" sizes="(min-width:1290px) 640px, (min-width:1024px) 52vw, calc(100vw - 64px)" className="object-cover" style={{ objectPosition: "62% 55%" }} />
          </div>
          {/* curved edge (desktop): the photo is clipped along the curve so the panel gradient shows through, and a blue line follows it */}
          <svg className="pointer-events-none absolute inset-0 hidden size-full lg:block" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
            <defs><clipPath id="hero-wave" clipPathUnits="objectBoundingBox"><path d="M0.075 0C0.03 0.2 0.1 0.38 0.058 0.58C0.03 0.72 0.045 0.87 0.082 1H1V0Z" /></clipPath></defs>
            <path d="M0.075 0C0.03 0.2 0.1 0.38 0.058 0.58C0.03 0.72 0.045 0.87 0.082 1" fill="none" stroke="#5f97ff" strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
      </div>
    </section>
  );
}
