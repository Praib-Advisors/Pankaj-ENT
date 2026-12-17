import type { Metadata } from "next";
import { photoAlt } from "@/lib/photo-alt";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner } from "@/components/site/blocks";
import { HearingQuestionnaire } from "@/components/features/hearing-questionnaire";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/hearing-check/", title: lang === "hi" ? "सुनने से जुड़े सवाल" : "Hearing Awareness Questionnaire", description: "An educational questionnaire about everyday listening. Not a clinical hearing test; recommends professional audiometry where appropriate." });
}

export default async function HearingCheck({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, t, h, L } = await pageCtx(lang);
  return (
    <>
      <PageBanner {...pageBanner("hearing", lang, s.hospital)} title={t.nav.hearingCheck} subtitle={L("A short self-reflection on everyday listening. Not a hearing test.", "रोज़ के सुनने पर एक छोटी-सी खुद की जाँच। यह सुनने का टेस्ट नहीं है।")} image="/media/audiometry-booth.webp" imageAlt={photoAlt("/media/audiometry-booth.webp", lang, lang === "hi" ? "साउंड-प्रूफ़ ऑडियोमेट्री बूथ" : "Sound-treated audiometry booth")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.resources }, { label: t.nav.hearingCheck }]} />
      <div className="container-x mt-12">
        {s.flags.hearing_questionnaire ? <HearingQuestionnaire lang={lang} /> : <p className="card p-8 text-center">{L("This tool is currently unavailable.", "यह उपकरण अभी उपलब्ध नहीं है।")}</p>}
      </div>
    </>
  );
}
