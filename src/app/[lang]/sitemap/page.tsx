import Link from "next/link";
import type { Metadata } from "next";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getPublishedTreatments, getSpecialities, getDoctors, getArticles } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { SPECIALITY_PAGES } from "@/content/pages";
import { LEGAL } from "@/content/legal";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/sitemap/", title: lang === "hi" ? "साइटमैप" : "Sitemap", description: "All pages of the Pankaj ENT Hospital website." });
}

/** Human-readable sitemap built from live content, so new pages appear automatically. */
export default async function Sitemap({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, L, hi } = await pageCtx(lang);
  const [trs, specs, docs, arts] = await Promise.all([getPublishedTreatments(db), getSpecialities(db), getDoctors(db), getArticles(db)]);
  const groups: { title: string; links: [string, string][] }[] = [
    { title: L("Hospital", "अस्पताल"), links: [
      [t.nav.home, "/"], [t.nav.about, "/about-us/"], [t.nav.doctors, "/doctors/"], ...docs.map((d) => [pick(d, "full_name", lang), `/doctors/${d.slug}/`] as [string, string]),
      [t.nav.facilities, "/facilities-diagnostics/"], [L("ENT Diagnostic Services", "ईएनटी जाँच सेवाएँ"), "/ent-diagnostic-services/"], [L("Dental Care", "दाँतों का इलाज"), "/dental-care/"], [t.nav.gallery, "/gallery/"], [t.nav.contact, "/contact-us/"],
    ] },
    { title: t.nav.specialities, links: [[t.nav.allSpecialities, "/specialities/"], ...specs.filter((sp) => SPECIALITY_PAGES[sp.slug]).map((sp) => [hi ? SPECIALITY_PAGES[sp.slug]!.titleHi : SPECIALITY_PAGES[sp.slug]!.title, `/specialities/${sp.slug}/`] as [string, string])] },
    ...specs.map((sp) => ({ title: pick(sp, "name", lang), links: trs.filter((x) => x.speciality_id === sp.id).map((x) => [pick(x, "short_title", lang), `/${x.slug}/`] as [string, string]) })),
    { title: t.nav.patientCare, links: [
      [t.nav.book, "/book-appointment/"], [t.nav.appointmentStatus, "/appointment-status/"], [t.nav.opdQueue, "/opd-queue/"], [t.nav.insurance, "/insurance-tpa/"], [t.nav.ayushman, "/ayushman-bharat/"],
      [t.nav.patientInfo, "/patient-information/"], [L("Patient Testimonials", "मरीज़ों के अनुभव"), "/patient-testimonials/"],
    ] },
    { title: t.nav.resources, links: [[t.nav.healthEducation, "/health-education/"], ...arts.map((a) => [pick(a, "title", lang), `/health-education/${a.slug}/`] as [string, string]), [t.nav.faqs, "/faqs/"], [t.nav.symptomGuide, "/symptom-guide/"], [t.nav.anatomy, "/ent-anatomy/"], [t.nav.hearingCheck, "/hearing-check/"]] },
    { title: L("Policies", "नीतियाँ"), links: LEGAL.map((d) => [hi ? d.titleHi : d.title, `/${d.slug}/`] as [string, string]) },
  ];
  return (
    <>
      <PageBanner {...pageBanner("sitemap", lang, s.hospital)} image="/media/photo-entrance.webp" imageAlt={L("Main entrance of Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का मुख्य द्वार")} title={L("Sitemap", "साइटमैप")} subtitle={L("Every page of the website in one place.", "वेबसाइट के सभी पेज एक जगह पर।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Sitemap", "साइटमैप") }]} />
      <div className="container-x mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {groups.filter((g) => g.links.length).map((g) => (
          <section key={g.title} className="card p-6" aria-label={g.title}>
            <h2 className="text-[18px] font-semibold text-navy">{g.title}</h2>
            <ul className="mt-3 space-y-1.5 text-[15px]">{g.links.map(([label, p]) => <li key={p}><Link href={h(p)} className="text-ink underline-offset-2 hover:text-blue-1 hover:underline">{label}</Link></li>)}</ul>
          </section>
        ))}
      </div>
    </>
  );
}
