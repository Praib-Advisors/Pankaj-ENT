import { CardPic, isWeakImage } from "@/components/site/card-pic";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getSpecialities, getPublishedTreatments } from "@/lib/server/content";
import { PageBanner, SectionHeading } from "@/components/site/blocks";
import { Icon, DISC_TONES } from "@/components/ui/icon";
import { SymptomFinder } from "@/components/features/symptom-finder";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/specialities/", title: lang === "hi" ? "विभाग एवं सेवाएँ" : "ENT Departments & Services", description: "All ENT departments and services at Pankaj ENT Hospital, Lucknow: ear, hearing and balance; nose and sinus; throat, voice and speech; head and neck." });
}

export default async function Specialities({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [specs, trs] = await Promise.all([getSpecialities(db), getPublishedTreatments(db)]);
  const kinds = { treatment: L("Treatment", "उपचार"), clinic: L("Clinic", "क्लिनिक"), diagnostic: L("Diagnostic", "जाँच") };
  return (
    <>
      <PageBanner {...pageBanner("specialities", lang, s.hospital)} title={t.nav.allSpecialities} subtitle={L("Services grouped the way patients look for care.", "सेवाएँ उसी क्रम में जैसे मरीज़ देखभाल खोजते हैं।")} image="/media/surgical-team-crop.webp" imageAlt={L("The surgical team of Pankaj ENT Hospital in the operation theatre", "ऑपरेशन थिएटर में पंकज ईएनटी अस्पताल की सर्जिकल टीम")} imagePosition="60% 40%" imageFade="short" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.specialities }]} />
      <nav aria-label={L("Departments", "विभाग")} className="container-x mt-10 flex flex-wrap justify-center gap-2">
        {specs.map((sp) => <a key={sp.slug} href={`#${sp.slug}`} className="rounded-[8px] border border-lavender-2 bg-white px-4 py-2 text-[14.5px] font-medium text-navy hover:border-navy">{pick(sp, "name", lang)}</a>)}
      </nav>
      {specs.map((sp, i) => {
        const tone = DISC_TONES[i % DISC_TONES.length]!;
        const items = trs.filter((x) => x.speciality_id === sp.id);
        return (
          <section key={sp.slug} id={sp.slug} className="container-x mt-16 scroll-mt-28" aria-labelledby={`h-${sp.slug}`}>
            <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
              {/* On desktop the department panel stays pinned while its own service cards scroll past; it releases at the section's end. */}
              <div className="reveal lg:sticky lg:top-[110px] lg:self-start">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[16px]"><CardPic src={sp.image} icon={sp.icon} sizes="(min-width:1024px) 360px, 100vw" /></div>
                <div className="mt-5 flex items-center gap-4"><span className="icon-disc" style={{ background: tone.bg, color: tone.fg }}><Icon name={sp.icon} className="size-7" /></span><h2 id={`h-${sp.slug}`} className="text-[26px] font-semibold text-ink">{pick(sp, "name", lang)}</h2></div>
                <p className="mt-3 text-[15.5px] leading-7">{pick(sp, "summary", lang)}</p>
                <Link href={h(`/specialities/${sp.slug}/`)} className="mt-4 inline-flex items-center gap-2 font-semibold text-blue-1 hover:text-navy">{L("View department page", "विभाग पृष्ठ देखें")}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
              <ul className="grid gap-4 md:grid-cols-2">
                {items.map((x) => (
                  <li key={x.slug} className="reveal">
                    <Link href={h(`/${x.slug}/`)} className="group flex h-full flex-col overflow-hidden rounded-[14px] bg-white shadow-sm transition-shadow hover:shadow-[var(--shadow-card)]">
                      <div className="relative aspect-[16/8] overflow-hidden"><CardPic src={x.card_image} icon={x.icon} sizes="(min-width:1024px) 420px, 100vw" className="transition-transform duration-500 group-hover:scale-105" />{x.image_is_representative === 1 && !isWeakImage(x.card_image) && <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">{t.common.representative}</span>}</div>
                      <div className="flex flex-1 flex-col p-5">
                        <span className="text-[12px] font-semibold uppercase tracking-wide text-teal-strong">{kinds[x.kind]}</span>
                        <h3 className="mt-1 text-[19px] font-semibold text-ink group-hover:text-navy">{pick(x, "short_title", lang)}</h3>
                        <p className="mt-2 flex-1 text-[14.5px] leading-6">{pick(x, "summary", lang)}</p>
                        <span className="mt-4 inline-flex items-center gap-2 text-[14.5px] font-medium text-blue-1">{t.cta.learnMore}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        );
      })}
      <section className="container-x mt-20">
        <div className="panel bg-white px-5 py-12 shadow-[var(--shadow-card)] md:px-12">
          <SectionHeading eyebrow={t.home.symptomEyebrow} title={t.home.symptomTitle} body={t.home.symptomBody} />
          <div className="mt-10"><SymptomFinder lang={lang} services={Object.fromEntries(trs.map((x) => [x.slug, { title: pick(x, "short_title", lang), href: h(`/${x.slug}/`) }]))} specialities={Object.fromEntries(specs.map((x) => [x.slug, { name: pick(x, "name", lang), href: h(`/specialities/#${x.slug}`) }]))} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} /></div>
        </div>
      </section>
    </>
  );
}
