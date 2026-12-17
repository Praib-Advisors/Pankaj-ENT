import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDb } from "@/lib/server/db";
import { getArticleBySlug } from "@/lib/server/content";
import { PageBanner, SplitButton, JsonLd } from "@/components/site/blocks";
import { Markdown } from "@/components/site/markdown";
import { pageMetadata, siteUrl } from "@/lib/seo";

type P = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const a = await getArticleBySlug(await getDb(), slug);
  if (!a) return {};
  return pageMetadata({ lang, path: `/health-education/${a.slug}/`, title: lang === "hi" && a.title_hi ? a.title_hi : (a.seo_title ?? a.title), description: lang === "hi" && a.excerpt_hi ? a.excerpt_hi : (a.seo_description ?? a.excerpt), image: a.cover_image ?? undefined });
}

export default async function Article({ params }: P) {
  const { lang, slug } = await params;
  const { db, t, h, L } = await pageCtx(lang);
  const a = await getArticleBySlug(db, slug);
  if (!a) notFound();
  const base = await siteUrl();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: pick(a, "title", lang), inLanguage: lang === "hi" ? "hi-IN" : "en-IN", datePublished: a.published_at, dateModified: a.updated_at, author: { "@type": "Organization", name: a.author ?? "Pankaj ENT Hospital" }, publisher: { "@id": `${base}/#hospital` }, ...(a.clinical_reviewer ? { reviewedBy: { "@type": "Person", name: a.clinical_reviewer }, lastReviewed: a.reviewed_at } : {}) }} />
      <PageBanner theme="teal" compact eyebrow={t.nav.healthEducation} title={pick(a, "title", lang)} subtitle={pick(a, "excerpt", lang)} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.healthEducation, href: h("/health-education/") }, { label: pick(a, "title", lang) }]} />
      <article className="container-x mt-12 max-w-3xl">
        {a.cover_image && <div className="relative mb-8 aspect-[16/8] overflow-hidden rounded-[14px]"><Image src={a.cover_image} alt={photoAlt(a.cover_image, lang, pick(a, "title", lang))} fill sizes="768px" className="object-cover" /></div>}
        <p className="mb-6 text-[14px] text-muted">{L(a.author ?? "", "पंकज ईएनटी अस्पताल")} · {L("Published", "प्रकाशित")} {a.published_at?.slice(0, 10)}{a.clinical_reviewer ? ` · ${t.common.reviewedBy} ${a.clinical_reviewer}` : ""}</p>
        <div className="card p-6 md:p-10"><Markdown source={(lang === "hi" && a.body_md_hi) || a.body_md} /></div>
        <div className="mt-8"><SplitButton href={h("/book-appointment/")}>{t.cta.book}</SplitButton></div>
      </article>
    </>
  );
}
