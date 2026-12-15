import type { Lang } from "@/i18n/dictionaries";
import { getDict, href } from "@/i18n/dictionaries";
import { PageBanner } from "@/components/site/blocks";
import { LEGAL } from "@/content/legal";
import { pageBanner } from "@/components/site/banner-presets";

export function legalDoc(slug: string) {
  return LEGAL.find((d) => d.slug === slug) ?? null;
}

export function LegalPage({ lang, slug }: { lang: Lang; slug: string }) {
  const d = legalDoc(slug)!;
  const t = getDict(lang);
  const hi = lang === "hi";
  return (
    <>
      <PageBanner {...pageBanner("legal", lang)} image="/media/photo-reception.webp" imageAlt={hi ? "पंकज ईएनटी अस्पताल का रिसेप्शन" : "Reception at Pankaj ENT Hospital"} title={hi ? d.titleHi : d.title} crumbs={[{ label: t.common.breadcrumbHome, href: href(lang, "/") }, { label: hi ? d.titleHi : d.title }]} />
      <article className="container-x mt-12 max-w-3xl">
        <div className="card prose-ent p-6 md:p-10">
          {(hi ? d.sectionsHi : d.sections).map((s, i) => <section key={s.h ?? i}>{s.h && <h2>{s.h}</h2>}{s.p.map((p) => <p key={p}>{p}</p>)}</section>)}
        </div>
      </article>
    </>
  );
}
