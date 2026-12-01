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
 * Designed hero banner (artwork with the text and buttons painted in). Real links are laid over the painted buttons;
 * their boxes are fractions of the artwork. Desktop fills the full width and the full viewport height left below the
 * top bar and navbar (--site-header-h, measured by the header). The artwork is scaled like object-fit: cover but anchored
 * to its left edge, where the text and buttons are, so only photo area is ever cropped and the links stay aligned.
 * A mobile artwork, when supplied, is shown at its own aspect ratio (no cropping); otherwise phones get the coded hero.
 */
export interface BannerArt { src: string; width: number; height: number; links: { label: string; href: string; box: [number, number, number, number] }[] }
export interface HeroBanner { alt: string; desktop: BannerArt; mobile?: BannerArt | null }

function ArtStage({ art, alt, sizes, anchorLeft }: { art: BannerArt; alt: string; sizes: string; anchorLeft: boolean }) {
  const r = art.width / art.height;
  const style = anchorLeft
    ? { width: `max(100cqw, calc(100cqh * ${r}))`, height: `max(100cqh, calc(100cqw / ${r}))`, left: 0, top: "50%", transform: "translateY(-50%)" }
    : { inset: 0 };
  return (
    <div className="absolute" style={style}>
      <Image src={art.src} alt={alt} fill loading="eager" fetchPriority="high" sizes={sizes} className="object-cover" />
      {art.links.map((l) => (
        <a key={l.href} href={l.href} aria-label={l.label} className="absolute rounded-full outline-offset-4 focus-visible:outline-3 focus-visible:outline-teal" style={{ left: `${l.box[0] * 100}%`, top: `${l.box[1] * 100}%`, width: `${l.box[2] * 100}%`, height: `${l.box[3] * 100}%` }} />
      ))}
    </div>
  );
}

export function HomeHero({ eyebrow, title, subtitle, image, alt, cta, cta2, doctorLine, banner }: {
  eyebrow: string | null; title: string; subtitle: string | null; image: string; alt: string;
  cta: { label: string; href: string } | null; cta2: { label: string; href: string } | null;
  doctorLine: { name: string; quals: string } | null; banner?: HeroBanner | null;
}) {
  if (banner) {
    const m = banner.mobile;
    return (
      <section aria-labelledby="hero-title-banner">
        <h1 id="hero-title-banner" className="sr-only max-lg:hidden">{title}</h1>
        <div className="inset-x-panel relative mt-2 hidden overflow-hidden rounded-[var(--radius-panel)] bg-[#e9f1ff] shadow-[var(--shadow-card)] [container-type:size] lg:block"
          style={{ height: "max(440px, calc(100svh - var(--site-header-h, 118px) - 10px))" }}>
          <ArtStage art={banner.desktop} alt={banner.alt} anchorLeft sizes="100vw" />
        </div>
        {m ? (
          <div className="inset-x-panel relative mt-2 overflow-hidden rounded-[var(--radius-panel)] shadow-[var(--shadow-card)] lg:hidden" style={{ aspectRatio: `${m.width} / ${m.height}` }}>
            <ArtStage art={m} alt={banner.alt} anchorLeft={false} sizes="100vw" />
          </div>
        ) : (
          <div className="container-x mt-4 lg:hidden">{coded(false)}</div>
        )}
      </section>
    );
  }
  return <section className="container-x mt-4 lg:mt-5" aria-labelledby="hero-title">{coded(true)}</section>;

  function coded(withH1: boolean) {
    const H = withH1 ? "h1" : "p";
    return (
      <>
      <div className="relative grid overflow-hidden rounded-[var(--radius-panel)] bg-gradient-to-br from-[#f1f6ff] via-[#e9f1ff] to-[#dce8ff] shadow-[var(--shadow-card)] lg:min-h-[470px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)]">
        {/* soft decorative circles, as in the banner design */}
        <span className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-[#cfe0ff]/70" aria-hidden />
        <span className="pointer-events-none absolute -bottom-28 left-1/4 size-64 rounded-full bg-[#d7e6ff]/80" aria-hidden />

        <div className="relative z-10 flex min-w-0 flex-col justify-center px-5 py-8 sm:px-8 lg:py-10 lg:pl-12 lg:pr-6">
          {eyebrow && (
            <p className="inline-flex max-w-full self-start rounded-full bg-gradient-to-r from-[#1b6f64] via-[#2a8f80] to-[#4fb3a3] px-5 py-2.5 text-[clamp(1rem,0.8rem+0.9vw,1.55rem)] font-bold leading-tight text-white shadow-[0_10px_24px_-12px_rgb(15_110_99/0.8)] ring-2 ring-white/70">{eyebrow}</p>
          )}
          <H id="hero-title" role={withH1 ? undefined : "heading"} aria-level={withH1 ? undefined : 1} className="mt-6 text-balance text-[clamp(1.8rem,1.2rem+2.1vw,2.9rem)] font-bold leading-[1.15] text-navy">{title}</H>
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
      </>
    );
  }
}
