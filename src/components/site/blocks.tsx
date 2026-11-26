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

/** Inner-page banner (IMCH: rounded image panel, navy overlay, centred title, teal breadcrumb pill). */
export function PageBanner({ title, subtitle, image, crumbs, imageAlt = "" }: { title: string; subtitle?: string; image: string; crumbs: Crumb[]; imageAlt?: string }) {
  return (
    <section className="inset-x-panel relative mt-3 overflow-hidden rounded-[var(--radius-panel)] lg:mt-5" aria-labelledby="page-title">
      <Image src={image} alt={imageAlt} fill priority sizes="(max-width: 767px) 220vw, 100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-navy/35 via-navy/55 to-navy/80 md:bg-gradient-to-r md:from-navy/85 md:via-navy/65 md:to-navy/30" aria-hidden />
      <div className="container-x relative flex min-h-[260px] flex-col items-center justify-center py-14 text-center md:min-h-[340px]">
        <h1 id="page-title" className="text-balance [text-shadow:0_2px_14px_rgb(10_14_50/0.65)] text-[clamp(1.9rem,1.2rem+3vw,3.6rem)] font-semibold leading-tight text-white">{title}</h1>
        {subtitle && <p className="mt-4 max-w-3xl text-[15px] leading-7 text-white [text-shadow:0_1px_10px_rgb(10_14_50/0.75)] md:text-[17px]">{subtitle}</p>}
        <nav aria-label="Breadcrumb" className="mt-6">
          <ol className="flex flex-wrap items-center justify-center gap-1 rounded-full bg-teal-deep/95 px-5 py-2 text-[13.5px] font-medium text-white">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3.5 opacity-80" aria-hidden />}
                {c.href ? <Link href={c.href} className="hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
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
