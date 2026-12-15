import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner } from "@/components/site/blocks";
import { OpdBoard } from "@/components/features/opd-board";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/opd-queue/", title: lang === "hi" ? "ओपीडी टोकन कतार" : "OPD Token Queue", description: "Live OPD token board for Pankaj ENT Hospital. Shows token numbers only.", noindex: true });
}

export default async function Queue({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, t, h, L, hi } = await pageCtx(lang);
  return (
    <>
      <PageBanner {...pageBanner("queue", lang, s.hospital)} title={t.nav.opdQueue} subtitle={L("Token numbers only — no personal details are shown.", "सिर्फ़ टोकन नंबर दिखते हैं — कोई निजी जानकारी नहीं।")} image="/media/waiting-area.webp" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.opdQueue }]} />
      <div className="container-x mt-12 space-y-6">
        <OpdBoard hi={hi} />
      </div>
    </>
  );
}
