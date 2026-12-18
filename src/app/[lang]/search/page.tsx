import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner } from "@/components/site/blocks";
import { SearchForm } from "@/components/site/search";
import { groupLabels, searchSite, type SearchGroup } from "@/lib/server/search";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  // Result pages are not indexed (they are thin, query-driven duplicates).
  return { ...(await pageMetadata({ lang, path: "/search/", title: lang === "hi" ? "खोजें" : "Search", description: lang === "hi" ? "पंकज ईएनटी अस्पताल की साइट पर डॉक्टर, इलाज, समस्याएँ और जानकारी खोजें।" : "Search doctors, treatments, conditions and patient information at Pankaj ENT Hospital." })), robots: { index: false, follow: true } };
}

const ORDER: SearchGroup[] = ["specialties", "doctors", "treatments", "diagnostics", "conditions", "articles", "patient"];

export default async function SearchPage({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ q?: string }> }) {
  const { lang } = await params;
  const { q = "" } = await searchParams;
  const { db, t, h, L } = await pageCtx(lang);
  const { query, hits } = await searchSite(db, q, lang);
  const labels = groupLabels(lang);
  const suggestions = [L("Sinus", "साइनस"), L("Hearing test", "सुनने की जाँच"), L("Vertigo", "चक्कर"), L("Tonsils", "टॉन्सिल"), L("Pediatric ENT", "बच्चों की ईएनटी"), L("Ear pain", "कान में दर्द")];
  return (
    <>
      <PageBanner compact title={L("Search", "खोजें")} subtitle={L("Find doctors, treatments, conditions and patient information.", "डॉक्टर, इलाज, समस्याएँ और मरीज़ों की जानकारी खोजें।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Search", "खोजें") }]} />
      <div className="container-x mt-8 max-w-3xl">
        <SearchForm lang={lang} initial={query} action={h("/search/")} />
        <div aria-live="polite" className="mt-8">
          {!query.trim() && (
            <div>
              <p className="text-[15px] font-semibold text-navy">{L("Try searching for", "इन्हें खोजकर देखें")}</p>
              <ul className="mt-3 flex flex-wrap gap-2">{suggestions.map((s) => <li key={s}><Link href={`${h("/search/")}?q=${encodeURIComponent(s)}`} className="rounded-md border border-lavender-2 bg-white px-3 py-1.5 text-[14px] font-medium text-teal-strong hover:bg-lavender">{s}</Link></li>)}</ul>
            </div>
          )}
          {query.trim() && hits.length === 0 && (
            <div className="rounded-[var(--radius-panel)] bg-lavender p-6 text-center">
              <SearchX className="mx-auto size-8 text-teal-strong" aria-hidden />
              <p className="mt-3 text-[17px] font-semibold text-navy">{L(`No results for “${query}”`, `“${query}” के लिए कोई नतीजा नहीं`)}</p>
              <p className="mt-1 text-[15px]">{L("Check the spelling, try a shorter word, or browse the lists below.", "वर्तनी जाँचें, छोटा शब्द आज़माएँ, या नीचे की सूचियाँ देखें।")}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2"><Link href={h("/specialities/")} className="btn-pill outline">{L("All departments", "सभी विभाग")}</Link><Link href={h("/doctors/")} className="btn-pill outline">{L("Our doctors", "हमारे डॉक्टर")}</Link><Link href={h("/contact-us/")} className="btn-pill outline">{L("Contact the hospital", "अस्पताल से संपर्क")}</Link></div>
            </div>
          )}
          {ORDER.map((g) => {
            const list = hits.filter((x) => x.group === g);
            if (!list.length) return null;
            return (
              <section key={g} className="mb-8" aria-labelledby={`sr-${g}`}>
                <h2 id={`sr-${g}`} className="mb-3 text-[18px] font-bold text-navy">{labels[g]} <span className="text-[14px] font-medium text-muted">({list.length})</span></h2>
                <ul className="divide-y divide-lavender-2 rounded-[var(--radius-card)] border border-lavender-2 bg-white">
                  {list.map((x) => (
                    <li key={x.href + x.title}>
                      <Link href={x.href} className="group flex items-start justify-between gap-4 p-4 hover:bg-lavender/60">
                        <span className="min-w-0"><span className="block font-semibold text-navy">{x.title}</span><span className="mt-0.5 block text-[14.5px] leading-6 text-body">{x.description}</span></span>
                        <ArrowRight className="mt-1 size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
