import type { Lang } from "@/i18n/dictionaries";
import { getDict, href } from "@/i18n/dictionaries";
import { PageBanner, Notice } from "@/components/site/blocks";
import { LEGAL } from "@/content/legal";

export function legalDoc(slug: string) {
  return LEGAL.find((d) => d.slug === slug) ?? null;
}

export function LegalPage({ lang, slug }: { lang: Lang; slug: string }) {
  const d = legalDoc(slug)!;
  const t = getDict(lang);
  const hi = lang === "hi";
  return (
    <>
      <PageBanner title={hi ? d.titleHi : d.title} image="/media/hospital-entrance.webp" crumbs={[{ label: t.common.breadcrumbHome, href: href(lang, "/") }, { label: hi ? d.titleHi : d.title }]} />
      <article className="container-x mt-12 max-w-3xl">
        <Notice tone="warn" className="mb-8">{hi ? "यह मसौदा है और अस्पताल व विधिक सलाहकार की स्वीकृति लंबित है। यह कानूनी सलाह नहीं है।" : "Draft — pending approval by the hospital and legal counsel. Not legal advice."}</Notice>
        {hi && <Notice className="mb-8">{t.common.hindiNotice}</Notice>}
        <div className="card prose-ent p-6 md:p-10">
          {d.sections.map((s) => <section key={s.h}><h2>{s.h}</h2>{s.p.map((p) => <p key={p}>{p}</p>)}</section>)}
        </div>
      </article>
    </>
  );
}
