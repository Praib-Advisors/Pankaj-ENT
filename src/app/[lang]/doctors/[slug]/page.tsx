import Image from "@/components/ui/photo";
import Link from "next/link";
import type { Metadata } from "next";
import { HOSPITAL_FACTS } from "@/content/site";
import { notFound } from "next/navigation";
import { GraduationCap, Globe2, Users, BookOpen, HeartHandshake, Stethoscope } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDb } from "@/lib/server/db";
import { getDoctorBySlug } from "@/lib/server/content";
import { PageBanner, SplitButton, JsonLd } from "@/components/site/blocks";
import { OpdSchedule } from "@/components/site/opd-schedule";
import { pageMetadata, siteUrl, breadcrumbJsonLd } from "@/lib/seo";

type P = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const d = await getDoctorBySlug(await getDb(), slug);
  if (!d) return {};
  if (lang === "hi" && d.full_name_hi) return pageMetadata({ lang, path: `/doctors/${d.slug}/`, title: `${d.full_name_hi}, ${d.qualifications} — ईएनटी सर्जन, लखनऊ`, description: `${d.full_name_hi} (${d.qualifications})${d.designation_hi ? `, ${d.designation_hi}` : ""}। योग्यता, प्रशिक्षण, सदस्यता और ओपीडी समय-सारणी।`, image: d.photo ?? undefined });
  return pageMetadata({ lang, path: `/doctors/${d.slug}/`, title: `${d.full_name}, ${d.qualifications} — ENT Surgeon, Lucknow`, description: `${d.full_name} (${d.qualifications}), ${d.designation}. Qualifications, training, memberships and OPD schedule.`, image: d.photo ?? undefined });
}

export default async function DoctorProfile({ params }: P) {
  const { lang, slug } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const d = await getDoctorBySlug(db, slug);
  if (!d) notFound();
  const p = (lang === "hi" && d.profile.hi) || d.profile;
  const base = await siteUrl();
  const blocks: { icon: typeof GraduationCap; title: string; items: string[] }[] = [
    { icon: GraduationCap, title: L("Education", "शिक्षा"), items: (p.education ?? []).map((e) => `${e.degree} — ${e.institution ?? ""}${e.year ? ` (${e.year})` : ""}${e.note ? `. ${e.note}` : ""}`) },
    { icon: Globe2, title: L("International training", "अंतरराष्ट्रीय प्रशिक्षण"), items: p.training ?? [] },
    { icon: Users, title: L("Professional memberships", "पेशेवर सदस्यताएँ"), items: p.memberships ?? [] },
    { icon: BookOpen, title: L("Academic work", "पढ़ाई-लिखाई से जुड़ा काम"), items: p.academic ?? [] },
    { icon: HeartHandshake, title: L("Community work", "समाज सेवा"), items: p.community ?? [] },
    { icon: Stethoscope, title: L("Areas of clinical work", "किन बीमारियों पर काम करते हैं"), items: p.areas ?? [] },
  ].filter((b) => b.items.length);
  return (
    <>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "Physician", name: d.full_name, image: d.photo ? `${base}/media/w828/${d.photo.replace("/media/", "")}` : undefined, medicalSpecialty: "Otolaryngologic", worksFor: { "@id": `${base}/#hospital` }, knowsLanguage: d.languages.split(",").map((x) => x.trim()), alumniOf: { "@type": "CollegeOrUniversity", name: "King George's Medical College, Lucknow" } },
        breadcrumbJsonLd(base, [{ name: L("Home", "होम"), path: h("/") }, { name: L("Doctors", "डॉक्टर"), path: h("/doctors/") }, { name: pick(d, "full_name", lang), path: h(`/doctors/${d.slug}/`) }]),
      ]} />
      <PageBanner theme="teal" eyebrow={L("Doctor's Profile", "डॉक्टर प्रोफ़ाइल")} icon={<Stethoscope />} chips={d.specialities.map((x) => ({ label: pick(x, "name", lang), href: h(`/specialities/#${x.slug}`) }))} actions={[{ label: t.cta.book, href: h(`/book-appointment/?doctor=${d.id}&from=doctor-profile`) }, { label: s.hospital.phoneDisplay, href: `tel:${s.hospital.phone}`, tone: "outline" }]} title={pick(d, "full_name", lang)} subtitle={`${d.qualifications} · ${pick(d, "designation", lang)}`} image="/media/ot-wide.webp" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.doctors, href: h("/doctors/") }, { label: pick(d, "full_name", lang) }]} />
      <div className="container-x mt-14 grid gap-10 lg:grid-cols-[360px_1fr]">
        {/* Phones: the photo stays in place while the details slide up over it. */}
        <aside className="space-y-5 max-lg:contents lg:sticky lg:top-[110px] lg:self-start">
          <div className="sticky top-3 aspect-[442/580] self-start overflow-hidden rounded-[18px] shadow-[var(--shadow-card)] lg:relative lg:top-auto"><Image src={d.photo ?? ""} alt={lang === "hi" ? pick(d, "full_name", lang) : (d.photo_alt ?? d.full_name)} fill priority sizes="360px" className="object-cover object-top" /></div>
          <div className="space-y-5 max-lg:relative max-lg:z-10 max-lg:-mt-20 max-lg:rounded-t-[22px] max-lg:bg-page max-lg:pt-5 max-lg:shadow-[0_-14px_30px_-20px_rgb(25_34_115/0.45)]">
          <div className="card p-5 text-[14.5px]">
            {d.slug === "dr-pankaj-srivastava" && <p className="mb-2"><strong className="text-ink">{L("Experience", "अनुभव")}:</strong> {L(`${HOSPITAL_FACTS.experienceYears} years`, `${HOSPITAL_FACTS.experienceYears} साल`)}</p>}
            <p><strong className="text-ink">{L("Languages", "भाषाएँ")}:</strong> {L(d.languages, "हिन्दी, अंग्रेज़ी")}</p>
            {d.registration_number && <p className="mt-2"><strong className="text-ink">{L("Registration", "रजिस्ट्रेशन")}:</strong> {d.registration_number}</p>}
            <div className="mt-3 flex flex-wrap gap-2">{d.specialities.map((x) => <Link key={x.id} href={h(`/specialities/#${x.slug}`)} className="rounded-full bg-lavender px-3 py-1 text-[13px] font-medium text-navy">{pick(x, "name", lang)}</Link>)}</div>
          </div>
          <SplitButton href={h(`/book-appointment/?doctor=${d.id}&from=doctor-profile`)}>{t.cta.book}</SplitButton>
          </div>
        </aside>
        <div className="min-w-0 max-lg:relative max-lg:z-10 max-lg:-mt-10 max-lg:bg-page max-lg:pt-10">
          <h2 className="text-[26px] font-semibold text-ink">{L("Profile", "परिचय")}</h2>
          <p className="lead mt-4">{pick(d, "bio", lang)}</p>
          <div className="mt-8 rounded-[14px] border border-lavender bg-white p-5"><OpdSchedule lang={lang} schedules={d.schedules} /></div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {blocks.map((b) => (
              <section key={b.title} className="reveal card p-6">
                <b.icon className="size-8 text-teal-strong" aria-hidden />
                <h3 className="mt-3 text-[19px] font-semibold text-ink">{b.title}</h3>
                <ul className="tick-list mt-3 space-y-2 text-[15px] leading-6">{b.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </section>
            ))}
          </div>
          {p.other_roles?.length ? <p className="mt-6 text-[14px] text-muted">{p.other_roles.join(" ")}</p> : null}
        </div>
      </div>
    </>
  );
}
