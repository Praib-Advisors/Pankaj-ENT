import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import { isWeakImage, hasPicture } from "@/components/site/card-pic";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Phone } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getSpecialities, getPublishedTreatments, getDoctors, getFaqDigest } from "@/lib/server/content";
import { FaqSection } from "@/components/site/faq-section";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { ContentShell, Section, Prose, ActionCard, LinkList, CtaBand, FactStrip } from "@/components/site/page-kit";
import { CONDITIONS } from "@/content/conditions";
import { DEPT_PHOTO } from "@/content/centres";
import { UNCONFIRMED_PAGE_SLUGS } from "@/content/site";
import { ENT_PROCEDURES } from "@/content/ent-services";
import { Icon } from "@/components/ui/icon";
import { CONCERNS } from "@/content/symptoms";
import { SPECIALITY_PAGES } from "@/content/pages";
import { getDb } from "@/lib/server/db";
import { pageMetadata, siteUrl, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

type Params = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, slug } = await params;
  const page = SPECIALITY_PAGES[slug];
  if (!page) return { title: "Page not found" };
  const sp = (await getSpecialities(await getDb())).find((x) => x.slug === slug);
  return pageMetadata({ lang, path: `/specialities/${slug}/`, title: lang === "hi" ? page.titleHi : page.seoTitle, description: lang === "hi" ? page.introHi : page.seoDescription, image: sp?.image ?? undefined });
}

/** Department hub pages: Ear / Nose / Throat care and Head & Neck surgery, each listing its services. */
export default async function SpecialityPage({ params }: Params) {
  const { lang, slug } = await params;
  const page = SPECIALITY_PAGES[slug];
  if (!page) notFound();
  const { db, s, t, h, L, hi } = await pageCtx(lang);
  const [specs, trs, doctors] = await Promise.all([getSpecialities(db), getPublishedTreatments(db), getDoctors(db)]);
  const sp = specs.find((x) => x.slug === slug);
  if (!sp) notFound();
  const items = trs.filter((x) => x.speciality_id === sp.id);
  const faqs = await getFaqDigest(db, items.map((x) => x.id));
  const concerns = CONCERNS.filter((c) => c.speciality === slug);
  const doctor = doctors[0];
  const title = hi ? page.titleHi : page.title;
  const base = await siteUrl();

  // Approved hospital photographs only (the seed images for two departments are old-website pictures).
  const photo = DEPT_PHOTO[slug] ?? null;
  const listed = items.filter((x) => !UNCONFIRMED_PAGE_SLUGS.has(x.slug));
  const byKind = (["treatment", "clinic", "diagnostic"] as const).map((k) => ({ k, list: listed.filter((x) => x.kind === k) })).filter((g) => g.list.length);
  const conditions = CONDITIONS.filter((c) => c.speciality === slug);
  const procedures = ENT_PROCEDURES[slug] ?? [];
  const bookHref = h(`/book-appointment/?speciality=${sp.id}&from=department`);
  const groupTitle = { treatment: L("Treatments & procedures", "इलाज और प्रक्रियाएँ"), clinic: L("Specialised clinics", "विशेष क्लिनिक"), diagnostic: L("Tests & diagnostics", "जाँच") };
  const toc = [
    { id: "overview", label: L("Overview", "परिचय") },
    ...(conditions.length || concerns.length ? [{ id: "conditions", label: L("Conditions we evaluate", "जिन समस्याओं की जाँच होती है") }] : []),
    ...byKind.map((g) => ({ id: `svc-${g.k}`, label: groupTitle[g.k] })),
    ...(procedures.length ? [{ id: "more-procedures", label: L("More ENT procedures and care", "और ईएनटी प्रक्रियाएँ और देखभाल") }] : []),
    ...(doctor ? [{ id: "specialist", label: L("Specialist", "विशेषज्ञ") }] : []),
    ...(faqs.length ? [{ id: "faq", label: L("FAQs", "आम सवाल") }] : []),
  ];

  return (
    <>
      <JsonLd data={[breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: t.nav.specialities, path: h("/specialities/") }, { name: title, path: h(`/specialities/${slug}/`) }]), ...(faqs.length ? [faqJsonLd(faqs, lang)] : [])]} />
      <PageBanner title={title} subtitle={hi ? page.introHi : page.intro} image={photo} imageAlt={photo ? photoAlt(photo, lang, title) : ""}
        actions={[{ label: t.cta.book, href: bookHref }, { label: s.hospital.phoneDisplay, href: `tel:${s.hospital.phone}`, icon: <Phone aria-hidden />, tone: "outline" }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.specialities, href: h("/specialities/") }, { label: title }]} />
      <FactStrip items={byKind.map((g) => ({ label: groupTitle[g.k], value: String(g.list.length) })).concat(conditions.length ? [{ label: L("Condition guides", "बीमारी गाइड"), value: String(conditions.length) }] : [])} />

      <ContentShell toc={toc} tocLabel={L("On this page", "इस पेज पर")} rail={<>
        <ActionCard lang={lang} title={L("Request a consultation", "परामर्श का अनुरोध")} body={L("Request an appointment online; reception will contact you to confirm the time.", "ऑनलाइन अपॉइंटमेंट माँगें; समय पक्का करने के लिए रिसेप्शन आपसे संपर्क करेगा।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
        <LinkList title={L("Other departments", "दूसरे विभाग")} links={specs.filter((x) => x.slug !== slug).map((x) => ({ label: pick(x, "name", lang), href: h(`/specialities/${x.slug}/`) }))} />
      </>}>
        <Section id="overview" title={L("Overview", "परिचय")}><Prose paragraphs={[pick(sp, "summary", lang)]} /></Section>

        {(conditions.length > 0 || concerns.length > 0) && (
          <Section id="conditions" title={L("Conditions we evaluate", "जिन समस्याओं की जाँच होती है")}>
            {conditions.length > 0 && <ul className="grid gap-3 sm:grid-cols-2">{conditions.map((c) => <li key={c.slug}><Link href={h(`/conditions/${c.slug}/`)} className="group flex h-full items-start justify-between gap-3 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 hover:shadow-[var(--shadow-card)]"><span><span className="block font-bold text-navy group-hover:text-teal-strong">{hi ? c.nameHi : c.name}</span><span className="mt-1 line-clamp-2 block text-[14px] leading-6">{hi ? c.summaryHi : c.summary}</span></span><ArrowRight className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /></Link></li>)}</ul>}
            {concerns.length > 0 && (
              <div className="mt-5 rounded-[var(--radius-card)] bg-lavender p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-teal-strong">{L("Common symptoms", "आम लक्षण")}</p>
                <ul className="mt-2 flex flex-wrap gap-2">{concerns.map((c) => <li key={c.id} className="rounded-md bg-white px-3 py-1.5 text-[14px] font-medium text-navy">{hi ? c.labelHi : c.label}</li>)}</ul>
                <Link href={h("/symptom-guide/")} className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong hover:underline">{t.nav.symptomGuide}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
            )}
          </Section>
        )}

        {byKind.map((g) => (
          <Section key={g.k} id={`svc-${g.k}`} title={groupTitle[g.k]}>
            <ul className="divide-y divide-lavender-2 overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white">
              {g.list.map((x) => (
                <li key={x.slug}>
                  <Link href={h(`/${x.slug}/`)} className="group flex items-center gap-4 p-4 hover:bg-lavender/50">
                    {hasPicture(x.card_image) && !isWeakImage(x.card_image) ? <span className="relative hidden size-20 shrink-0 overflow-hidden rounded-md bg-lavender sm:block"><Image src={x.card_image!} alt="" fill sizes="80px" className="object-cover" /></span> : <span className="hidden size-12 shrink-0 place-items-center rounded-md bg-lavender text-teal-strong sm:grid"><Icon name={x.icon} className="size-6" /></span>}
                    <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold text-navy group-hover:text-teal-strong">{pick(x, "short_title", lang)}</span><span className="mt-1 line-clamp-2 block text-[14.5px] leading-6">{pick(x, "summary", lang)}</span></span>
                    <ArrowRight className="size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        ))}

        {procedures.length > 0 && (
          <Section id="more-procedures" title={L("More ENT procedures and care", "और ईएनटी प्रक्रियाएँ और देखभाल")} intro={L("The procedures and care our ENT team provides in this department. Your ENT surgeon will advise which is right for you after an examination.", "इस विभाग में हमारी ईएनटी टीम जो प्रक्रियाएँ और देखभाल देती है। आपके लिए कौन-सी सही है, यह ईएनटी सर्जन जाँच के बाद बताएँगे।")}>
            <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {procedures.map((x) => {
                const label = hi ? x.hi : x.en;
                const inner = <><Check className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><span>{label}</span></>;
                return <li key={x.en} className="rounded-[10px] border border-lavender-2 bg-white px-4 py-3 text-[15px] font-medium text-navy">{x.page ? <Link href={h(x.page.includes("#") ? `/${x.page}` : `/${x.page}/`)} className="flex items-start gap-2.5 hover:text-teal-strong">{inner}</Link> : <span className="flex items-start gap-2.5">{inner}</span>}</li>;
              })}
            </ul>
          </Section>
        )}

        {doctor && (
          <Section id="specialist" title={L("Your specialist", "आपके विशेषज्ञ")}>
            <div className="flex flex-col gap-5 rounded-[var(--radius-panel)] border border-lavender-2 bg-white p-5 sm:flex-row sm:items-center">
              <Image src={doctor.photo ?? "/media/dr-pankaj-srivastava.webp"} alt={lang === "hi" ? pick(doctor, "full_name", lang) : (doctor.photo_alt ?? doctor.full_name)} width={112} height={140} className="h-[140px] w-[112px] rounded-md object-cover object-top" />
              <div><p className="text-[19px] font-bold text-navy">{pick(doctor, "full_name", lang)}</p><p className="text-[14.5px] font-semibold text-teal-strong">{doctor.qualifications}</p><p className="mt-1 text-[14.5px]">{pick(doctor, "designation", lang)}</p>
                <div className="mt-3 flex flex-wrap gap-2.5"><Link href={h(`/doctors/${doctor.slug}/`)} className="btn-pill outline !h-10">{t.cta.viewProfile}</Link><Link href={bookHref} className="btn-pill amber !h-10">{t.cta.book}</Link></div></div>
            </div>
          </Section>
        )}
        <FaqSection faqs={faqs} lang={lang} title={L("Frequently asked questions", "आम सवाल")} more={{ href: h("/faqs/"), label: L("All FAQs", "सभी सवाल") }} />
      </ContentShell>
      <CtaBand lang={lang} title={L(`Consult the ${pick(sp, "name", "en")} team`, `${pick(sp, "name", "hi")} टीम से परामर्श लें`)} body={L("Request an appointment; reception will contact you to confirm the time.", "अपॉइंटमेंट माँगें; समय पक्का करने के लिए रिसेप्शन आपसे संपर्क करेगा।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
