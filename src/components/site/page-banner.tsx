import Image from "@/components/ui/photo";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Crumb { label: string; href?: string }
export interface BannerChip { label: string; icon?: React.ReactNode; href?: string }
export interface BannerAction { label: string; href: string; icon?: React.ReactNode; tone?: "light" | "outline" | "whatsapp" }

const THEMES = {
  navy: { bg: "from-[#eaeeff] via-[#f6f7ff] to-[#e6ebff]", bar: "bg-[#3441b8]", ink: "text-[#3441b8]", solid: "bg-[#3441b8]" },
  blue: { bg: "from-[#e4f2ff] via-[#f5fbff] to-[#e2efff]", bar: "bg-[#1a74c4]", ink: "text-[#13609f]", solid: "bg-[#13609f]" },
  teal: { bg: "from-[#e0f7f3] via-[#f5fdfb] to-[#e1f4f6]", bar: "bg-[#17b3a6]", ink: "text-[#0b756c]", solid: "bg-[#0b756c]" },
  indigo: { bg: "from-[#eeebff] via-[#f9f8ff] to-[#e9edff]", bar: "bg-[#6a5fd0]", ink: "text-[#4c43ad]", solid: "bg-[#4c43ad]" },
  plum: { bg: "from-[#f8eafb] via-[#fdf8fe] to-[#efeafd]", bar: "bg-[#a152bd]", ink: "text-[#7a3595]", solid: "bg-[#7a3595]" },
  green: { bg: "from-[#fff1de] via-[#fffdf9] to-[#e3f5e9]", bar: "bg-[#f7941d]", ink: "text-[#1f7a3a]", solid: "bg-[#1f7a3a]" },
} as const;
export type BannerTheme = keyof typeof THEMES;

export interface BannerStyle {
  theme?: BannerTheme;
  eyebrow?: string;
  icon?: React.ReactNode;
  chips?: BannerChip[];
  actions?: BannerAction[];
  /** Shorter banner for tool pages (booking, status, queue), so the form stays close to the top. */
  compact?: boolean;
  /** Custom artwork shown in place of a photograph. */
  art?: React.ReactNode;
}

const ACTION_TONES = {
  light: "primary",
  outline: "outline",
  whatsapp: "bg-whatsapp text-white hover:-translate-y-0.5",
};

function Anything({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  if (/^https?:/.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  if (/^(tel:|mailto:|#)/.test(href)) return <a href={href} className={className}>{children}</a>;
  return <Link href={href} className={className}>{children}</Link>;
}

/**
 * Inner-page banner: a soft tinted panel per section with the page's own highlights and actions. The photograph is not
 * framed: it fills the right side edge to edge (the top on phones) and fades into the panel. The text is real HTML, so
 * each language shows only its own wording.
 */
export function PageBanner({ title, subtitle, image, crumbs, imageAlt = "", imagePosition = "50% 50%", imageFade = "normal", caption, theme = "navy", eyebrow, icon, chips = [], actions = [], compact, art }: BannerStyle & { title: string; subtitle?: string; image?: string | null; crumbs: Crumb[]; imageAlt?: string; imagePosition?: string; imageFade?: "normal" | "short"; caption?: string }) {
  const tone = THEMES[theme];
  const hasSide = Boolean(!image && (art || icon));
  return (
    <section className="container-x mt-4 lg:mt-6" aria-labelledby="page-title">
      <div className={cn("relative isolate overflow-hidden rounded-[var(--radius-panel)] bg-gradient-to-br shadow-[var(--shadow-card)]", tone.bg)}>
        <span className={cn("pointer-events-none absolute -bottom-32 -left-24 -z-10 size-80 rounded-full opacity-[0.09]", tone.bar)} aria-hidden />
        <span className={cn("pointer-events-none absolute -top-28 left-[34%] -z-10 size-64 rounded-full opacity-[0.07]", tone.bar)} aria-hidden />
        {image && (
          <figure className={cn("relative aspect-[16/10] w-full sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[55%]", compact && "hidden lg:block")}>
            <div className={cn("absolute inset-0 [mask-image:linear-gradient(to_bottom,black_72%,transparent)]", imageFade === "short" ? "lg:[mask-image:linear-gradient(to_right,transparent,black_12%)]" : "lg:[mask-image:linear-gradient(to_right,transparent_4%,black_36%)]")}>
              <Image src={image} alt={imageAlt} fill loading="eager" fetchPriority="high" sizes="(min-width:1290px) 690px, (min-width:1024px) 55vw, 100vw" className="object-cover" style={{ objectPosition: imagePosition }} />
            </div>
            {caption && <figcaption className="absolute bottom-3 right-3 rounded bg-black/60 px-2 py-0.5 text-[11.5px] text-white">{caption}</figcaption>}
          </figure>
        )}
        <div className={cn("relative grid items-center gap-8 px-5 md:px-9", compact ? "py-6 md:py-8" : "py-7 md:py-10", image && (compact ? "lg:min-h-[330px]" : "lg:min-h-[440px]"), hasSide && "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12")}>
          <div className={cn("min-w-0", image && "lg:max-w-[50%]")}>
            <nav aria-label={/[\u0900-\u097F]/.test(crumbs?.[0]?.label ?? "") ? "पेज का रास्ता" : "Breadcrumb"}>
              <ol className="flex flex-wrap items-center gap-1 text-[13px] font-medium text-body">
                {crumbs.map((c, i) => (
                  <li key={i} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                    {c.href ? <Link href={c.href} className={cn("hover:underline", tone.ink)}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                  </li>
                ))}
              </ol>
            </nav>
            {false && eyebrow && (
              <p className={cn("inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-[13px] font-semibold shadow-sm", tone.ink, compact ? "mt-4" : "mt-6")}>
                {icon && <span className={cn("grid size-7 place-items-center rounded-full text-white [&_svg]:size-4", tone.solid)} aria-hidden>{icon}</span>}
                <span className={cn(!icon && "pl-2.5")}>{eyebrow}</span>
              </p>
            )}
            <h1 id="page-title" className={cn("mt-4 text-balance font-semibold leading-[1.14] text-ink", compact ? "text-[clamp(1.7rem,1.3rem+1.4vw,2.4rem)]" : "text-[clamp(1.9rem,1.3rem+2.1vw,3.05rem)]")}>{title}</h1>
            <span className={cn("mt-4 block h-1 w-16 rounded-full", tone.bar)} aria-hidden />
            {subtitle && <p className="mt-4 max-w-2xl text-[15.5px] leading-7 text-body md:text-[16.5px]">{subtitle}</p>}
            {chips.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {chips.map((c) => {
                  const body = <>{c.icon && <span className={cn("shrink-0 [&_svg]:size-4", tone.ink)} aria-hidden>{c.icon}</span>}{c.label}</>;
                  const cls = "flex items-center gap-2 rounded-full border border-white bg-white/85 px-3.5 py-1.5 text-[13.5px] font-medium text-ink shadow-sm";
                  return <li key={c.label}>{c.href ? <Anything href={c.href} className={cn(cls, "transition-shadow hover:shadow-[var(--shadow-card)]")}>{body}</Anything> : <span className={cls}>{body}</span>}</li>;
                })}
              </ul>
            )}
            {actions.length > 0 && (
              <div className="mt-7 flex flex-wrap gap-3">
                {actions.map((a) => <Anything key={a.label} href={a.href} className={cn("btn-pill [&_svg]:size-4", ACTION_TONES[a.tone ?? "light"])}>{a.icon}{a.label}</Anything>)}
              </div>
            )}
          </div>
          {image ? null : art ? (
            <div className="min-w-0">{art}</div>
          ) : icon ? (
            <div className="relative mx-auto hidden aspect-square w-[250px] place-items-center lg:grid" aria-hidden>
              <span className={cn("absolute inset-0 rounded-full opacity-10", tone.bar)} />
              <span className="absolute inset-7 rounded-full bg-white/70" />
              <span className="absolute inset-0 animate-orbit">{[0, 120, 240].map((d) => <span key={d} className={cn("absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 size-3 rounded-full", tone.bar)} style={{ transform: `rotate(${d}deg) translate(125px)` }} />)}</span>
              <span className={cn("relative grid size-32 place-items-center rounded-full bg-white shadow-[var(--shadow-card)] [&_svg]:size-14", tone.ink)}>{icon}</span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
