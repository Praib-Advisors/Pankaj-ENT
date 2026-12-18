import Link from "next/link";
import { ArrowRight, CalendarCheck, Phone, ShieldCheck, ShieldAlert, Siren, MessageCircle } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { AssistantTrigger } from "@/components/site/assistant-trigger";
import type { Lang } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

/**
 * Shared building blocks for the redesigned content pages (treatments, conditions, doctors, articles, patient services):
 * one reading column with a sticky side rail on desktop; on phones the rail's "On this page" list becomes a swipeable chip
 * row at the top and the action card moves below the content.
 */

export interface TocItem { id: string; label: string }

export function ContentShell({ toc, tocLabel, rail, children, className }: { toc?: TocItem[]; tocLabel?: string; rail?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("container-x mt-8 md:mt-12", className)}>
      {toc && toc.length > 2 && (
        <nav aria-label={tocLabel} className="-mx-4 mb-8 overflow-x-auto px-4 scrollbar-none lg:hidden">
          <ul className="flex w-max gap-2">{toc.map((x) => <li key={x.id}><a href={`#${x.id}`} className="block whitespace-nowrap rounded-md border border-lavender-2 bg-white px-3 py-2 text-[13.5px] font-semibold text-navy">{x.label}</a></li>)}</ul>
        </nav>
      )}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
        <div className="min-w-0">{children}</div>
        <aside className="space-y-5 lg:sticky lg:top-[100px] lg:self-start">
          {toc && toc.length > 2 && (
            <nav aria-label={tocLabel} className="hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 lg:block">
              <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-teal-strong">{tocLabel}</p>
              <ul className="space-y-0.5 border-l-2 border-lavender-2">{toc.map((x) => <li key={x.id}><a href={`#${x.id}`} className="-ml-[2px] block border-l-2 border-transparent py-1.5 pl-3 text-[14px] text-body hover:border-teal-deep hover:text-navy">{x.label}</a></li>)}</ul>
            </nav>
          )}
          {rail}
        </aside>
      </div>
    </div>
  );
}

/** A content section: anchor target, numbered-free H2 with a short teal rule, consistent spacing. */
export function Section({ id, title, children, intro, tone }: { id: string; title: string; children?: React.ReactNode; intro?: React.ReactNode; tone?: "plain" | "tint" | "alert" }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={cn("scroll-mt-32 [&+&]:mt-12", tone === "tint" && "rounded-[var(--radius-panel)] bg-lavender p-5 md:p-7", tone === "alert" && "rounded-[var(--radius-panel)] border border-[#f1c2c2] bg-[#fff6f6] p-5 md:p-7")}>
      <h2 id={`${id}-h`} className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold leading-tight text-navy">{title}</h2>
      <span className={cn("mt-3 block h-[3px] w-12 rounded-full", tone === "alert" ? "bg-alert" : "bg-teal-deep")} aria-hidden />
      {intro && <div className="mt-4 text-[16px] leading-7">{intro}</div>}
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
}

export function Prose({ paragraphs }: { paragraphs: string[] }) {
  return <div className="space-y-4 text-[16.5px] leading-[1.8] text-ink/90">{paragraphs.map((p) => <p key={p}>{p}</p>)}</div>;
}

/** Plain readable bullet list with teal markers (one column on phones, two on wide screens when `cols`). */
export function Bullets({ items, cols, tone = "teal" }: { items: string[]; cols?: boolean; tone?: "teal" | "alert" }) {
  return (
    <ul className={cn("grid gap-x-8 gap-y-3 text-[15.5px] leading-7", cols && "md:grid-cols-2")}>
      {items.map((x) => <li key={x} className="flex gap-3"><span className={cn("mt-[11px] size-2 shrink-0 rounded-full", tone === "alert" ? "bg-alert" : "bg-teal-deep")} aria-hidden /><span>{x}</span></li>)}
    </ul>
  );
}

/** Side-rail card with the page's actions: amber Book, call, WhatsApp and the ENT Assistant. */
export function ActionCard({ lang, title, body, bookHref, phone, phoneDisplay, whatsappHref }: { lang: Lang; title: string; body: string; bookHref: string; phone: string; phoneDisplay: string; whatsappHref?: string }) {
  const hi = lang === "hi";
  return (
    <div className="overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white">
      <div className="bg-teal-deep px-5 py-4 text-white">
        <p className="text-[17px] font-bold">{title}</p>
        <p className="mt-1 text-[14px] leading-6 text-white/85">{body}</p>
      </div>
      <div className="space-y-2.5 p-4">
        <Link href={bookHref} className="btn-pill amber w-full"><CalendarCheck className="size-4" aria-hidden />{hi ? "अपॉइंटमेंट बुक करें" : "Book Appointment"}</Link>
        <a href={`tel:${phone}`} className="btn-pill outline w-full"><Phone className="size-4" aria-hidden />{phoneDisplay}</a>
        {whatsappHref && <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-pill w-full border border-lavender-2 text-navy hover:bg-lavender"><WhatsAppIcon className="size-4 text-whatsapp" />{hi ? "व्हाट्सऐप पर पूछें" : "Ask on WhatsApp"}</a>}
        <AssistantTrigger className="btn-pill w-full border border-lavender-2 text-navy hover:bg-lavender"><MessageCircle className="size-4 text-teal-strong" aria-hidden />{hi ? "ENT असिस्टेंट से पूछें" : "Ask ENT Assistant"}</AssistantTrigger>
      </div>
    </div>
  );
}

export function LinkList({ title, links }: { title: string; links: { label: string; href: string; meta?: string }[] }) {
  if (!links.length) return null;
  return (
    <nav aria-label={title} className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4">
      <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-teal-strong">{title}</p>
      <ul className="divide-y divide-lavender">{links.map((l) => <li key={l.href + l.label}><Link href={l.href} className="group flex items-center justify-between gap-3 py-2.5 text-[14.5px] font-semibold text-navy hover:text-teal-strong"><span>{l.label}{l.meta && <span className="block text-[12.5px] font-medium text-muted">{l.meta}</span>}</span><ArrowRight className="size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-0.5" aria-hidden /></Link></li>)}</ul>
    </nav>
  );
}

/** Medical review status. Pending content says so plainly; reviewed content names the reviewer and date. */
export function ReviewNote({ lang, reviewer, reviewedAt, pending, sources }: { lang: Lang; reviewer?: string | null; reviewedAt?: string | null; pending?: boolean; sources?: { label: string; url: string }[] }) {
  const hi = lang === "hi";
  return (
    <div className={cn("rounded-[var(--radius-card)] border p-4 text-[14px] leading-6", pending ? "border-[#f2d39a] bg-[#fff8ea] text-[#5c4300]" : "border-lavender-2 bg-white text-body")}>
      <p className="flex items-start gap-2 font-semibold">{pending ? <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> : <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden />}
        {pending
          ? (hi ? "मसौदा — अस्पताल के डॉक्टरों की चिकित्सा समीक्षा बाकी है।" : "Draft — medical review by the hospital's doctors is pending.")
          : reviewer ? `${hi ? "चिकित्सा समीक्षा" : "Medically reviewed by"} ${reviewer}${reviewedAt ? ` · ${reviewedAt.slice(0, 10)}` : ""}` : (hi ? "यह जानकारी केवल समझने के लिए है।" : "This information is for general understanding.")}
      </p>
      <p className="mt-1">{hi ? "यह जानकारी डॉक्टर से परामर्श का विकल्प नहीं है।" : "This information is not a substitute for a consultation with a doctor."}</p>
      {sources && sources.length > 0 && (
        <div className="mt-2">
          <p className="font-semibold">{hi ? "स्रोत" : "Sources"}</p>
          <ul className="mt-1 space-y-0.5">{sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-1 underline-offset-2 hover:text-navy">{s.label}</a></li>)}</ul>
        </div>
      )}
    </div>
  );
}

/** Red-flag box: when to seek urgent care. */
export function UrgentBox({ lang, items, phone, phoneDisplay }: { lang: Lang; items: string[]; phone: string; phoneDisplay: string }) {
  const hi = lang === "hi";
  if (!items.length) return null;
  return (
    <div className="rounded-[var(--radius-panel)] border border-[#f1c2c2] bg-[#fff6f6] p-5" role="note">
      <p className="flex items-center gap-2 text-[16px] font-bold text-alert"><Siren className="size-5" aria-hidden />{hi ? "तुरंत इलाज लें अगर" : "Get urgent care if"}</p>
      <div className="mt-3"><Bullets items={items} tone="alert" /></div>
      <p className="mt-3 text-[14px]">{hi ? "जानलेवा इमरजेंसी में 112 पर कॉल करें। अस्पताल 24×7 खुला है: " : "In a life-threatening emergency call 112. The hospital is open 24×7: "}<a href={`tel:${phone}`} className="font-bold text-navy underline">{phoneDisplay}</a></p>
    </div>
  );
}

/** Closing band shared by content pages. */
export function CtaBand({ lang, title, body, bookHref, phone, phoneDisplay }: { lang: Lang; title: string; body: string; bookHref: string; phone: string; phoneDisplay: string }) {
  const hi = lang === "hi";
  return (
    <section className="mt-16 bg-lavender py-10 md:mt-20 md:py-12" aria-label={title}>
      <div className="container-x flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
        <div className="max-w-2xl"><p className="text-[clamp(1.3rem,1.1rem+0.8vw,1.7rem)] font-bold text-navy">{title}</p><p className="mt-2 text-[15.5px] leading-7">{body}</p></div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href={bookHref} className="btn-pill amber !h-12"><CalendarCheck className="size-4" aria-hidden />{hi ? "अपॉइंटमेंट बुक करें" : "Book Appointment"}</Link>
          <a href={`tel:${phone}`} className="btn-pill outline !h-12"><Phone className="size-4" aria-hidden />{phoneDisplay}</a>
        </div>
      </div>
    </section>
  );
}

/** Small key-facts strip under a page banner. */
export function FactStrip({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  if (!items.length) return null;
  return (
    <div className="container-x mt-4">
      <dl className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white md:grid-cols-4">
        {items.map((x, i) => (
          <div key={x.label} className={cn("p-4", i % 2 === 1 && "border-l border-lavender-2", i >= 2 && "border-t border-lavender-2 md:border-t-0", i >= 1 && "md:border-l")}>
            <dt className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">{x.label}</dt>
            <dd className="mt-1 text-[14.5px] font-semibold leading-6 text-navy">{x.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
