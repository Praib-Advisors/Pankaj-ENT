import Image from "next/image";
import type { Metadata } from "next";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDoctors, getDoctorSchedules, getDoctorSpecialityMap, getSpecialities } from "@/lib/server/content";
import { PageBanner, SplitButton, Notice } from "@/components/site/blocks";
import { OpdSchedule } from "@/components/site/opd-schedule";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/doctors/", title: lang === "hi" ? "डॉक्टर एवं ओपीडी" : "Doctors & OPD Schedule", description: "ENT specialists at Pankaj ENT Hospital, Lucknow, with qualifications, roles, languages and OPD schedule." });
}

export default async function Doctors({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [doctors, schedules, map, specs] = await Promise.all([getDoctors(db), getDoctorSchedules(db), getDoctorSpecialityMap(db), getSpecialities(db)]);
  return (
    <>
      <PageBanner title={L("Doctors & OPD Schedule", "डॉक्टर एवं ओपीडी समय")} subtitle={L("Verified doctor profiles and OPD timings maintained in one place.", "सत्यापित डॉक्टर प्रोफ़ाइल और ओपीडी समय एक ही स्थान पर।")} image="/media/photo-team.webp" imageAlt={L("Dr. Pankaj Srivastava with members of the hospital team", "डॉ. पंकज श्रीवास्तव अस्पताल टीम के साथ")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.doctors }]} />
      <div className="container-x mt-14 space-y-8">
        {doctors.map((d) => (
          <article key={d.id} className="reveal grid overflow-hidden rounded-[18px] bg-white shadow-[var(--shadow-card)] md:grid-cols-[320px_1fr]">
            <div className="relative aspect-[442/580] md:aspect-auto md:min-h-[420px]"><Image src={d.photo ?? ""} alt={d.photo_alt ?? d.full_name} fill sizes="320px" className="object-cover object-[50%_20%]" /></div>
            <div className="min-w-0 p-6 md:p-9">
              <h2 className="text-[28px] font-semibold text-ink">{pick(d, "full_name", lang)}</h2>
              <p className="mt-1 text-[17px] font-medium text-teal-strong">{d.qualifications}</p>
              <p className="mt-1 text-[15.5px] text-ink">{pick(d, "designation", lang)}</p>
              <div className="mt-4 flex flex-wrap gap-2">{map.filter((m) => m.doctor_id === d.id).map((m) => { const sp = specs.find((x) => x.id === m.speciality_id); return sp ? <span key={sp.id} className="rounded-full bg-lavender px-3 py-1 text-[13px] font-medium text-navy">{pick(sp, "name", lang)}</span> : null; })}</div>
              <dl className="mt-5 grid gap-3 text-[14.5px] sm:grid-cols-2">
                <div className="rounded-[10px] bg-page p-3"><dt className="text-body">{L("Languages", "भाषाएँ")}</dt><dd className="font-medium text-ink">{d.languages}</dd></div>
                <div className="rounded-[10px] bg-page p-3"><dt className="text-body">{L("Medical registration", "चिकित्सा पंजीकरण")}</dt><dd className="font-medium text-ink">{d.registration_number ? `${d.registration_council ?? ""} ${d.registration_number}` : L("To be confirmed by the hospital", "पुष्टि होनी है")}</dd></div>
              </dl>
              <div className="mt-5 rounded-[12px] border border-lavender p-4"><OpdSchedule lang={lang} schedules={schedules.filter((x) => x.doctor_id === d.id)} note={s.opdHours} /></div>
              <div className="mt-6 flex flex-wrap gap-4"><SplitButton href={h(`/doctors/${d.slug}/`)}>{t.cta.viewProfile}</SplitButton><SplitButton href={h("/book-appointment/")} variant="outline">{t.cta.book}</SplitButton></div>
            </div>
          </article>
        ))}
        <Notice>{L("Only doctors whose details have been verified by the hospital are listed. Additional consultants will be added after verification of qualifications and medical registration.", "केवल वे डॉक्टर सूचीबद्ध हैं जिनके विवरण अस्पताल द्वारा सत्यापित हैं। योग्यता व पंजीकरण सत्यापन के बाद अन्य परामर्शदाता जोड़े जाएँगे।")}</Notice>
      </div>
    </>
  );
}
