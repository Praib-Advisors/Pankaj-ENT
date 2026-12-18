import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import type { FaqRow } from "@/lib/server/content";

export interface PlainFaq { q: string; a: string }

/** FAQ accordion (native <details>, keyboard accessible). Accepts database FAQs or plain question/answer pairs. */
export function FaqSection({ faqs, lang, title, more, className = "mt-12", id = "faq" }: { faqs: (FaqRow | PlainFaq)[]; lang: Lang; title: string; more?: { href: string; label: string }; className?: string; id?: string }) {
  if (!faqs.length) return null;
  const qa = (f: FaqRow | PlainFaq) => ("q" in f ? f : { q: pick(f, "question", lang), a: pick(f, "answer", lang) });
  return (
    <section id={id} className={`scroll-mt-32 ${className}`} aria-labelledby="faq-h">
      <h2 id="faq-h" className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold leading-tight text-navy">{title}</h2>
      <span className="mt-3 block h-[3px] w-12 rounded-full bg-teal-deep" aria-hidden />
      <div className="mt-5 divide-y divide-lavender-2 rounded-[var(--radius-card)] border border-lavender-2 bg-white">
        {faqs.map((f, i) => {
          const { q, a } = qa(f);
          return (
            <details key={"id" in f ? f.id : i} className="group">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-4 py-4 text-[16px] font-bold leading-snug text-navy marker:hidden md:px-5 [&::-webkit-details-marker]:hidden">
                {q}<Plus className="mt-0.5 size-5 shrink-0 text-teal-strong transition-transform group-open:rotate-45" aria-hidden />
              </summary>
              <p className="px-4 pb-5 text-[15.5px] leading-7 md:px-5">{a}</p>
            </details>
          );
        })}
      </div>
      {more && <p className="mt-4"><Link href={more.href} className="inline-flex items-center gap-2 font-semibold text-teal-strong hover:text-navy">{more.label}<ArrowRight className="size-4" aria-hidden /></Link></p>}
    </section>
  );
}
