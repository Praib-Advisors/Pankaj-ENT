import type { Metadata } from "next";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getPublishedTreatments, getSpecialities } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { SymptomFinder } from "@/components/features/symptom-finder";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/symptom-guide/", title: lang === "hi" ? "लक्षण गाइड" : "ENT Symptom Guide", description: "Find which ENT department usually evaluates your concern. A navigation aid only — not a diagnosis." });
}

export default async function SymptomGuide({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h } = await pageCtx(lang);
  const [trs, specs] = await Promise.all([getPublishedTreatments(db), getSpecialities(db)]);
  return (
    <>
      <PageBanner {...pageBanner("symptoms", lang, s.hospital)} image="/media/photo-consultation.webp" imageAlt={lang === "hi" ? "कंसल्टेशन रूम में मरीज़ की बात सुनते डॉक्टर" : "A doctor listening to a patient in the consultation room"} title={t.nav.symptomGuide} subtitle={t.home.symptomBody} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.resources }, { label: t.nav.symptomGuide }]} />
      <div className="container-x mt-12">
        <SymptomFinder lang={lang} services={Object.fromEntries(trs.map((x) => [x.slug, { title: pick(x, "short_title", lang), href: h(`/${x.slug}/`) }]))} specialities={Object.fromEntries(specs.map((x) => [x.slug, { name: pick(x, "name", lang), href: h(`/specialities/#${x.slug}`) }]))} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
      </div>
    </>
  );
}
