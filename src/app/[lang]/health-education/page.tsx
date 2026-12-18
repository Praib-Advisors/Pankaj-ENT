import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getArticles, getPublishedTreatments, getSpecialities } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { CtaBand } from "@/components/site/page-kit";
import { CONDITIONS } from "@/content/conditions";
import { UNCONFIRMED_PAGE_SLUGS } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/health-education/", title: lang === "hi" ? "स्वास्थ्य शिक्षा" : "Health Education", description: "Patient guides and ENT health information from Pankaj ENT Hospital, Lucknow: hearing, ear, nose and sinus, throat and voice, vertigo." });
}

export default async function HealthEducation({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, hi, L } = await pageCtx(lang);
  const [articles, trs, specs] = await Promise.all([getArticles(db), getPublishedTreatments(db), getSpecialities(db)]);
  const cat: Record<string, string> = { patient_guide: L("Patient guide", "मरीज़ गाइड"), hearing: L("Hearing", "सुनने की"), ear: L("Ear", "कान"), nose_sinus: L("Nose & sinus", "नाक और साइनस"), throat_voice: L("Throat & voice", "गला और आवाज़"), vertigo: L("Vertigo", "वर्टिगो") };
  const [feature, ...rest] = articles;
  const tools = [[t.nav.symptomGuide, "/symptom-guide/", L("Find which department usually evaluates a symptom.", "जानें कि किसी लक्षण को आमतौर पर कौन-सा विभाग देखता है।")], [t.nav.anatomy, "/ent-anatomy/", L("Explore how the ear, nose and throat work.", "जानें कि कान, नाक और गला कैसे काम करते हैं।")], [t.nav.hearingCheck, "/hearing-check/", L("A short questionnaire about everyday hearing.", "रोज़ के सुनने के बारे में छोटी प्रश्नावली।")], [t.nav.faqs, "/faqs/", L("Answers about visits, timings and insurance.", "आने, समय और बीमा के बारे में जवाब।")]] as const;
  return (
    <>
      <PageBanner title={L("Health Library", "हेल्थ लाइब्रेरी")} subtitle={L("Patient guides, condition pages and simple tools to understand ear, nose and throat health.", "कान, नाक और गले की सेहत समझने के लिए मरीज़ गाइड, बीमारियों के पेज और आसान टूल।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Health Library", "हेल्थ लाइब्रेरी") }]} />

      {feature && (
        <section className="container-x mt-10" aria-labelledby="feat-h">
          <h2 id="feat-h" className="sr-only">{L("Featured guide", "चुनी हुई गाइड")}</h2>
          <Link href={h(`/health-education/${feature.slug}/`)} className="group grid overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white md:grid-cols-2">
            <div className="relative aspect-[16/9] bg-lavender md:aspect-auto md:min-h-[300px]">{feature.cover_image ? <Image src={feature.cover_image} alt={photoAlt(feature.cover_image, lang, pick(feature, "title", lang))} fill sizes="(min-width:768px) 600px, 100vw" className="object-cover" /> : <span className="grid size-full place-items-center text-teal-strong"><BookOpen className="size-12" aria-hidden /></span>}</div>
            <div className="flex flex-col justify-center p-6 md:p-10"><span className="text-[12px] font-bold uppercase tracking-[0.08em] text-teal-strong">{cat[feature.category] ?? L("Patient guide", "मरीज़ गाइड")}</span><p className="mt-2 text-[clamp(1.4rem,1.1rem+1vw,2rem)] font-bold leading-tight text-navy group-hover:text-teal-strong">{pick(feature, "title", lang)}</p><p className="mt-3 text-[15.5px] leading-7">{pick(feature, "excerpt", lang)}</p><span className="mt-5 inline-flex items-center gap-2 font-semibold text-teal-strong">{t.cta.readMore}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span></div>
          </Link>
        </section>
      )}

      {rest.length > 0 && (
        <section className="container-x mt-12" aria-labelledby="guides-h">
          <h2 id="guides-h" className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold text-navy">{L("Patient guides", "मरीज़ गाइड")}</h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <li key={a.slug}><Link href={h(`/health-education/${a.slug}/`)} className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white hover:shadow-[var(--shadow-card)]">
                <span className="relative block aspect-[16/9] bg-lavender">{a.cover_image ? <Image src={a.cover_image} alt={photoAlt(a.cover_image, lang, pick(a, "title", lang))} fill sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" className="object-cover" /> : <span className="grid size-full place-items-center text-teal-strong"><BookOpen className="size-10" aria-hidden /></span>}</span>
                <span className="flex flex-1 flex-col p-5"><span className="text-[12px] font-bold uppercase tracking-[0.08em] text-teal-strong">{cat[a.category] ?? L("Patient guide", "मरीज़ गाइड")}</span><span className="mt-1 text-[17px] font-bold text-navy group-hover:text-teal-strong">{pick(a, "title", lang)}</span><span className="mt-2 line-clamp-3 text-[14.5px] leading-6">{pick(a, "excerpt", lang)}</span></span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-14 bg-lavender py-12" aria-labelledby="cond-h">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 id="cond-h" className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold text-navy">{L("Diseases & conditions", "बीमारियाँ और समस्याएँ")}</h2><p className="mt-2 text-[15.5px]">{L("Symptoms, causes, diagnosis and treatment, explained simply.", "लक्षण, कारण, जाँच और इलाज, आसान भाषा में।")}</p></div><Link href={h("/conditions/")} className="btn-pill primary">{L("All conditions", "सभी बीमारियाँ")}<ArrowRight className="size-4" aria-hidden /></Link></div>
          <ul className="mt-6 flex flex-wrap gap-2.5">{CONDITIONS.map((c) => <li key={c.slug}><Link href={h(`/conditions/${c.slug}/`)} className="inline-block rounded-md border border-lavender-2 bg-white px-3.5 py-2 text-[14.5px] font-semibold text-navy hover:border-teal-deep">{hi ? c.nameHi : c.name}</Link></li>)}</ul>
        </div>
      </section>

      <section className="container-x mt-14" aria-labelledby="dept-h">
        <h2 id="dept-h" className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold text-navy">{L("Treatments by department", "विभाग के हिसाब से इलाज")}</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {specs.map((sp) => (
            <div key={sp.id} className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5">
              <Link href={h(`/specialities/${sp.slug}/`)} className="text-[16.5px] font-bold text-navy hover:text-teal-strong">{pick(sp, "name", lang)}</Link>
              <ul className="mt-3 space-y-1.5">{trs.filter((x) => x.speciality_id === sp.id && !UNCONFIRMED_PAGE_SLUGS.has(x.slug)).map((x) => <li key={x.slug}><Link href={h(`/${x.slug}/`)} className="text-[14.5px] text-body hover:text-teal-strong hover:underline">{pick(x, "short_title", lang)}</Link></li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-14" aria-labelledby="tools-h">
        <h2 id="tools-h" className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold text-navy">{L("Helpful tools", "काम के टूल")}</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{tools.map(([label, path, text]) => <li key={path}><Link href={h(path)} className="group flex h-full flex-col rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 hover:shadow-[var(--shadow-card)]"><span className="font-bold text-navy group-hover:text-teal-strong">{label}</span><span className="mt-1.5 text-[14px] leading-6">{text}</span></Link></li>)}</ul>
      </section>
      <CtaBand lang={lang} title={L("Still have questions?", "अब भी कोई सवाल है?")} body={L("Ask the ENT Assistant or book a consultation with the ENT specialist.", "ENT असिस्टेंट से पूछें या ईएनटी विशेषज्ञ से परामर्श बुक करें।")} bookHref={`${h("/book-appointment/")}?from=library`} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
