import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getSpecialities } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { CtaBand } from "@/components/site/page-kit";
import { CONDITIONS } from "@/content/conditions";
import { ConditionsFinder } from "@/components/features/conditions-finder";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/conditions/", title: lang === "hi" ? "कान, नाक और गले की बीमारियाँ" : "ENT Diseases & Conditions", description: lang === "hi" ? "कान, नाक, गले और सिर-गर्दन की आम बीमारियाँ: लक्षण, कारण, जाँच और इलाज के विकल्प।" : "Common ear, nose, throat and head & neck conditions: symptoms, causes, diagnosis and treatment options.", noindex: !CONDITIONS.some((c) => c.approved) });
}

export default async function Conditions({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, hi, L } = await pageCtx(lang);
  const specialities = await getSpecialities(db);
  const groups = specialities.map((sp) => ({ sp, items: CONDITIONS.filter((c) => c.speciality === sp.slug).sort((a, b) => (hi ? a.nameHi : a.name).localeCompare(hi ? b.nameHi : b.name, lang)) })).filter((g) => g.items.length);
  return (
    <>
      <PageBanner title={L("Diseases & Conditions", "बीमारियाँ और समस्याएँ")} subtitle={L("Clear information about common ENT conditions: what they are, symptoms, causes, diagnosis, treatment and when to see a doctor.", "कान, नाक और गले की आम बीमारियों की साफ़ जानकारी: क्या है, लक्षण, कारण, जाँच, इलाज और डॉक्टर को कब दिखाएँ।")}
        actions={[{ label: t.nav.symptomGuide, href: h("/symptom-guide/"), icon: <Compass aria-hidden /> }]}
        crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: L("Diseases & Conditions", "बीमारियाँ और समस्याएँ") }]} />
      <div className="container-x mt-8 md:mt-12">
        <ConditionsFinder items={CONDITIONS.map((c) => ({ name: hi ? c.nameHi : c.name, sort: c.name, href: h(`/conditions/${c.slug}/`) })).sort((x, y) => x.sort.localeCompare(y.sort))}
          labels={{ byLetter: L("Find diseases & conditions by first letter", "पहले अक्षर से बीमारी और समस्या खोजें"), search: L("Search diseases and conditions", "बीमारी और समस्या खोजें"), placeholder: L("Search", "खोजें"), help: L(`${CONDITIONS.length} ear, nose, throat, hearing, balance, voice, head and neck, and children's ENT conditions, explained in plain language.`, `कान, नाक, गला, सुनना, बैलेंस, आवाज़, सिर-गर्दन और बच्चों की ${CONDITIONS.length} ईएनटी बीमारियाँ, आसान भाषा में।`), empty: L("No condition matches. Try another word or call the hospital.", "कोई बीमारी नहीं मिली। दूसरा शब्द आज़माएँ या अस्पताल को कॉल करें।"), emptyLetter: L("No ENT condition in our library starts with {l}. Try another letter or the search box.", "हमारी सूची में {l} से शुरू होने वाली कोई ईएनटी बीमारी नहीं है। दूसरा अक्षर या खोज आज़माएँ।"), all: L("Browse by department below", "नीचे विभाग के अनुसार देखें"), allHref: "#by-department" }} />
        <div id="by-department" className="scroll-mt-32" />
        <nav aria-label={L("Departments", "विभाग")} className="-mx-4 mt-8 overflow-x-auto px-4 scrollbar-none">
          <ul className="flex w-max gap-2">{groups.map((g) => <li key={g.sp.slug}><a href={`#${g.sp.slug}`} className="block whitespace-nowrap rounded-md border border-lavender-2 bg-white px-3 py-2 text-[14px] font-semibold text-navy hover:bg-lavender">{pick(g.sp, "name", lang)} <span className="text-muted">({g.items.length})</span></a></li>)}</ul>
        </nav>
        <div className="mt-10 space-y-14">
          {groups.map((g) => (
            <section key={g.sp.slug} id={g.sp.slug} aria-labelledby={`g-${g.sp.slug}`} className="scroll-mt-32">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><h2 id={`g-${g.sp.slug}`} className="text-[clamp(1.3rem,1.1rem+0.7vw,1.65rem)] font-bold text-navy">{pick(g.sp, "name", lang)}</h2></div>
                <Link href={h(`/specialities/${g.sp.slug}/`)} className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-teal-strong hover:underline">{L("Department page", "विभाग का पेज")}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((c) => (
                  <li key={c.slug}>
                    <Link href={h(`/conditions/${c.slug}/`)} className="group flex h-full flex-col rounded-[var(--radius-card)] border border-lavender-2 bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card)]">
                      <span className="text-[17px] font-bold text-navy group-hover:text-teal-strong">{hi ? c.nameHi : c.name}</span>
                      <span className="mt-0.5 text-[13px] font-medium text-muted">{hi ? c.akaHi : c.aka}</span>
                      <span className="mt-3 line-clamp-3 flex-1 text-[14.5px] leading-6">{hi ? c.summaryHi : c.summary}</span>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-strong">{L("Read more", "और पढ़ें")}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <CtaBand lang={lang} title={L("Not sure what your symptoms mean?", "समझ नहीं आ रहा कि लक्षण किस वजह से हैं?")} body={L("Use the symptom guide, ask the ENT Assistant, or book a consultation with the ENT specialist.", "सिम्पटम गाइड देखें, ENT असिस्टेंट से पूछें, या ईएनटी विशेषज्ञ से परामर्श बुक करें।")} bookHref={`${h("/book-appointment/")}?from=conditions`} phone={s.hospital.phone} phoneDisplay={s.hospital.phoneDisplay} />
    </>
  );
}
