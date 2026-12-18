import Image from "@/components/ui/photo";
import { photoAlt as altFor, isIllustration } from "@/lib/photo-alt";
import MEDIA_MANIFEST from "@/content/media-manifest.json";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Phone, CalendarCheck, ShieldCheck } from "lucide-react";
import { getDict, href, pick, type Lang } from "@/i18n/dictionaries";
import { getDb } from "@/lib/server/db";
import { getSettings } from "@/lib/server/context";
import { getTreatmentBySlug, getTreatmentFaqs, getRedirect, getDoctors, getPublishedTreatments, getFacilities, getSpecialities } from "@/lib/server/content";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { TreatmentBody, treatmentToc } from "@/components/site/treatment-body";
import { ContentShell, Section, ActionCard, LinkList, ReviewNote, CtaBand, FactStrip } from "@/components/site/page-kit";
import { CONDITIONS } from "@/content/conditions";
import { UNCONFIRMED_PAGE_SLUGS } from "@/content/site";
import { FaqSection } from "@/components/site/faq-section";
import { ClickVideo } from "@/components/features/click-video";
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

  const bookHref = `${h("/book-appointment/")}?speciality=${tr.speciality_id ?? ""}&treatment=${tr.id}&from=service`;
  const sections = (hi && tr.body.sectionsHi) || tr.body.sections;
  const conditions = CONDITIONS.filter((c) => c.services.includes(tr.slug));
  const toc = [
    ...treatmentToc(sections),
    ...(tr.video ? [{ id: "video", label: hi ? "वीडियो" : "Video" }] : []),
    ...(facs.length ? [{ id: "facilities", label: hi ? "सुविधाएँ" : "Facilities" }] : []),
    ...(doctor ? [{ id: "specialist", label: hi ? "विशेषज्ञ" : "Specialist" }] : []),
    ...(faqs.length ? [{ id: "faq", label: hi ? "आम सवाल" : "FAQs" }] : []),
  ];
  const wa = `https://wa.me/${s.hospital.whatsapp}?text=${encodeURIComponent(hi ? `नमस्ते, मुझे पंकज ईएनटी अस्पताल में ${shortTitle} के बारे में जानकारी चाहिए।` : `Hello, I would like to enquire about ${tr.short_title} at Pankaj ENT Hospital.`)}`;

  return (
    <>
      <JsonLd data={[
        breadcrumbJsonLd(base, [{ name: t.common.breadcrumbHome, path: h("/") }, { name: t.nav.specialities, path: h("/specialities/") }, { name: title, path: h(`/${tr.slug}/`) }]),
        { "@context": "https://schema.org", "@type": "MedicalWebPage", name: title, url: `${base}${h(`/${tr.slug}/`)}`, description: pick(tr, "summary", lang), inLanguage: hi ? "hi-IN" : "en-IN", lastReviewed: tr.clinical_reviewed_at ?? undefined, about: { "@type": tr.kind === "diagnostic" ? "MedicalTest" : "MedicalProcedure", name: pick(tr, "short_title", lang) }, publisher: { "@id": `${base}/#hospital` } },
        ...(faqs.length ? [faqJsonLd(faqs, lang)] : []),
      ]} />
      <PageBanner title={title} subtitle={pick(tr, "summary", lang)} image={heroImg} imageAlt={isIllustration(heroImg) ? altFor(heroImg, lang, shortTitle) : tr.image_is_representative || isLicensed(heroImg) ? "" : altFor(heroImg, lang, photoAlt)} imagePosition={heroFocus}
        actions={[{ label: t.cta.book, href: bookHref, icon: <CalendarCheck aria-hidden /> }, { label: s.hospital.phoneDisplay, href: `tel:${s.hospital.phone}`, icon: <Phone aria-hidden />, tone: "outline" }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.specialities, href: h("/specialities/") }, ...(spec ? [{ label: pick(spec, "name", lang), href: h(`/specialities/${spec.slug}/`) }] : []), { label: shortTitle }]} />
      <FactStrip items={[
        { label: hi ? "प्रकार" : "Type", value: kindLabel },
        ...(spec ? [{ label: hi ? "विभाग" : "Department", value: <Link href={h(`/specialities/${spec.slug}/`)} className="hover:underline">{pick(spec, "name", lang)}</Link> }] : []),
        { label: hi ? "अस्पताल की सुविधा" : "At the hospital", value: facs.length ? facs.slice(0, 2).map((f) => pick(f, "name", lang)).join(", ") : (hi ? "ईएनटी ओपीडी" : "ENT OPD") },
        { label: hi ? "चिकित्सा समीक्षा" : "Medical review", value: tr.clinical_reviewer ? tr.clinical_reviewer : (hi ? "समीक्षा बाकी" : "Review pending") },
      ]} />

      <ContentShell toc={toc} tocLabel={hi ? "इस पेज पर" : "On this page"} rail={<>
        <ActionCard lang={lang} title={hi ? "परामर्श का अनुरोध करें" : "Request a consultation"} body={hi ? "ऑनलाइन अपॉइंटमेंट माँगें या सीधे अस्पताल को कॉल करें।" : "Request an appointment online or call the hospital directly."} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} whatsappHref={wa} />
        <LinkList title={hi ? "संबंधित सेवाएँ" : "Related services"} links={related.filter((r) => !UNCONFIRMED_PAGE_SLUGS.has(r.slug)).map((r) => ({ label: pick(r, "short_title", lang), href: h(`/${r.slug}/`) }))} />
        <LinkList title={hi ? "संबंधित बीमारियाँ" : "Related conditions"} links={conditions.map((c) => ({ label: hi ? c.nameHi : c.name, href: h(`/conditions/${c.slug}/`) }))} />
        <p className="flex gap-2 rounded-[var(--radius-card)] border border-lavender-2 bg-white p-4 text-[14px] leading-6"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden /><span>{hi ? "बीमा/कैशलेस: पात्रता आपकी बीमा कंपनी तय करती है। " : "Insurance/cashless: eligibility is confirmed by your insurer/TPA. "}<Link href={h("/insurance-tpa/")} className="font-semibold text-teal-strong underline">{hi ? "बीमा और टीपीए के बारे में जानें" : "Learn more about insurance & TPA"}</Link></span></p>
      </>}>
        {showCard && tr.card_image && (
          <figure className={`relative mb-10 overflow-hidden rounded-[var(--radius-panel)] bg-lavender ${cardPortrait ? "mx-auto aspect-[3/4] max-w-[380px]" : "aspect-[16/9]"}`}>
            <Image src={tr.card_image} alt={isIllustration(tr.card_image) ? altFor(tr.card_image, lang, shortTitle) : tr.image_is_representative || isLicensed(tr.card_image) ? shortTitle : altFor(tr.card_image, lang, photoAlt)} fill sizes={cardPortrait ? "380px" : "(min-width:1024px) 820px, 100vw"} className="object-cover" />
          </figure>
        )}
        <TreatmentBody sections={sections} />

        {tr.video && (
          <Section id="video" title={hi ? "वीडियो" : "Video"}>
            <ClickVideo src={tr.video} poster={null} title={hi ? `${shortTitle} — पंकज ईएनटी अस्पताल` : `${tr.short_title} — Pankaj ENT Hospital`} />
          </Section>
        )}

        {facs.length > 0 && (
          <div className="mt-12"><Section id="facilities" title={hi ? "अस्पताल में संबंधित सुविधाएँ" : "Related facilities at the hospital"}>
            <ul className="grid gap-4 sm:grid-cols-2">
              {facs.map((f) => {
                const pic = f.image && !onPage.has(f.image) && !isStock(f.image) ? f.image : null;
                return (
                  <li key={f.slug}>
                    <Link href={h(facilityPath(f.slug, `/${tr.slug}/`))} className="group flex h-full overflow-hidden rounded-[var(--radius-card)] border border-lavender-2 bg-white hover:shadow-[var(--shadow-card)]">
                      {pic && <span className="relative w-[38%] shrink-0 bg-lavender"><Image src={pic} alt={altFor(pic, lang, pick(f, "name", lang))} fill sizes="200px" className="object-cover" /></span>}
                      <span className="flex flex-1 flex-col p-4"><span className="font-bold text-navy group-hover:text-teal-strong">{pick(f, "name", lang)}</span><span className="mt-1 line-clamp-3 text-[14px] leading-6">{pick(f, "summary", lang)}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Section></div>
        )}

        {doctor && (
          <div className="mt-12"><Section id="specialist" title={hi ? "किससे परामर्श लें" : "Who you will see"}>
            <div className="flex flex-col gap-5 rounded-[var(--radius-panel)] border border-lavender-2 bg-white p-5 sm:flex-row sm:items-center">
              <Image src={doctor.photo ?? "/media/dr-pankaj-srivastava.webp"} alt={lang === "hi" ? pick(doctor, "full_name", lang) : (doctor.photo_alt ?? doctor.full_name)} width={112} height={140} className="h-[140px] w-[112px] rounded-md object-cover object-top" />
              <div>
                <p className="text-[19px] font-bold text-navy">{pick(doctor, "full_name", lang)}</p>
                <p className="text-[14.5px] font-semibold text-teal-strong">{doctor.qualifications}</p>
                <p className="mt-1 text-[14.5px]">{pick(doctor, "designation", lang)}</p>
                <div className="mt-3 flex flex-wrap gap-2.5"><Link href={h(`/doctors/${doctor.slug}/`)} className="btn-pill outline !h-10">{t.cta.viewProfile}</Link><Link href={bookHref} className="btn-pill amber !h-10">{t.cta.book}</Link></div>
              </div>
            </div>
          </Section></div>
        )}

        <FaqSection faqs={faqs} lang={lang} title={hi ? "आम सवाल" : "Frequently asked questions"} />
        <div className="mt-10"><ReviewNote lang={lang} reviewer={tr.clinical_reviewer} reviewedAt={tr.clinical_reviewed_at} /></div>
      </ContentShell>
      <CtaBand lang={lang} title={hi ? `${shortTitle} के बारे में डॉक्टर से बात करें` : `Talk to an ENT specialist about ${tr.short_title}`} body={hi ? "अपॉइंटमेंट माँगें; रिसेप्शन समय पक्का करने के लिए संपर्क करेगा।" : "Request an appointment; reception will contact you to confirm the time."} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
