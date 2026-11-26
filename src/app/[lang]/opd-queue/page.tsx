import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner, Notice } from "@/components/site/blocks";
import { OpdBoard } from "@/components/features/opd-board";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/opd-queue/", title: lang === "hi" ? "ओपीडी टोकन कतार" : "OPD Token Queue", description: "Live OPD token board for Pankaj ENT Hospital. Shows token numbers only.", noindex: true });
}

export default async function Queue({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { t, h, L, hi } = await pageCtx(lang);
  return (
    <>
      <PageBanner title={t.nav.opdQueue} subtitle={L("Token numbers only — no personal details are shown.", "केवल टोकन नंबर — कोई निजी विवरण नहीं दिखाया जाता।")} image="/media/waiting-area.webp" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.opdQueue }]} />
      <div className="container-x mt-12 space-y-6">
        <OpdBoard hi={hi} />
        <Notice>{L("Your token number is shown on the Appointment Status page after check-in at reception. Waiting times are not estimated because consultation lengths vary.", "रिसेप्शन पर चेक-इन के बाद आपका टोकन नंबर अपॉइंटमेंट स्थिति पेज पर दिखता है। परामर्श की अवधि अलग-अलग होने से प्रतीक्षा समय का अनुमान नहीं दिखाया जाता।")}</Notice>
      </div>
    </>
  );
}
