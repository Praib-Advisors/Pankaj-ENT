import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronRight, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, body, align = "center", light, id }: { eyebrow?: string; title: React.ReactNode; body?: React.ReactNode; align?: "center" | "left"; light?: boolean; id?: string }) {
  return (
    <div className={cn("reveal", align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl")}>
      {eyebrow && <span className={cn("eyebrow", light && "eyebrow-light")}>{eyebrow}</span>}
      <h2 id={id} className={cn("h-section text-balance", light && "!text-white")}>{title}</h2>
      {body && <p className={cn("lead mt-4", light && "!text-white/85")}>{body}</p>}
    </div>
  );
}

export function SplitButton({ href, children, variant = "primary", external }: { href: string; children: React.ReactNode; variant?: "primary" | "outline" | "light"; external?: boolean }) {
  const content = (<><span className="lbl">{children}</span><span className="arr" aria-hidden><ArrowRight className="size-4" /></span></>);
  return external
    ? <a href={href} className={cn("btn-split", variant)} target="_blank" rel="noopener noreferrer">{content}</a>
    : <Link href={href} className={cn("btn-split", variant)}>{content}</Link>;
}

export interface Crumb { label: string; href?: string }

/**
 * Inner-page banner: copy on the left, the hospital photograph on the right, inside the content grid (no full-bleed
 * image). On phones the photograph sits below the copy. Pages without a dedicated photograph get a text-only banner
 * rather than repeating a photo used elsewhere on the page.
 */
export function PageBanner({ title, subtitle, image, crumbs, imageAlt = "", imagePosition = "50% 50%" }: { title: string; subtitle?: string; image?: string | null; crumbs: Crumb[]; imageAlt?: string; imagePosition?: string }) {
  return (
    <section className="container-x mt-4 lg:mt-6" aria-labelledby="page-title">
      <div className={cn("grid items-center gap-6 overflow-hidden rounded-[var(--radius-panel)] bg-white p-4 shadow-[var(--shadow-card)] sm:p-5 md:p-6", image && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-10")}>
        <div className={cn("min-w-0 px-1 py-2 md:px-4", image ? "lg:py-6" : "py-6 md:py-10")}>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-[13.5px] font-medium text-teal-strong">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3.5 text-body" aria-hidden />}
                  {c.href ? <Link href={c.href} className="hover:underline">{c.label}</Link> : <span aria-current="page" className="text-body">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <h1 id="page-title" className="mt-3 text-balance text-[clamp(1.8rem,1.3rem+2vw,3rem)] font-semibold leading-[1.15] text-ink">{title}</h1>
          {subtitle && <p className="mt-4 max-w-2xl text-[15.5px] leading-7 text-body md:text-[17px]">{subtitle}</p>}
        </div>
        {image && (
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[12px] bg-lavender">
            <Image src={image} alt={imageAlt} fill loading="eager" fetchPriority="high" sizes="(min-width:1290px) 640px, (min-width:1024px) 52vw, calc(100vw - 72px)" className="object-cover" style={{ objectPosition: imagePosition }} />
          </div>
        )}
      </div>
    </section>
  );
}

export function Notice({ children, tone = "info", className }: { children: React.ReactNode; tone?: "info" | "warn"; className?: string }) {
  return (
    <div role="note" className={cn("flex gap-3 rounded-[10px] border p-4 text-[14.5px] leading-6", tone === "info" ? "border-lavender-2 bg-white text-body" : "border-[#f2d39a] bg-[#fff8ea] text-[#6b4a00]", className)}>
      <Info className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function ArrowLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy", className)}>
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
