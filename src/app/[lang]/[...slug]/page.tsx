import Image from "next/image";
import { photoAlt as altFor, isIllustration } from "@/lib/photo-alt";
import MEDIA_MANIFEST from "@/content/media-manifest.json";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArrowRight, Phone, CalendarCheck, ShieldCheck, Building2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { getDict, href, pick, type Lang } from "@/i18n/dictionaries";
import { getDb } from "@/lib/server/db";
import { getSettings } from "@/lib/server/context";
import { getTreatmentBySlug, getTreatmentFaqs, getRedirect, getDoctors, getPublishedTreatments, getFacilities, getSpecialities } from "@/lib/server/content";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { TreatmentBody } from "@/components/site/treatment-body";
import { FaqSection } from "@/components/site/faq-section";
import { ClickVideo } from "@/components/features/click-video";
import { Icon } from "@/components/ui/icon";
import { TreatmentArt } from "@/components/site/banner-art";
import { isWeakImage, isLicensed, facilityPath } from "@/components/site/card-pic";
import { pageMetadata, siteUrl, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { LegalPage, legalDoc } from "./legal";

type Params = { params: Promise<{ lang: Lang; slug: string[] }> };

const LEGAL_DESCRIPTIONS: Record<string, string> = {
  "medical-disclaimer": "Medical Disclaimer of Pankaj ENT Hospital, Lucknow: website information is educational and not a substitute for a consultation.",
  "privacy-policy": "Privacy Notice of Pankaj ENT Hospital, Lucknow: what the website collects for appointments and enquiries, who can see it, how long it is kept and your choices.",
  terms: "Terms of Use of the Pankaj ENT Hospital, Lucknow website: information only, appointment requests, insurance guidance and acceptable use.",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, slug } = await params;
  if (slug.length !== 1) return {};
  const legal = legalDoc(slug[0]!);
  if (legal) return pageMetadata({ lang, path: `/${legal.slug}/`, title: lang === "hi" ? legal.titleHi : legal.title, description: legal.approved ? (LEGAL_DESCRIPTIONS[legal.slug] ?? `${legal.title} of Pankaj ENT Hospital, Lucknow.`) : legal.title + " — Pankaj ENT Hospital, Lucknow (draft pending approval).", noindex: !legal.approved });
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
  // Old stock pictures (illus-*) and low-resolution photos look poor in a banner: those pages get artwork instead.
  const isStock = (src: string | null | undefined) => Boolean(src) && isWeakImage(src);
  const heroImg = isStock(tr.hero_image) ? null : (tr.hero_image ?? null);
  const showCard = Boolean(tr.card_image && tr.card_image !== tr.hero_image && !isStock(tr.card_image));
  // Portrait pictures (the supplied illustrations) keep their shape instead of being cut to a wide strip.
  const cardMeta = (MEDIA_MANIFEST as Record<string, { width?: number; height?: number }>)[/\/media\/([a-z0-9-]+)\./.exec(tr.card_image ?? "")?.[1] ?? ""];
  const heroFocus = (MEDIA_MANIFEST as Record<string, { focus?: string }>)[/\/media\/([a-z0-9-]+)\./.exec(heroImg ?? "")?.[1] ?? ""]?.focus;
  const cardPortrait = Boolean(cardMeta?.width && cardMeta?.height && cardMeta.height > cardMeta.width);
  const onPage = new Set([heroImg, showCard ? tr.card_image : null].filter(Boolean) as string[]);
  const shortTitle = pick(tr, "short_title", lang);
  const photoAlt = hi ? `पंकज ईएनटी अस्पताल में ${shortTitle}` : `${shortTitle} at Pankaj ENT Hospital`;
  const kindLabel = { treatment: hi ? "इलाज" : "Treatment", clinic: hi ? "क्लिनिक" : "Clinic", diagnostic: hi ? "जाँच" : "Diagnostic service" }[tr.kind];

  return (
    <>
      <JsonLd data={[
        breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: t.nav.specialities, path: h("/specialities/") }, { name: title, path: h(`/${tr.slug}/`) }]),
        { "@context": "https://schema.org", "@type": "MedicalWebPage", name: title, url: `${base}${h(`/${tr.slug}/`)}`, description: pick(tr, "summary", lang), inLanguage: hi ? "hi-IN" : "en-IN", lastReviewed: tr.clinical_reviewed_at ?? undefined, about: { "@type": tr.kind === "diagnostic" ? "MedicalTest" : "MedicalProcedure", name: pick(tr, "short_title", lang) }, publisher: { "@id": `${base}/#hospital` } },
        ...(faqs.length ? [faqJsonLd(faqs, lang)] : []),
      ]} />
      <PageBanner theme={tr.speciality_id === "spec-ear-hearing-balance" ? "teal" : tr.speciality_id === "spec-nose-sinus" ? "blue" : tr.speciality_id === "spec-throat-voice-speech" ? "indigo" : "navy"} eyebrow={spec ? `${kindLabel} · ${pick(spec, "name", lang)}` : kindLabel} icon={<Icon name={tr.icon} />} chips={facs.slice(0, 3).map((f) => ({ label: pick(f, "name", lang), href: h(`/facilities-diagnostics/#${f.slug}`), icon: <Building2 /> }))} actions={[{ label: t.cta.book, href: `${h("/book-appointment/")}?speciality=${tr.speciality_id ?? ""}&treatment=${tr.id}&from=service`, icon: <CalendarCheck aria-hidden /> }, { label: s.hospital.phoneDisplay, href: `tel:${s.hospital.phone}`, icon: <Phone aria-hidden />, tone: "outline" }]} title={title} subtitle={pick(tr, "summary", lang)} image={heroImg} art={heroImg ? undefined : <TreatmentArt lang={lang} icon={tr.icon} facilities={facs.map((f) => ({ name: pick(f, "name", lang), slug: f.slug }))} />} imageAlt={isIllustration(heroImg) ? altFor(heroImg, lang, shortTitle) : tr.image_is_representative || isLicensed(heroImg) ? "" : altFor(heroImg, lang, photoAlt)} imagePosition={heroFocus} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.specialities, href: h("/specialities/") }, { label: pick(tr, "short_title", lang) }]} />

      <div className="container-x mt-12 grid gap-10 lg:grid-cols-[1fr_360px]">
        <article className="min-w-0">
          <div className="mb-8 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-teal/15 px-3 py-1 text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{kindLabel}</span>
            {spec && <Link href={h("/specialities/")} className="rounded-full bg-lavender px-3 py-1 text-[13px] font-medium text-navy">{pick(spec, "name", lang)}</Link>}
          </div>
          {showCard && tr.card_image && (
            <figure className={`reveal relative mb-10 overflow-hidden rounded-[16px] ${cardPortrait ? "mx-auto aspect-[3/4] max-w-[420px]" : "aspect-[16/8]"}`}>
              <Image src={tr.card_image} alt={isIllustration(tr.card_image) ? altFor(tr.card_image, lang, shortTitle) : tr.image_is_representative || isLicensed(tr.card_image) ? shortTitle : altFor(tr.card_image, lang, photoAlt)} fill sizes={cardPortrait ? "420px" : "(min-width:1024px) 860px, 100vw"} className="object-cover" />
              
            </figure>
          )}
          <TreatmentBody sections={(hi && tr.body.sectionsHi) || tr.body.sections} />

          {tr.video && (
            <section className="mt-12" aria-labelledby="video-h">
              <h2 id="video-h" className="mb-4 text-[24px] font-semibold text-ink">{hi ? "वीडियो" : "Video"}</h2>
              <ClickVideo src={tr.video} poster={null} title={hi ? `${shortTitle} — पंकज ईएनटी अस्पताल` : `${tr.short_title} — Pankaj ENT Hospital`} />
            </section>
          )}

          {facs.length > 0 && (
            <section className="mt-12" aria-labelledby="fac-h">
              <h2 id="fac-h" className="text-[24px] font-semibold text-ink">{hi ? "संबंधित सुविधाएँ" : "Related hospital facilities"}</h2>
              <div className={`mt-5 grid gap-4 ${facs.length % 3 === 0 ? "sm:grid-cols-2 lg:grid-cols-3 even-2-sm lg:[&>*]:!col-auto" : "sm:grid-cols-2 even-2-sm"}`}>
                {facs.map((f) => (
                  <Link key={f.slug} href={h(facilityPath(f.slug, `/${tr.slug}/`))} className="group overflow-hidden rounded-[12px] bg-white shadow-sm hover:shadow-[var(--shadow-card)]">
                    {/* Every tile has the same picture area: the facility photo, or (when it is already on this page or is an old stock picture) the treatment icon. */}
                    {f.image && !onPage.has(f.image) && !isStock(f.image)
                      ? <div className="relative aspect-[16/10]"><Image src={f.image} alt={altFor(f.image, lang, pick(f, "name", lang))} fill sizes="(min-width:1024px) 420px, 100vw" className="object-cover" /></div>
                      : <div className="relative grid aspect-[16/10] place-items-center overflow-hidden bg-gradient-to-br from-[#e8f4ff] via-[#f3f3ff] to-[#dcfaf5]" aria-hidden><span className="absolute -right-8 -top-8 size-32 rounded-full bg-white/60" /><span className="relative grid size-20 place-items-center rounded-full bg-white text-[#13609f] shadow-[0_18px_40px_-18px_rgb(19_96_159/0.6)]"><Icon name={tr.icon} className="size-10" strokeWidth={1.6} /></span></div>}
                    <p className="p-4 text-[15.5px] font-semibold text-ink group-hover:text-navy">{pick(f, "name", lang)}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {doctor && (
            <section className="mt-12 flex flex-col gap-5 rounded-[16px] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center" aria-labelledby="spec-h">
              <Image src={doctor.photo ?? "/media/dr-pankaj-srivastava.webp"} alt={lang === "hi" ? pick(doctor, "full_name", lang) : (doctor.photo_alt ?? doctor.full_name)} width={120} height={150} className="h-[150px] w-[120px] rounded-[12px] object-cover object-top" />
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-wide text-teal-strong">{hi ? "संबंधित विशेषज्ञ" : "Relevant specialist"}</p>
                <h2 id="spec-h" className="mt-1 text-[22px] font-semibold text-ink">{pick(doctor, "full_name", lang)}</h2>
                <p className="text-[15px] text-navy">{doctor.qualifications}</p>
                <p className="mt-1 text-[14.5px]">{pick(doctor, "designation", lang)}</p>
                <Link href={h(`/doctors/${doctor.slug}/`)} className="mt-3 inline-flex items-center gap-2 font-medium text-blue-1 hover:text-navy">{t.cta.viewProfile}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
            </section>
          )}

          <FaqSection faqs={faqs} lang={lang} title={hi ? "आम सवाल" : "Frequently asked questions"} />
        </article>

        <aside className="space-y-6 lg:sticky lg:top-[110px] lg:self-start">
          <div className="panel wave-bg bg-navy p-6 text-white">
            <CalendarCheck className="size-9 text-teal" aria-hidden />
            <h2 className="mt-3 text-[22px] font-semibold !text-white">{hi ? "अपॉइंटमेंट माँगें" : "Request a consultation"}</h2>
            <p className="mt-2 text-[14.5px] leading-6 text-white/85">{hi ? "अपनी पसंद की तारीख और समय चुनें; रिसेप्शन कन्फ़र्म करने के लिए कॉल करेगा।" : "Choose a preferred date and session; reception will call to confirm."}</p>
            <Link href={`${h("/book-appointment/")}?speciality=${tr.speciality_id ?? ""}&treatment=${tr.id}&from=service`} className="btn-pill mt-5 w-full justify-center bg-white text-navy hover:bg-teal hover:text-white">{t.cta.book}</Link>
            <a href={`tel:${s.hospital.phone}`} className="mt-3 flex items-center justify-center gap-2 rounded-[27px] border border-white/30 py-3 text-[15px] font-medium hover:bg-white/10"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a>
            <a href={`https://wa.me/${s.hospital.whatsapp}?text=${encodeURIComponent(hi ? `नमस्ते, मुझे पंकज ईएनटी अस्पताल में ${shortTitle} के बारे में जानकारी चाहिए।` : `Hello, I would like to enquire about ${tr.short_title} at Pankaj ENT Hospital.`)}`} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-[27px] bg-whatsapp py-3 text-[15px] font-medium text-white"><WhatsAppIcon className="size-5" />{hi ? "व्हाट्सऐप पूछताछ" : "WhatsApp enquiry"}</a>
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
            <p className="flex gap-2"><ShieldCheck className="size-5 shrink-0 text-teal-strong" aria-hidden />{hi ? "बीमा/कैशलेस: पात्रता आपकी बीमा कंपनी तय करती है।" : "Insurance/cashless: eligibility is confirmed by your insurer/TPA."} <Link href={h("/insurance-tpa/")} className="font-medium text-blue-1 underline">{hi ? "जानें" : "Learn more"}</Link></p>
            <p className="flex gap-2"><Building2 className="size-5 shrink-0 text-teal-strong" aria-hidden />{hi ? `${s.hospital.addressLineHi}, लखनऊ` : `${s.hospital.addressLine}, ${s.hospital.city}`}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
