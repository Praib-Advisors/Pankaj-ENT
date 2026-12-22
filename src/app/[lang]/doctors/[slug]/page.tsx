import Image from "@/components/ui/photo";
import Link from "next/link";
import type { Metadata } from "next";
import { HOSPITAL_FACTS } from "@/content/site";
import { notFound } from "next/navigation";
import { GraduationCap, Globe2, Users, BookOpen, HeartHandshake, Stethoscope, CalendarCheck, Phone } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDb } from "@/lib/server/db";
import { getDoctorBySlug } from "@/lib/server/content";
import { JsonLd } from "@/components/site/blocks";
import { ContentShell, Section, Prose, ActionCard, LinkList, CtaBand } from "@/components/site/page-kit";
import { OpdSchedule } from "@/components/site/opd-schedule";
import { doctorOpd } from "@/content/site";
import { pageMetadata, siteUrl, breadcrumbJsonLd } from "@/lib/seo";

type P = { params: Promise<{ lang: Lang; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const d = await getDoctorBySlug(await getDb(), slug);
  if (!d) return {};
  if (lang === "hi" && d.full_name_hi) return pageMetadata({ lang, path: `/doctors/${d.slug}/`, title: `${d.full_name_hi}, ${d.slug === "dr-pankaj-srivastava" ? "ईएनटी विशेषज्ञ और सर्जन" : (d.designation_hi || d.designation).split(" · ").pop() || "डॉक्टर"}`, description: `${d.full_name_hi} (${d.qualifications})${d.designation_hi ? `, ${d.designation_hi}` : ""}। योग्यता, प्रशिक्षण, सदस्यता और ओपीडी समय-सारणी।`, image: d.photo ?? undefined });
  return pageMetadata({ lang, path: `/doctors/${d.slug}/`, title: `${d.full_name}, ${d.slug === "dr-pankaj-srivastava" ? "ENT Specialist & Surgeon" : d.designation.split(" · ").pop() || "Doctor"}`, description: `${d.full_name}${d.qualifications ? ` (${d.qualifications})` : ""}, ${d.designation}. Qualifications, training, memberships and OPD schedule.`, image: d.photo ?? undefined });
}

export default async function DoctorProfile({ params }: P) {
  const { lang, slug } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const d = await getDoctorBySlug(db, slug);
  if (!d) notFound();
  const p = (lang === "hi" && d.profile.hi) || d.profile;
  const base = await siteUrl();
  const name = pick(d, "full_name", lang);
  // Doctors without an online timetable are reached through the dental page or a callback request.
  const bookHref = d.accepts_online_booking === 1 ? h(`/book-appointment/?doctor=${d.id}&from=doctor-profile`) : d.slug === "dr-sunny-kumar" ? h("/dental-care/#dental-appointment") : h("/contact-us/?topic=callback#enquiry");
  const blocks: { id: string; icon: typeof GraduationCap; title: string; items: string[] }[] = [
    { id: "areas", icon: Stethoscope, title: L("Areas of clinical work", "किन बीमारियों पर काम करते हैं"), items: p.areas ?? [] },
    { id: "education", icon: GraduationCap, title: L("Education", "शिक्षा"), items: (p.education ?? []).map((e) => `${e.degree}${e.institution ? ", " : ""}${e.institution ?? ""}${e.year ? ` (${e.year})` : ""}${e.note ? `. ${e.note}` : ""}`) },
    { id: "training", icon: Globe2, title: L("International training", "अंतरराष्ट्रीय प्रशिक्षण"), items: p.training ?? [] },
    { id: "memberships", icon: Users, title: L("Professional memberships", "पेशेवर सदस्यताएँ"), items: p.memberships ?? [] },
    { id: "academic", icon: BookOpen, title: L("Academic work", "पढ़ाई-लिखाई से जुड़ा काम"), items: p.academic ?? [] },
    { id: "community", icon: HeartHandshake, title: L("Community work", "समाज सेवा"), items: p.community ?? [] },
  ].filter((b) => b.items.length);
  const toc = [{ id: "about", label: L("About", "परिचय") }, { id: "opd", label: L("OPD schedule", "ओपीडी समय") }, ...blocks.map((b) => ({ id: b.id, label: b.title }))];
  const facts = [
    ...(d.slug === "dr-pankaj-srivastava" ? [{ label: L("Experience", "अनुभव"), value: L(`${HOSPITAL_FACTS.experienceYears} years`, `${HOSPITAL_FACTS.experienceYears} साल`) }] : []),
    ...(d.registration_number ? [{ label: L("Registration", "रजिस्ट्रेशन"), value: d.registration_number }] : []),
  ];
  return (
    <>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "Physician", name: d.full_name, image: d.photo ? `${base}/media/w828/${d.photo.replace("/media/", "")}` : undefined, medicalSpecialty: "Otolaryngologic", worksFor: { "@id": `${base}/#hospital` }, knowsLanguage: d.languages.split(",").map((x) => x.trim()), alumniOf: { "@type": "CollegeOrUniversity", name: "King George's Medical College, Lucknow" } },
        breadcrumbJsonLd(base, [{ name: L("Home", "होम"), path: h("/") }, { name: L("Doctors", "डॉक्टर"), path: h("/doctors/") }, { name, path: h(`/doctors/${d.slug}/`) }]),
      ]} />
      {/* Profile header: photo and key facts. The photograph is never cropped into a wide banner. */}
      <section className="container-x mt-4 lg:mt-6" aria-labelledby="page-title">
        <div className="overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 border-l-[6px] border-l-teal-deep bg-lavender">
          <div className="grid gap-6 p-5 md:grid-cols-[240px_1fr] md:gap-10 md:p-8 lg:grid-cols-[280px_1fr]">
            <div className="relative mx-auto aspect-[442/580] w-full max-w-[280px] overflow-hidden rounded-[var(--radius-card)] bg-white">
              {d.photo && <Image src={d.photo} alt={lang === "hi" ? name : (d.photo_alt ?? d.full_name)} fill priority sizes="280px" className="object-cover object-top" />}
            </div>
            <div className="min-w-0 self-center">
              <nav aria-label={L("Breadcrumb", "पेज का रास्ता")}><ol className="flex flex-wrap items-center gap-1 text-[13px] font-medium text-body">
                <li><Link href={h("/")} className="text-teal-strong hover:underline">{t.common.breadcrumbHome}</Link></li><li aria-hidden>›</li>
                <li><Link href={h("/doctors/")} className="text-teal-strong hover:underline">{t.nav.doctors}</Link></li><li aria-hidden>›</li>
                <li aria-current="page">{name}</li>
              </ol></nav>
              <h1 id="page-title" className="mt-3 text-[clamp(1.8rem,1.3rem+1.8vw,2.7rem)] font-bold leading-tight text-navy">{name}</h1>
              <p className="mt-2 text-[17px] font-semibold text-amber-text">{d.qualifications}</p>
              <p className="mt-1 text-[16px]">{pick(d, "designation", lang)}</p>
              {d.languages && <p className="mt-3 text-[14.5px] text-body">{L("Languages", "भाषाएँ")}: {L(d.languages, "हिन्दी, अंग्रेज़ी")}</p>}
              {facts.length > 0 && <dl className="mt-5 flex flex-wrap gap-2.5">{facts.map((f) => <div key={f.label} className="rounded-md border border-lavender-2 bg-white px-3 py-2"><dt className="text-[11.5px] font-bold uppercase tracking-wide text-muted">{f.label}</dt><dd className="text-[14.5px] font-semibold text-navy">{f.value}</dd></div>)}</dl>}
              {d.specialities.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{d.specialities.map((x) => <li key={x.id}><Link href={h(`/specialities/${x.slug}/`)} className="inline-block rounded-md bg-white px-3 py-1.5 text-[13.5px] font-semibold text-navy hover:bg-lavender-2">{pick(x, "name", lang)}</Link></li>)}</ul>}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={bookHref} className="btn-pill amber !h-12 !px-6"><CalendarCheck className="size-4" aria-hidden />{t.cta.book}</Link>
                <a href={`tel:${s.hospital.phone}`} className="btn-pill outline !h-12"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ContentShell toc={toc} tocLabel={L("On this page", "इस पेज पर")} rail={<>
        <ActionCard lang={lang} title={L(`Consult ${name}`, `${name} से परामर्श`)} body={L("Choose an available date and session. Reception confirms the exact time.", "उपलब्ध तारीख और सत्र चुनें। सही समय रिसेप्शन पक्का करता है।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
        <LinkList title={L("Departments", "विभाग")} links={d.specialities.map((x) => ({ label: pick(x, "name", lang), href: h(`/specialities/${x.slug}/`) }))} />
      </>}>
        <Section id="about" title={L("About", "परिचय")}><Prose paragraphs={pick(d, "bio", lang).split(/\n\n+/)} /></Section>
        <Section id="opd" title={L("OPD schedule", "ओपीडी समय")}>
          <div className="rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5"><OpdSchedule lang={lang} schedules={d.schedules} rows={doctorOpd(d.slug, lang)} note={lang === "hi" ? s.opdHours.hi : s.opdHours.en} /></div>
          <p className="mt-3 text-[14px] text-muted">{L("OPD timings are the doctor's consultation hours. The hospital itself is open 24×7 for emergency ENT care.", "ओपीडी समय डॉक्टर के परामर्श का समय है। इमरजेंसी ईएनटी देखभाल के लिए अस्पताल 24×7 खुला है।")}</p>
        </Section>
        {blocks.map((b) => (
          <Section key={b.id} id={b.id} title={b.title}>
            <ul className="divide-y divide-lavender rounded-[var(--radius-card)] border border-lavender-2 bg-white">
              {b.items.map((x) => <li key={x} className="flex gap-3 px-4 py-3 text-[15px] leading-7"><b.icon className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{x}</li>)}
            </ul>
          </Section>
        ))}
        {p.other_roles?.length ? <p className="mt-8 text-[14px] text-muted">{p.other_roles.join(" ")}</p> : null}
      </ContentShell>
      <CtaBand lang={lang} title={L(`Book a consultation with ${name}`, `${name} के साथ परामर्श बुक करें`)} body={L("Request an appointment online; reception will contact you to confirm.", "ऑनलाइन अपॉइंटमेंट माँगें; पक्का करने के लिए रिसेप्शन आपसे संपर्क करेगा।")} bookHref={bookHref} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
