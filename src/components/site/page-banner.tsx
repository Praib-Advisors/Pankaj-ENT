import Image from "@/components/ui/photo";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Crumb { label: string; href?: string }
export interface BannerChip { label: string; icon?: React.ReactNode; href?: string }
export interface BannerAction { label: string; href: string; icon?: React.ReactNode; tone?: "light" | "outline" | "whatsapp" }

// Kept so existing pages compile; the redesigned banner uses one palette for every page.
export type BannerTheme = "navy" | "blue" | "teal" | "indigo" | "plum" | "green";

export interface BannerStyle {
  theme?: BannerTheme;
  eyebrow?: string;
  icon?: React.ReactNode;
  chips?: BannerChip[];
  actions?: BannerAction[];
  /** Shorter banner for tool pages (booking, status, queue), so the form stays close to the top. */
  compact?: boolean;
  /** Legacy artwork slot. The redesigned banners show approved hospital photographs only, so this is not rendered. */
  art?: React.ReactNode;
}

function Anything({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  if (/^https?:/.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  if (/^(tel:|mailto:|#)/.test(href)) return <a href={href} className={className}>{children}</a>;
  return <Link href={href} className={className}>{children}</Link>;
}

/**
 * Inner-page header. A soft blue-grey band with a deep-teal edge: breadcrumb, H1, short intro, the page's own highlights
 * and one amber primary action. When the page has an approved hospital photograph it fills the right side edge to edge
 * (top on phones) and fades into the band. Without a photograph the band is text only: no decorative artwork.
 */
export function PageBanner({ title, subtitle, image, crumbs, imageAlt = "", imagePosition = "50% 50%", imageFade = "normal", caption, chips = [], actions = [], compact }: BannerStyle & { title: string; subtitle?: string; image?: string | null; crumbs: Crumb[]; imageAlt?: string; imagePosition?: string; imageFade?: "normal" | "short"; caption?: string }) {
  return (
    <section className="container-x mt-4 lg:mt-6" aria-labelledby="page-title">
      <div className="relative isolate overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 border-l-[6px] border-l-teal-deep bg-lavender">
        {image && (
          <figure className={cn("relative aspect-[16/10] w-full sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[52%]", compact && "hidden lg:block")}>
            <div className={cn("absolute inset-0 [mask-image:linear-gradient(to_bottom,black_75%,transparent)]", imageFade === "short" ? "lg:[mask-image:linear-gradient(to_right,transparent,black_12%)]" : "lg:[mask-image:linear-gradient(to_right,transparent_3%,black_34%)]")}>
              <Image src={image} alt={imageAlt} fill loading="eager" fetchPriority="high" sizes="(min-width:1240px) 640px, (min-width:1024px) 52vw, 100vw" className="object-cover" style={{ objectPosition: imagePosition }} />
            </div>
            {caption && <figcaption className="absolute bottom-3 right-3 rounded bg-navy/70 px-2 py-0.5 text-[11.5px] text-white">{caption}</figcaption>}
          </figure>
        )}
        <div className={cn("relative px-5 md:px-9", compact ? "py-6 md:py-8" : "py-7 md:py-10", image && (compact ? "lg:min-h-[300px]" : "lg:min-h-[400px]"))}>
          <div className={cn("min-w-0", image && "lg:max-w-[50%]")}>
            <nav aria-label={/[ऀ-ॿ]/.test(crumbs?.[0]?.label ?? "") ? "पेज का रास्ता" : "Breadcrumb"}>
              <ol className="flex flex-wrap items-center gap-1 text-[13px] font-medium text-body">
                {crumbs.map((c, i) => (
                  <li key={i} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                    {c.href ? <Link href={c.href} className="text-teal-strong hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                  </li>
                ))}
              </ol>
            </nav>
            <h1 id="page-title" className={cn("mt-4 text-balance font-bold leading-[1.12] tracking-[-0.01em] text-navy", compact ? "text-[clamp(1.7rem,1.3rem+1.4vw,2.35rem)]" : "text-[clamp(1.9rem,1.3rem+2.1vw,3rem)]")}>{title}</h1>
            {subtitle && <p className="mt-4 max-w-2xl text-[15.5px] leading-7 text-body md:text-[16.5px]">{subtitle}</p>}
            {chips.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {chips.map((c) => {
                  const body = <>{c.icon && <span className="shrink-0 text-teal-strong [&_svg]:size-4" aria-hidden>{c.icon}</span>}{c.label}</>;
                  const cls = "flex items-center gap-2 rounded-md border border-lavender-2 bg-white px-3 py-1.5 text-[13.5px] font-medium text-ink";
                  return <li key={c.label}>{c.href ? <Anything href={c.href} className={cn(cls, "transition-shadow hover:shadow-[var(--shadow-card)]")}>{body}</Anything> : <span className={cls}>{body}</span>}</li>;
                })}
              </ul>
            )}
            {actions.length > 0 && (
              <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
                {actions.map((a, i) => (
                  <Anything key={a.label} href={a.href} className={cn("btn-pill !h-12 [&_svg]:size-4", a.tone === "whatsapp" ? "bg-whatsapp text-white" : a.tone === "outline" || i > 0 ? "outline" : "amber")}>{a.icon}{a.label}</Anything>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
