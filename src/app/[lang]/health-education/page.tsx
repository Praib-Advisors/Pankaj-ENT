import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getArticles, getPublishedTreatments, getSpecialities } from "@/lib/server/content";
import { PageBanner, SectionHeading } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/health-education/", title: lang === "hi" ? "स्वास्थ्य शिक्षा" : "Health Education", description: "Patient guides and ENT health information from Pankaj ENT Hospital, Lucknow: hearing, ear, nose and sinus, throat and voice, vertigo." });
}

export default async function HealthEducation({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const [articles, trs, specs] = await Promise.all([getArticles(db), getPublishedTreatments(db), getSpecialities(db)]);
  const cat: Record<string, string> = { patient_guide: L("Patient guide", "मरीज़ गाइड"), hearing: L("Hearing", "सुनने की"), ear: L("Ear", "कान"), nose_sinus: L("Nose & sinus", "नाक और साइनस"), throat_voice: L("Throat & voice", "गला और आवाज़"), vertigo: L("Vertigo", "वर्टिगो") };
  return (
    <>
      <PageBanner {...pageBanner("education", lang, s.hospital)} title={t.nav.healthEducation} subtitle={L("Clinician-reviewed patient information and practical guides.", "डॉक्टर की जाँची हुई मरीज़ों के लिए जानकारी और काम की गाइड।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.resources }, { label: t.nav.healthEducation }]} />
      <section className="container-x mt-12">
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <Link key={a.slug} href={h(`/health-education/${a.slug}/`)} className="reveal group overflow-hidden rounded-[14px] bg-white shadow-sm hover:shadow-[var(--shadow-card)]">
              <div className="relative aspect-[16/9]">{a.cover_image ? <Image src={a.cover_image} alt={photoAlt(a.cover_image, lang, pick(a, "title", lang))} fill sizes="400px" className="object-cover" /> : <div className="grid size-full place-items-center bg-lavender"><BookOpen className="size-10 text-navy" aria-hidden /></div>}</div>
              <div className="p-5"><span className="text-[12px] font-semibold uppercase tracking-wide text-teal-strong">{cat[a.category]}</span><h2 className="mt-1 text-[19px] font-semibold text-ink group-hover:text-navy">{pick(a, "title", lang)}</h2><p className="mt-2 text-[14.5px] leading-6">{pick(a, "excerpt", lang)}</p><span className="mt-3 inline-flex items-center gap-2 text-[14.5px] font-medium text-blue-1">{t.cta.readMore}<ArrowRight className="size-4" aria-hidden /></span></div>
            </Link>
          ))}
        </div>
      </section>
      <section className="container-x mt-16">
        <SectionHeading eyebrow={L("Condition & treatment explainers", "स्थिति और इलाज जानकारी")} title={L("Learn about ENT conditions by department", "डिपार्टमेंट के हिसाब से ईएनटी जानकारी")} />
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {specs.map((sp) => (
            <div key={sp.id} className="card p-5">
              <h3 className="text-[18px] font-semibold text-navy">{pick(sp, "name", lang)}</h3>
              <ul className="mt-3 space-y-1.5">{trs.filter((x) => x.speciality_id === sp.id).map((x) => <li key={x.slug}><Link href={h(`/${x.slug}/`)} className="text-[15px] text-ink hover:text-blue-1">{pick(x, "short_title", lang)}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-[15px]"><Link href={h("/ent-anatomy/")} className="text-blue-1 underline">{t.nav.anatomy}</Link> · <Link href={h("/symptom-guide/")} className="text-blue-1 underline">{t.nav.symptomGuide}</Link> · <Link href={h("/hearing-check/")} className="text-blue-1 underline">{t.nav.hearingCheck}</Link> · <Link href={h("/faqs/")} className="text-blue-1 underline">{t.nav.faqs}</Link></p>
      </section>
    </>
  );
}
