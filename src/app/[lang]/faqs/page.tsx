import type { Metadata } from "next";
import Link from "next/link";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getAllPublishedFaqs, getPublishedTreatments } from "@/lib/server/content";
import { PageBanner, JsonLd } from "@/components/site/blocks";
import { pageMetadata, faqJsonLd } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/faqs/", title: lang === "hi" ? "सामान्य प्रश्न" : "Frequently Asked Questions", description: "Answers about appointments, OPD timings, location, insurance, departments and ENT treatments at Pankaj ENT Hospital, Lucknow." });
}

export default async function Faqs({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const [faqs, trs] = await Promise.all([getAllPublishedFaqs(db), getPublishedTreatments(db)]);
  const cats: [string, string][] = [["appointment", L("Appointments", "अपॉइंटमेंट")], ["timings", L("Timings", "समय")], ["location", L("Location", "स्थान")], ["insurance", L("Insurance", "बीमा")], ["departments", L("Departments", "विभाग")], ["patient_care", L("Patient care", "मरीज़ देखभाल")]];
  const general = faqs.filter((f) => !f.treatment_id);
  return (
    <>
      <JsonLd data={faqJsonLd(general.map((f) => ({ question: f.question, answer: f.answer })))} />
      <PageBanner {...pageBanner("faqs", lang, s.hospital)} title={t.nav.faqs} subtitle={L("Practical answers about visiting and treatment at the hospital.", "अस्पताल में विज़िट व उपचार से जुड़े व्यावहारिक उत्तर।")} image="/media/photo-consultation.webp" imageAlt={L("Dr. Pankaj Srivastava explaining findings to a patient", "डॉ. पंकज श्रीवास्तव मरीज़ को जाँच के परिणाम समझाते हुए")} imagePosition="50% 30%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.faqs }]} />
      <div className="container-x mt-12 grid gap-10 lg:grid-cols-[260px_1fr]">
        <nav aria-label={L("FAQ categories", "श्रेणियाँ")} className="lg:sticky lg:top-[110px] lg:self-start">
          <ul className="flex flex-wrap gap-2 lg:flex-col">
            {cats.map(([id, label]) => <li key={id}><a href={`#${id}`} className="block rounded-[8px] bg-white px-4 py-2.5 text-[15px] font-medium text-navy shadow-sm hover:bg-lavender">{label}</a></li>)}
            <li><a href="#treatments" className="block rounded-[8px] bg-white px-4 py-2.5 text-[15px] font-medium text-navy shadow-sm hover:bg-lavender">{L("Treatments", "उपचार")}</a></li>
          </ul>
        </nav>
        <div className="space-y-12">
          {cats.map(([id, label]) => {
            const list = general.filter((f) => f.category === id);
            if (!list.length) return null;
            return (
              <section key={id} id={id} className="scroll-mt-28" aria-labelledby={`fh-${id}`}>
                <h2 id={`fh-${id}`} className="mb-4 text-[24px] font-semibold text-ink">{label}</h2>
                <div className="space-y-3">{list.map((f) => <details key={f.id} className="group rounded-[12px] bg-white shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-ink">{pick(f, "question", lang)}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-navy group-open:rotate-45" aria-hidden>+</span></summary><p className="px-5 pb-5 leading-7">{pick(f, "answer", lang)}</p></details>)}</div>
              </section>
            );
          })}
          <section id="treatments" className="scroll-mt-28">
            <h2 className="mb-4 text-[24px] font-semibold text-ink">{L("Treatment FAQs", "उपचार संबंधी प्रश्न")}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {trs.map((x) => { const n = faqs.filter((f) => f.treatment_id === x.id).length; return n ? <li key={x.slug}><Link href={h(`/${x.slug}/#faq-h`)} className="flex justify-between rounded-[10px] bg-white p-4 font-medium text-ink shadow-sm hover:text-navy">{pick(x, "short_title", lang)}<span className="text-[13px] text-body">{n} {L("questions", "प्रश्न")}</span></Link></li> : null; })}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
