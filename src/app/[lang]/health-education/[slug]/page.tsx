import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDb } from "@/lib/server/db";
import { getArticleBySlug } from "@/lib/server/content";
import { PageBanner, Notice, SplitButton, JsonLd } from "@/components/site/blocks";
import { Markdown } from "@/components/site/markdown";
import { pageMetadata, siteUrl } from "@/lib/seo";

type P = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const a = await getArticleBySlug(await getDb(), slug);
  if (!a) return {};
  return pageMetadata({ lang, path: `/health-education/${a.slug}/`, title: a.seo_title ?? a.title, description: a.seo_description ?? a.excerpt, image: a.cover_image ?? undefined });
}

export default async function Article({ params }: P) {
  const { lang, slug } = await params;
  const { db, t, h, L } = await pageCtx(lang);
  const a = await getArticleBySlug(db, slug);
  if (!a) notFound();
  const base = await siteUrl();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: a.title, datePublished: a.published_at, dateModified: a.updated_at, author: { "@type": "Organization", name: a.author ?? "Pankaj ENT Hospital" }, publisher: { "@id": `${base}/#hospital` }, ...(a.clinical_reviewer ? { reviewedBy: { "@type": "Person", name: a.clinical_reviewer }, lastReviewed: a.reviewed_at } : {}) }} />
      <PageBanner title={pick(a, "title", lang)} subtitle={a.excerpt} image={a.cover_image ?? "/media/procedure-room.webp"} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.healthEducation, href: h("/health-education/") }, { label: pick(a, "title", lang) }]} />
      <article className="container-x mt-12 max-w-3xl">
        {lang === "hi" && <Notice className="mb-6">{t.common.hindiNotice}</Notice>}
        {a.cover_image && <div className="relative mb-8 aspect-[16/8] overflow-hidden rounded-[14px]"><Image src={a.cover_image} alt="" fill sizes="768px" className="object-cover" /></div>}
        <p className="mb-6 text-[14px] text-muted">{a.author} · {L("Published", "प्रकाशित")} {a.published_at?.slice(0, 10)} · {a.clinical_reviewer ? `${t.common.reviewedBy} ${a.clinical_reviewer} (${a.reviewed_at?.slice(0, 10)})` : a.category === "patient_guide" ? L("General patient guide (non-clinical)", "सामान्य मरीज़ गाइड (गैर-चिकित्सकीय)") : t.common.reviewPending}</p>
        <div className="card p-6 md:p-10"><Markdown source={a.body_md} /></div>
        <Notice className="mt-6">{t.common.educational}</Notice>
        <div className="mt-8"><SplitButton href={h("/book-appointment/")}>{t.cta.book}</SplitButton></div>
      </article>
    </>
  );
}
