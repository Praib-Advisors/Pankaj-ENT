import type { Metadata } from "next";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getPublishedTreatments } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { AnatomyExplorer } from "@/components/features/anatomy-explorer";
import { REGIONS } from "@/content/anatomy";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/ent-anatomy/", title: lang === "hi" ? "ईएनटी शरीर रचना" : "ENT Anatomy Explorer", description: "Interactive educational guide to the ear, nose and throat, with related conditions and services at Pankaj ENT Hospital." });
}

export default async function Anatomy({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, t, h, L, hi } = await pageCtx(lang);
  const trs = await getPublishedTreatments(db);
  return (
    <>
      <PageBanner title={t.nav.anatomy} subtitle={L("Explore how the ear, nose and throat work — for education only.", "कान, नाक और गला कैसे काम करते हैं — केवल शैक्षिक उद्देश्य हेतु।")} image="/media/procedure-room.webp" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.resources }, { label: t.nav.anatomy }]} />
      <div className="container-x mt-12"><AnatomyExplorer lang={lang} services={Object.fromEntries(trs.map((x) => [x.slug, { title: pick(x, "short_title", lang), href: h(`/${x.slug}/`) }]))} /></div>
      <section className="container-x mt-16" aria-labelledby="txt-alt">
        <h2 id="txt-alt" className="text-[24px] font-semibold text-ink">{L("Text version", "पाठ संस्करण")}</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {(["ear", "nose", "throat"] as const).map((o) => (
            <div key={o} className="card p-5">
              <h3 className="text-[19px] font-semibold capitalize text-navy">{hi ? { ear: "कान", nose: "नाक", throat: "गला" }[o] : o}</h3>
              <dl className="mt-3 space-y-3 text-[14.5px] leading-6">{REGIONS.filter((r) => r.organ === o).map((r) => <div key={r.id}><dt className="font-semibold text-ink">{hi ? r.nameHi : r.name}</dt><dd>{hi ? r.textHi : r.text}</dd></div>)}</dl>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
