import { OPEN_24X7 } from "@/content/site";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, body, align = "center", light, id }: { eyebrow?: string; title: React.ReactNode; body?: React.ReactNode; align?: "center" | "left"; light?: boolean; id?: string }) {
  return (
    <div className={cn("reveal", align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl")}>
      {/* Section eyebrows are no longer shown (client: remove eyebrow text above headings); the prop is kept for callers. */}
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

export { PageBanner, type Crumb } from "./page-banner";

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

/** Emergency wording with its leading "Open 24×7 – All Days" in bold. Other wording is shown as it is. */
export function Highlight247({ text }: { text: string }) {
  const lead = Object.values(OPEN_24X7).find((x) => text.startsWith(x));
  return lead ? <><strong className="font-semibold text-navy">{lead}</strong>{text.slice(lead.length)}</> : <>{text}</>;
}
