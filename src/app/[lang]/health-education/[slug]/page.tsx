import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDb } from "@/lib/server/db";
import { getArticleBySlug, getArticles } from "@/lib/server/content";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { Markdown, markdownToc } from "@/components/site/markdown";
import { ContentShell, ActionCard, LinkList, ReviewNote, CtaBand } from "@/components/site/page-kit";
import { CONDITIONS } from "@/content/conditions";
import { breadcrumbJsonLd, pageMetadata, siteUrl } from "@/lib/seo";

type P = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const a = await getArticleBySlug(await getDb(), slug);
  if (!a) return {};
  return pageMetadata({ lang, path: `/health-education/${a.slug}/`, title: lang === "hi" && a.title_hi ? a.title_hi : (a.seo_title ?? a.title), description: lang === "hi" && a.excerpt_hi ? a.excerpt_hi : (a.seo_description ?? a.excerpt), image: a.cover_image ?? undefined });
}

export default async function Article({ params }: P) {
  const { lang, slug } = await params;
  const { s, db, t, h, hi, L } = await pageCtx(lang);
  const [a, all] = await Promise.all([getArticleBySlug(db, slug), getArticles(db)]);
  if (!a) notFound();
  const base = await siteUrl();
  const title = pick(a, "title", lang);
  const body = (hi && a.body_md_hi) || a.body_md;
  const toc = markdownToc(body);
  const more = all.filter((x) => x.slug !== a.slug).slice(0, 4);
  const related = CONDITIONS.filter((c) => `${a.title} ${a.excerpt}`.toLowerCase().includes(c.name.split(" ")[0]!.toLowerCase())).slice(0, 4);
  const words = body.split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const bookHref = `${h("/book-appointment/")}?from=article&page=${encodeURIComponent(`/health-education/${a.slug}/`)}`;
  return (
    <>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "Article", headline: title, inLanguage: hi ? "hi-IN" : "en-IN", datePublished: a.published_at, dateModified: a.updated_at, author: { "@type": "Organization", name: a.author ?? "Pankaj ENT Hospital" }, publisher: { "@id": `${base}/#hospital` }, ...(a.clinical_reviewer ? { reviewedBy: { "@type": "Person", name: a.clinical_reviewer }, lastReviewed: a.reviewed_at } : {}) },
        breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: L("Health Library", "हेल्थ लाइब्रेरी"), path: h("/health-education/") }, { name: title, path: h(`/health-education/${a.slug}/`) }]),
      ]} />
      <PageBanner compact title={title} subtitle={pick(a, "excerpt", lang)} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Health Library", "हेल्थ लाइब्रेरी"), href: h("/health-education/") }, { label: title }]} />
      <ContentShell toc={toc.length > 2 ? toc : undefined} tocLabel={L("In this article", "इस लेख में")} rail={<>
        <ActionCard lang={lang} title={L("Have a question about your ears, nose or throat?", "कान, नाक या गले को लेकर सवाल है?")} body={L("An ENT consultation gives advice for your situation.", "ईएनटी परामर्श से आपकी स्थिति के हिसाब से सलाह मिलती है।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
        <LinkList title={L("Related conditions", "संबंधित बीमारियाँ")} links={related.map((c) => ({ label: hi ? c.nameHi : c.name, href: h(`/conditions/${c.slug}/`) }))} />
        <LinkList title={L("More from the Health Library", "हेल्थ लाइब्रेरी से और")} links={more.map((x) => ({ label: pick(x, "title", lang), href: h(`/health-education/${x.slug}/`) }))} />
      </>}>
        <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
          <span className="font-semibold text-navy">{hi ? "पंकज ईएनटी अस्पताल" : (a.author ?? "Pankaj ENT Hospital")}</span><span aria-hidden>·</span>
          {a.published_at && <><span>{L("Published", "प्रकाशित")} {a.published_at.slice(0, 10)}</span><span aria-hidden>·</span></>}
          <span>{L(`${minutes} min read`, `${minutes} मिनट में पढ़ें`)}</span>
        </p>
        {a.cover_image && <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-[var(--radius-panel)] bg-lavender"><Image src={a.cover_image} alt={photoAlt(a.cover_image, lang, title)} fill sizes="(min-width:1024px) 820px, 100vw" className="object-cover" /></div>}
        <div className="max-w-[720px]"><Markdown source={body} /></div>
        <div className="mt-10 max-w-[720px]"><ReviewNote lang={lang} reviewer={a.clinical_reviewer} reviewedAt={a.reviewed_at} pending={!a.clinical_reviewer} /></div>
      </ContentShell>
      <CtaBand lang={lang} title={L("Talk to an ENT specialist", "ईएनटी विशेषज्ञ से बात करें")} body={L("Request an appointment; reception will contact you to confirm the time.", "अपॉइंटमेंट माँगें; समय पक्का करने के लिए रिसेप्शन आपसे संपर्क करेगा।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
