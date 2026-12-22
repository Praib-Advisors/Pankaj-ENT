import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, Phone, Stethoscope, ArrowRight } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDoctors, getPublishedTreatments, getSpecialities } from "@/lib/server/content";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { ContentShell, Section, Prose, Bullets, ActionCard, LinkList, MedicalNote, UrgentBox, CtaBand, FactStrip } from "@/components/site/page-kit";
import { FaqSection } from "@/components/site/faq-section";
import { CONDITIONS, conditionBySlug } from "@/content/conditions";
import { UNCONFIRMED_PAGE_SLUGS } from "@/content/site";
import { breadcrumbJsonLd, pageMetadata, siteUrl } from "@/lib/seo";

type P = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const c = conditionBySlug(slug);
  if (!c) return { title: "Page not found" };
  const hi = lang === "hi";
  // Draft medical content is not indexed until a doctor approves it.
  return pageMetadata({ lang, path: `/conditions/${c.slug}/`, title: hi ? `${c.nameHi}: लक्षण, कारण और इलाज` : `${c.name}: Symptoms, Causes & Treatment`, description: hi ? c.summaryHi : c.summary, noindex: !c.approved });
}

export default async function ConditionPage({ params }: P) {
  const { lang, slug } = await params;
  const c = conditionBySlug(slug);
  if (!c) notFound();
  const { s, db, t, h, hi, L } = await pageCtx(lang);
  const [treatments, specialities, doctors] = await Promise.all([getPublishedTreatments(db), getSpecialities(db), getDoctors(db)]);
  const sp = specialities.find((x) => x.slug === c.speciality);
  const services = c.services.filter((x) => !UNCONFIRMED_PAGE_SLUGS.has(x)).map((x) => treatments.find((tr) => tr.slug === x)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const doctor = doctors[0];
  const name = hi ? c.nameHi : c.name;
  const base = await siteUrl();
  const bookHref = `${h("/book-appointment/")}?from=condition&page=${encodeURIComponent(`/conditions/${c.slug}/`)}`;
  const pick2 = (en: string[], hiList: string[]) => (hi ? hiList : en);
  const toc = [
    { id: "overview", label: L("Overview", "परिचय") },
    ...(c.types?.length ? [{ id: "types", label: L("Types", "प्रकार") }] : []),
    { id: "symptoms", label: L("Symptoms", "लक्षण") },
    { id: "causes", label: L("Causes", "कारण") },
    { id: "diagnosis", label: L("Diagnosis", "जाँच") },
    { id: "treatment", label: L("Treatment", "इलाज") },
    ...(c.recovery?.length ? [{ id: "recovery", label: L("Recovery and aftercare", "ठीक होना और देखभाल") }] : []),
    { id: "when", label: L("When to see a doctor", "डॉक्टर को कब दिखाएँ") },
    ...(services.length ? [{ id: "care", label: L("Care at Pankaj ENT", "पंकज ईएनटी में देखभाल") }] : []),
    { id: "faq", label: L("FAQs", "आम सवाल") },
  ];
  const others = CONDITIONS.filter((x) => x.slug !== c.slug && x.speciality === c.speciality).slice(0, 5);

  return (
    <>
      <JsonLd data={[
        breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: L("Diseases & Conditions", "बीमारियाँ और समस्याएँ"), path: h("/conditions/") }, { name, path: h(`/conditions/${c.slug}/`) }]),
        { "@context": "https://schema.org", "@type": "MedicalWebPage", name, url: `${base}${h(`/conditions/${c.slug}/`)}`, inLanguage: hi ? "hi-IN" : "en-IN", about: { "@type": "MedicalCondition", name: c.name, alternateName: c.aka }, ...(c.approved && c.reviewedAt ? { lastReviewed: c.reviewedAt } : {}), publisher: { "@id": `${base}/#hospital` } },
      ]} />
      <PageBanner title={name} subtitle={hi ? c.summaryHi : c.summary}
        actions={[{ label: t.cta.book, href: bookHref, icon: <CalendarCheck aria-hidden /> }, { label: s.hospital.phoneDisplay, href: `tel:${s.hospital.phone}`, icon: <Phone aria-hidden />, tone: "outline" }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Diseases & Conditions", "बीमारियाँ और समस्याएँ"), href: h("/conditions/") }, { label: name }]} />
      <FactStrip items={[
        { label: L("Also called", "दूसरे नाम"), value: hi ? c.akaHi : c.aka },
        ...(sp ? [{ label: L("Department", "विभाग"), value: <Link href={h(`/specialities/${sp.slug}/`)} className="hover:underline">{pick(sp, "name", lang)}</Link> }] : []),
        { label: L("Tests at the hospital", "अस्पताल में जाँच"), value: services.filter((x) => x.kind !== "treatment").slice(0, 2).map((x) => pick(x, "short_title", lang)).join(", ") || L("ENT examination", "ईएनटी जाँच") },
        { label: L("Medical review", "चिकित्सा समीक्षा"), value: c.approved ? (c.reviewer ?? L("Reviewed", "समीक्षित")) : L("Pending", "बाकी") },
      ]} />

      <ContentShell toc={toc} tocLabel={L("On this page", "इस पेज पर")} rail={<>
        <ActionCard lang={lang} title={L("Concerned about your symptoms?", "लक्षणों को लेकर चिंता है?")} body={L("An ENT examination is the best way to find the cause.", "कारण जानने का सबसे अच्छा तरीका ईएनटी जाँच है।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
        <LinkList title={L("Related services", "संबंधित सेवाएँ")} links={services.map((x) => ({ label: pick(x, "short_title", lang), href: h(`/${x.slug}/`) }))} />
        <LinkList title={L("Related conditions", "संबंधित बीमारियाँ")} links={others.map((x) => ({ label: hi ? x.nameHi : x.name, href: h(`/conditions/${x.slug}/`) }))} />
      </>}>
        <Section id="overview" title={L(`About ${c.name}`, `${c.nameHi} क्या है?`)}><Prose paragraphs={pick2(c.what, c.whatHi)} /></Section>
        {c.types?.length ? <Section id="types" title={L("Types", "प्रकार")}><Bullets items={pick2(c.types, c.typesHi ?? c.types)} /></Section> : null}
        <Section id="symptoms" title={L("Symptoms", "लक्षण")}><Bullets items={pick2(c.symptoms, c.symptomsHi)} cols /></Section>
        <Section id="causes" title={L("Causes", "कारण")}><Bullets items={pick2(c.causes, c.causesHi)} cols /></Section>
        <Section id="diagnosis" title={L("How it is diagnosed", "जाँच कैसे होती है")}><Bullets items={pick2(c.diagnosis, c.diagnosisHi)} /></Section>
        <Section id="treatment" title={L("Treatment options", "इलाज के विकल्प")} intro={<p className="text-[14.5px] text-muted">{L("General information. Your doctor will advise what suits you after an examination.", "यह सामान्य जानकारी है। जाँच के बाद डॉक्टर बताएँगे कि आपके लिए क्या सही है।")}</p>}><Bullets items={pick2(c.treatment, c.treatmentHi)} /></Section>
        {c.recovery?.length ? <Section id="recovery" title={L("Recovery and aftercare", "ठीक होना और देखभाल")}><Bullets items={pick2(c.recovery, c.recoveryHi ?? c.recovery)} /></Section> : null}
        <Section id="when" title={L("When to see an ENT doctor", "ईएनटी डॉक्टर को कब दिखाएँ")} tone="tint">
          <Bullets items={pick2(c.seeDoctor, c.seeDoctorHi)} />
          <div className="mt-6"><UrgentBox lang={lang} items={pick2(c.urgent, c.urgentHi)} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} /></div>
        </Section>
        {services.length > 0 && (
          <Section id="care" title={L("Care at Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल में देखभाल")} intro={<p>{L("These services, available at the hospital, are commonly involved in evaluating or treating this condition.", "अस्पताल में उपलब्ध ये सेवाएँ आमतौर पर इस समस्या की जाँच या इलाज में काम आती हैं।")}</p>}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {services.map((x) => (
                <li key={x.slug}><Link href={h(`/${x.slug}/`)} className="group flex h-full items-start justify-between gap-3 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 hover:shadow-[var(--shadow-card)]"><span><span className="block font-bold text-navy group-hover:text-teal-strong">{pick(x, "short_title", lang)}</span><span className="mt-1 line-clamp-2 block text-[14px] leading-6">{pick(x, "summary", lang)}</span></span><ArrowRight className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /></Link></li>
              ))}
            </ul>
            {doctor && (
              <Link href={h(`/doctors/${doctor.slug}/`)} className="mt-4 flex items-center gap-3 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 hover:bg-lavender/50">
                <span className="grid size-10 place-items-center rounded-md bg-lavender text-teal-strong"><Stethoscope className="size-5" aria-hidden /></span>
                <span className="text-[14.5px]"><span className="block text-[12px] font-bold uppercase tracking-wide text-muted">{L("Specialist", "विशेषज्ञ")}</span><span className="font-bold text-navy">{pick(doctor, "full_name", lang)}</span> · {pick(doctor, "designation", lang)}</span>
              </Link>
            )}
          </Section>
        )}
        <FaqSection faqs={c.faqs.map((f) => ({ q: hi ? f.qHi : f.q, a: hi ? f.aHi : f.a }))} lang={lang} title={L("Frequently asked questions", "आम सवाल")} />
        <div className="mt-10"><MedicalNote lang={lang} /></div>
      </ContentShell>
      <CtaBand lang={lang} title={L("Talk to an ENT specialist", "ईएनटी विशेषज्ञ से बात करें")} body={L(`If you have symptoms of ${c.name.toLowerCase()}, request an appointment; reception will contact you to confirm the time.`, `अगर आपको ${c.nameHi} के लक्षण हैं, तो अपॉइंटमेंट माँगें; समय पक्का करने के लिए रिसेप्शन आपसे संपर्क करेगा।`)} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
