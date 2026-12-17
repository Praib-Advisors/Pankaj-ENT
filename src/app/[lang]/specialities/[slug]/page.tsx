import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import { CardPic, isWeakImage , hasPicture } from "@/components/site/card-pic";
import { cn, cardGrid } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Phone } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getSpecialities, getPublishedTreatments, getDoctors, getFaqDigest } from "@/lib/server/content";
import { FaqSection } from "@/components/site/faq-section";
import { PageBanner, SectionHeading, SplitButton, JsonLd } from "@/components/site/blocks";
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
  const kinds = { treatment: L("Treatment", "इलाज"), clinic: L("Clinic", "क्लिनिक"), diagnostic: L("Diagnostic", "जाँच") };
  const doctor = doctors[0];
  const title = hi ? page.titleHi : page.title;
  const base = await siteUrl();

  return (
    <>
      <JsonLd data={[breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: t.nav.specialities, path: h("/specialities/") }, { name: title, path: h(`/specialities/${slug}/`) }]), ...(faqs.length ? [faqJsonLd(faqs, lang)] : [])]} />
      <PageBanner theme={slug === "ear-hearing-balance" ? "teal" : slug === "nose-sinus" ? "blue" : slug === "throat-voice-speech" ? "indigo" : "navy"} eyebrow={L("Department", "डिपार्टमेंट")} icon={<Icon name={sp.icon} />} chips={items.slice(0, 5).map((x) => ({ label: pick(x, "short_title", lang), href: h(`/${x.slug}/`), icon: <Icon name={x.icon} /> }))} actions={[{ label: t.cta.book, href: h(`/book-appointment/?speciality=${sp.id}&from=department`) }, { label: s.hospital.phoneDisplay, href: `tel:${s.hospital.phone}`, icon: <Phone aria-hidden />, tone: "outline" }]} title={title} subtitle={hi ? page.introHi : page.intro} image={isWeakImage(sp.image) ? null : sp.image} imageAlt="" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.specialities, href: h("/specialities/") }, { label: title }]} />

      <section className="container-x mt-12" aria-labelledby="svc-h">
        <SectionHeading id="svc-h" align="left" eyebrow={pick(sp, "name", lang)} title={L(`Services in ${page.title.replace(/ & Treatment$/, "")}`, `${title} की सेवाएँ`)} body={pick(sp, "summary", lang)} />
        <ul className={cn("mt-8 grid gap-5", cardGrid(items.length))}>
          {items.map((x) => (
            <li key={x.slug} className="reveal">
              <Link href={h(`/${x.slug}/`)} className="group flex h-full flex-col overflow-hidden rounded-[14px] bg-white shadow-sm transition-shadow hover:shadow-[var(--shadow-card)]">
                {hasPicture(x.card_image) && (<div className="relative aspect-[16/9] overflow-hidden"><CardPic src={x.card_image} alt={photoAlt(x.card_image, lang, pick(x, "short_title", lang))} icon={x.icon} sizes="(min-width:1024px) 400px, (min-width:768px) 50vw, 100vw" className="transition-transform duration-500 group-hover:scale-105" /></div>)}
                <div className="flex flex-1 flex-col p-5">
                  <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-teal-strong"><Icon name={x.icon} className="size-4" />{kinds[x.kind]}</span>
                  <h3 className="mt-1 text-[19px] font-semibold text-ink group-hover:text-navy">{pick(x, "short_title", lang)}</h3>
                  <p className="mt-2 flex-1 text-[14.5px] leading-6">{pick(x, "summary", lang)}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[14.5px] font-medium text-blue-1">{t.cta.learnMore}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {concerns.length > 0 && (
        <section className="container-x mt-16" aria-labelledby="sym-h">
          <div className="panel lavender-lines bg-lavender px-5 py-10 md:px-10">
            <SectionHeading id="sym-h" align="left" eyebrow={L("When to see us", "कब दिखाएँ")} title={L("Common Symptoms We Evaluate", "सामान्य लक्षण जिनकी हम जाँच करते हैं")} />
            <ul className="even-2-sm even-3 mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {concerns.map((c) => (
                <li key={c.id} className="flex items-start gap-3 rounded-[12px] bg-white p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal/15 text-teal-strong"><Icon name={c.icon} className="size-5" /></span>
                  <span><span className="block text-[15.5px] font-semibold text-ink">{hi ? c.labelHi : c.label}</span><span className="mt-0.5 block text-[14px] leading-6">{hi ? c.guidanceHi : c.guidance}</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-6"><Link href={h("/symptom-guide/")} className="inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy">{t.nav.symptomGuide}<ArrowRight className="size-4" aria-hidden /></Link></p>
          </div>
        </section>
      )}

      <div className="container-x"><FaqSection faqs={faqs} lang={lang} className="mt-16" title={L("Frequently Asked Questions", "आम सवाल")} more={{ href: h("/faqs/"), label: L("All FAQs", "सभी सवाल") }} /></div>

      <section className="container-x mt-16 grid gap-6 lg:grid-cols-[1fr_1fr]">
        {doctor && (
          <div className="flex flex-col gap-5 rounded-[16px] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
            <Image src={doctor.photo ?? "/media/dr-pankaj-srivastava.webp"} alt={lang === "hi" ? pick(doctor, "full_name", lang) : (doctor.photo_alt ?? doctor.full_name)} width={120} height={150} className="h-[150px] w-[120px] rounded-[12px] object-cover object-top" />
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{L("Consultant", "कंसल्टेंट")}</p>
              <h2 className="mt-1 text-[22px] font-semibold text-ink">{pick(doctor, "full_name", lang)}</h2>
              <p className="text-[15px] text-navy">{doctor.qualifications}</p>
              <Link href={h(`/doctors/${doctor.slug}/`)} className="mt-3 inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy">{t.cta.viewProfile}<ArrowRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        )}
        <div className="panel wave-bg flex flex-col justify-center bg-navy p-6 text-white md:p-8">
          <h2 className="text-[22px] font-semibold !text-white">{L("Request a consultation", "अपॉइंटमेंट माँगें")}</h2>
          <p className="mt-2 text-[15px] leading-6 text-white/85">{L("Choose an available date and time; your appointment is confirmed at once.", "खाली तारीख और समय चुनें; अपॉइंटमेंट तुरंत पक्का हो जाता है।")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <SplitButton href={h(`/book-appointment/?speciality=${sp.id}&from=department`)} variant="light">{t.cta.book}</SplitButton>
            <a href={`tel:${s.hospital.phone}`} className="btn-pill border border-white/40 text-white hover:bg-white/10"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a>
          </div>
        </div>
      </section>
    </>
  );
}
