import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArrowRight, Phone, CalendarCheck, ShieldCheck, Building2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { getDict, href, pick, type Lang } from "@/i18n/dictionaries";
import { getDb } from "@/lib/server/db";
import { getSettings } from "@/lib/server/context";
import { getTreatmentBySlug, getTreatmentFaqs, getRedirect, getDoctors, getPublishedTreatments, getFacilities, getSpecialities } from "@/lib/server/content";
import { PageBanner, Notice, JsonLd } from "@/components/site/blocks";
import { TreatmentBody } from "@/components/site/treatment-body";
import { ClickVideo } from "@/components/features/click-video";
import { Icon } from "@/components/ui/icon";
import { pageMetadata, siteUrl, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { LegalPage, legalDoc } from "./legal";

type Params = { params: Promise<{ lang: Lang; slug: string[] }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, slug } = await params;
  if (slug.length !== 1) return {};
  const legal = legalDoc(slug[0]!);
  if (legal) return pageMetadata({ lang, path: `/${legal.slug}/`, title: lang === "hi" ? legal.titleHi : legal.title, description: legal.title + " — Pankaj ENT Hospital, Lucknow (draft pending approval).", noindex: true });
  const t = await getTreatmentBySlug(await getDb(), slug[0]!);
  if (!t) return { title: "Page not found" };
  return pageMetadata({ lang, path: `/${t.slug}/`, title: lang === "hi" && t.title_hi ? t.title_hi : (t.seo_title ?? t.title), description: lang === "hi" && t.summary_hi ? t.summary_hi : (t.seo_description ?? t.summary), image: t.hero_image ?? undefined });
}

export default async function TreatmentPage({ params }: Params) {
  const { lang, slug } = await params;
  if (slug.length === 1 && legalDoc(slug[0]!)) return <LegalPage lang={lang} slug={slug[0]!} />;
  const db = await getDb();
  const path = `/${slug.join("/")}/`;
  const tr = slug.length === 1 ? await getTreatmentBySlug(db, slug[0]!) : null;
  if (!tr) {
    const r = await getRedirect(db, path);
    if (r) {
      const target = href(lang, r.target_path);
      if (r.status_code === 301 || r.status_code === 308) permanentRedirect(target);
      redirect(target);
    }
    notFound();
  }
  const t = getDict(lang);
  const hi = lang === "hi";
  const h = (p: string) => href(lang, p);
  const s = await getSettings();
  const [faqs, doctors, all, facilities, specialities] = await Promise.all([getTreatmentFaqs(db, tr.id), getDoctors(db), getPublishedTreatments(db), getFacilities(db), getSpecialities(db)]);
  const related = tr.body.related.map((r) => all.find((x) => x.slug === r)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const facs = tr.body.facilities.map((f) => facilities.find((x) => x.slug === f)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const spec = specialities.find((x) => x.id === tr.speciality_id);
  const doctor = doctors[0];
  const title = pick(tr, "title", lang);
  const base = await siteUrl();
  // Each photograph appears once per page: the banner photo is not repeated as the article figure, video poster or facility tile.
  const heroImg = tr.hero_image ?? null;
  const showCard = Boolean(tr.card_image && tr.card_image !== heroImg);
  const onPage = new Set([heroImg, showCard ? tr.card_image : null].filter(Boolean) as string[]);
  const kindLabel = { treatment: hi ? "उपचार" : "Treatment", clinic: hi ? "क्लिनिक" : "Clinic", diagnostic: hi ? "जाँच" : "Diagnostic service" }[tr.kind];

  return (
    <>
      <JsonLd data={[
        breadcrumbJsonLd(base, [{ name: "Home", path: h("/") }, { name: "Specialities", path: h("/specialities/") }, { name: tr.title, path: h(`/${tr.slug}/`) }]),
        { "@context": "https://schema.org", "@type": "MedicalWebPage", name: tr.title, url: `${base}${h(`/${tr.slug}/`)}`, description: tr.summary, inLanguage: hi ? "hi-IN" : "en-IN", lastReviewed: tr.clinical_reviewed_at ?? undefined, about: { "@type": tr.kind === "diagnostic" ? "MedicalTest" : "MedicalProcedure", name: tr.short_title }, publisher: { "@id": `${base}/#hospital` } },
        ...(faqs.length ? [faqJsonLd(faqs)] : []),
      ]} />
      <PageBanner title={title} subtitle={pick(tr, "summary", lang)} image={heroImg} imageAlt={tr.image_is_representative ? "" : `${tr.short_title} at Pankaj ENT Hospital`} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.specialities, href: h("/specialities/") }, { label: pick(tr, "short_title", lang) }]} />

      <div className="container-x mt-12 grid gap-10 lg:grid-cols-[1fr_360px]">
        <article className="min-w-0">
          <div className="mb-8 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-teal/15 px-3 py-1 text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{kindLabel}</span>
            {spec && <Link href={h("/specialities/")} className="rounded-full bg-lavender px-3 py-1 text-[13px] font-medium text-navy">{pick(spec, "name", lang)}</Link>}
          </div>
          {hi && <Notice className="mb-8">{t.common.hindiNotice}</Notice>}
          {showCard && tr.card_image && (
            <figure className="reveal relative mb-10 aspect-[16/8] overflow-hidden rounded-[16px]">
              <Image src={tr.card_image} alt={tr.image_is_representative ? `${tr.short_title} (representative image)` : `${tr.short_title} at Pankaj ENT Hospital`} fill sizes="(min-width:1024px) 860px, 100vw" className="object-cover" />
              {tr.image_is_representative === 1 && <figcaption className="absolute bottom-3 left-3 rounded bg-black/60 px-2.5 py-1 text-[12px] text-white">{t.common.representative}</figcaption>}
            </figure>
          )}
          <TreatmentBody sections={tr.body.sections} />

          {tr.video && (
            <section className="mt-12" aria-labelledby="video-h">
              <h2 id="video-h" className="mb-4 text-[24px] font-semibold text-ink">{hi ? "वीडियो" : "Video"}</h2>
              <ClickVideo src={tr.video} poster={null} title={`${tr.short_title} — Pankaj ENT Hospital`} />
            </section>
          )}

          {facs.length > 0 && (
            <section className="mt-12" aria-labelledby="fac-h">
              <h2 id="fac-h" className="text-[24px] font-semibold text-ink">{hi ? "संबंधित सुविधाएँ" : "Confirmed hospital facilities"}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {facs.map((f) => (
                  <Link key={f.slug} href={h(`/facilities-diagnostics/#${f.slug}`)} className="group overflow-hidden rounded-[12px] bg-white shadow-sm hover:shadow-[var(--shadow-card)]">
                    {f.image && !onPage.has(f.image) && <div className="relative aspect-[16/10]"><Image src={f.image} alt="" fill sizes="300px" className="object-cover" /></div>}
                    <p className="p-4 text-[15.5px] font-semibold text-ink group-hover:text-navy">{pick(f, "name", lang)}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {doctor && (
            <section className="mt-12 flex flex-col gap-5 rounded-[16px] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center" aria-labelledby="spec-h">
              <Image src={doctor.photo ?? "/media/dr-pankaj-srivastava.webp"} alt={doctor.photo_alt ?? doctor.full_name} width={120} height={150} className="h-[150px] w-[120px] rounded-[12px] object-cover object-top" />
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "संबंधित विशेषज्ञ" : "Relevant specialist"}</p>
                <h2 id="spec-h" className="mt-1 text-[22px] font-semibold text-ink">{pick(doctor, "full_name", lang)}</h2>
                <p className="text-[15px] text-navy">{doctor.qualifications}</p>
                <p className="mt-1 text-[14.5px]">{pick(doctor, "designation", lang)}</p>
                <Link href={h(`/doctors/${doctor.slug}/`)} className="mt-3 inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy">{t.cta.viewProfile}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
            </section>
          )}

          {faqs.length > 0 && (
            <section className="mt-12" aria-labelledby="faq-h">
              <h2 id="faq-h" className="text-[24px] font-semibold text-ink">{hi ? "सामान्य प्रश्न" : "Frequently asked questions"}</h2>
              <div className="mt-5 space-y-3">
                {faqs.map((f) => (
                  <details key={f.id} className="group rounded-[12px] bg-white shadow-sm open:shadow-[var(--shadow-card)]">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16px] font-semibold text-ink">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
                    <p className="px-5 pb-5 text-[15.5px] leading-7">{pick(f, "answer", lang)}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <div className="mt-10 space-y-3">
            <Notice tone={tr.clinical_reviewed_at ? "info" : "warn"}>
              {tr.clinical_reviewed_at ? <>{t.common.reviewedBy} {tr.clinical_reviewer} · {tr.clinical_reviewed_at.slice(0, 10)}</> : t.common.reviewPending} {t.common.educational}
            </Notice>
          </div>
        </article>

        <aside className="space-y-6 lg:sticky lg:top-[110px] lg:self-start">
          <div className="panel wave-bg bg-navy p-6 text-white">
            <CalendarCheck className="size-9 text-teal" aria-hidden />
            <h2 className="mt-3 text-[22px] font-semibold !text-white">{hi ? "परामर्श का अनुरोध करें" : "Request a consultation"}</h2>
            <p className="mt-2 text-[14.5px] leading-6 text-white/85">{hi ? "अपनी पसंदीदा तारीख व सत्र चुनें; रिसेप्शन पुष्टि के लिए कॉल करेगा।" : "Choose a preferred date and session; reception will call to confirm."}</p>
            <Link href={`${h("/book-appointment/")}?speciality=${tr.speciality_id ?? ""}&treatment=${tr.id}`} className="btn-pill mt-5 w-full justify-center bg-white text-navy hover:bg-teal hover:text-white">{t.cta.book}</Link>
            <a href={`tel:${s.hospital.phone}`} className="mt-3 flex items-center justify-center gap-2 rounded-[27px] border border-white/30 py-3 text-[15px] font-medium hover:bg-white/10"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a>
            <a href={`https://wa.me/${s.hospital.whatsapp}?text=${encodeURIComponent(`Hello, I would like to enquire about ${tr.short_title} at Pankaj ENT Hospital.`)}`} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-[27px] bg-whatsapp py-3 text-[15px] font-medium text-white"><WhatsAppIcon className="size-5" />{hi ? "व्हाट्सऐप पूछताछ" : "WhatsApp enquiry"}</a>
          </div>
          {related.length > 0 && (
            <nav aria-labelledby="rel-h" className="card p-5">
              <h2 id="rel-h" className="text-[18px] font-semibold text-ink">{hi ? "संबंधित सेवाएँ" : "Related services"}</h2>
              <ul className="mt-3 space-y-2">
                {related.map((r) => <li key={r.slug}><Link href={h(`/${r.slug}/`)} className="group flex items-center gap-3 rounded-[8px] bg-page px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-lavender"><Icon name={r.icon} className="size-4 text-teal-strong" />{pick(r, "short_title", lang)}<ArrowRight className="ml-auto size-4 text-body" aria-hidden /></Link></li>)}
              </ul>
            </nav>
          )}
          <div className="card space-y-3 p-5 text-[14.5px]">
            <p className="flex gap-2"><ShieldCheck className="size-5 shrink-0 text-teal-strong" aria-hidden />{hi ? "बीमा/कैशलेस: पात्रता की पुष्टि आपकी बीमा कंपनी करती है।" : "Insurance/cashless: eligibility is confirmed by your insurer/TPA."} <Link href={h("/insurance-tpa/")} className="font-medium text-blue-1 underline">{hi ? "जानें" : "Learn more"}</Link></p>
            <p className="flex gap-2"><Building2 className="size-5 shrink-0 text-teal-strong" aria-hidden />{s.hospital.addressLine}, {s.hospital.city}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
