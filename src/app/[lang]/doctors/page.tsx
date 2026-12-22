import Image from "@/components/ui/photo";
import type { Metadata } from "next";
import Link from "next/link";
import { HOSPITAL_FACTS, doctorOpd } from "@/content/site";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDoctors, getDoctorSchedules, getDoctorSpecialityMap, getSpecialities } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { OpdSchedule } from "@/components/site/opd-schedule";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/doctors/", title: lang === "hi" ? "ईएनटी विशेषज्ञ और सर्जन, लखनऊ" : "ENT Specialist & ENT Surgeon in Lucknow", description: lang === "hi" ? "पंकज ईएनटी अस्पताल, लखनऊ के कान, नाक और गले के डॉक्टर: ईएनटी सर्जन, एनेस्थेटिस्ट और डेंटल सर्जन, ओपीडी समय के साथ।" : "Ear, nose and throat doctors at Pankaj ENT Hospital, Lucknow: ENT specialist and surgeon, anaesthetist and dental surgeon, with OPD timings." });
}

export default async function Doctors({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const [doctors, schedules, map, specs] = await Promise.all([getDoctors(db), getDoctorSchedules(db), getDoctorSpecialityMap(db), getSpecialities(db)]);
  return (
    <>
      <PageBanner {...pageBanner("doctors", lang, s.hospital)} title={L("Doctors & OPD Schedule", "डॉक्टर और ओपीडी समय")} subtitle={L("Verified doctor profiles and OPD timings maintained in one place.", "डॉक्टरों की जानकारी और ओपीडी समय एक ही जगह पर।")} image="/media/photo-director-desk.webp" imageAlt={L("Dr. Pankaj Srivastava at his desk in the consultation room", "डॉ. पंकज श्रीवास्तव अपने कंसल्टेशन रूम की मेज़ पर")} imagePosition="55% 40%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.doctors }]} />
      <div className="container-x mt-14 space-y-8">
        {doctors.map((d) => (
          <article key={d.id} className="grid overflow-hidden rounded-[var(--radius-panel)] border border-lavender-2 bg-white md:grid-cols-[300px_1fr]">
            <div className="relative aspect-[442/580] md:aspect-auto md:min-h-[420px]"><Image src={d.photo ?? ""} alt={lang === "hi" ? pick(d, "full_name", lang) : (d.photo_alt ?? d.full_name)} fill sizes="320px" className="object-cover object-[50%_20%]" /></div>
            <div className="min-w-0 p-6 md:p-9">
              <h2 className="text-[clamp(1.5rem,1.2rem+1vw,1.9rem)] font-bold text-navy">{pick(d, "full_name", lang)}</h2>
              <p className="mt-1 text-[17px] font-medium text-teal-strong">{d.qualifications}{d.slug === "dr-pankaj-srivastava" && (lang === "hi" ? ` · ${HOSPITAL_FACTS.experienceYears} साल का अनुभव` : ` · ${HOSPITAL_FACTS.experienceYears} years of experience`)}</p>
              <p className="mt-1 text-[15.5px] text-ink">{pick(d, "designation", lang)}</p>
              <div className="mt-4 flex flex-wrap gap-2">{map.filter((m) => m.doctor_id === d.id).map((m) => { const sp = specs.find((x) => x.id === m.speciality_id); return sp ? <span key={sp.id} className="rounded-md bg-lavender px-3 py-1 text-[13px] font-medium text-navy">{pick(sp, "name", lang)}</span> : null; })}</div>
              <dl className="mt-5 grid gap-3 text-[14.5px] sm:grid-cols-2">
                <div className="rounded-md bg-lavender p-3"><dt className="text-body">{L("Languages", "भाषाएँ")}</dt><dd className="font-medium text-ink">{lang === "hi" ? "हिन्दी, अंग्रेज़ी" : d.languages}</dd></div>
                <div className="rounded-md bg-lavender p-3"><dt className="text-body">{L("Medical registration", "मेडिकल रजिस्ट्रेशन")}</dt><dd className="font-medium text-ink">{d.registration_number ? `${d.registration_council ?? ""} ${d.registration_number}` : L("To be updated", "जल्द अपडेट होगा")}</dd></div>
              </dl>
              <div className="mt-5 rounded-[12px] border border-lavender p-4"><OpdSchedule lang={lang} schedules={schedules.filter((x) => x.doctor_id === d.id)} rows={doctorOpd(d.slug, lang)} note={lang === "hi" ? s.opdHours.hi : s.opdHours.en} /></div>
              <div className="mt-6 flex flex-wrap gap-4"><Link href={d.accepts_online_booking === 1 ? h(`/book-appointment/?doctor=${d.id}&from=doctors`) : d.slug === "dr-sunny-kumar" ? h("/dental-care/#dental-appointment") : h("/contact-us/?topic=callback#enquiry")} className="btn-pill amber">{d.accepts_online_booking === 1 ? t.cta.book : d.slug === "dr-sunny-kumar" ? L("Book Dental Visit", "डेंटल अपॉइंटमेंट") : L("Request Callback", "कॉल बैक")}</Link><Link href={h(`/doctors/${d.slug}/`)} className="btn-pill outline">{t.cta.viewProfile}</Link></div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
