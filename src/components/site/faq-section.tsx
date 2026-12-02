import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import type { FaqRow } from "@/lib/server/content";

/** Accordion of FAQs, as on treatment pages. `more` adds a link to the full FAQ page. */
export function FaqSection({ faqs, lang, title, more, className = "mt-12" }: { faqs: FaqRow[]; lang: Lang; title: string; more?: { href: string; label: string }; className?: string }) {
  if (!faqs.length) return null;
  return (
    <section className={className} aria-labelledby="faq-h">
      <h2 id="faq-h" className="text-[24px] font-semibold text-ink">{title}</h2>
      <div className="mt-5 space-y-3">
        {faqs.map((f) => (
          <details key={f.id} className="group rounded-[12px] bg-white shadow-sm open:shadow-[var(--shadow-card)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16px] font-semibold text-ink">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
            <p className="px-5 pb-5 text-[15.5px] leading-7">{pick(f, "answer", lang)}</p>
          </details>
        ))}
      </div>
      {more && <p className="mt-5"><Link href={more.href} className="inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy">{more.label}<ArrowRight className="size-4" aria-hidden /></Link></p>}
    </section>
  );
}
