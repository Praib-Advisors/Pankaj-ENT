import type { Metadata } from "next";
import { MousePointerClick, BookOpenText, CalendarCheck } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getPublishedTreatments } from "@/lib/server/content";
import { PageBanner } from "@/components/site/blocks";
import { AnatomyExplorer } from "@/components/features/anatomy-explorer";
import { REGIONS } from "@/content/anatomy";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/ent-anatomy/", title: lang === "hi" ? "ईएनटी शरीर रचना" : "ENT Anatomy Explorer", description: "Interactive educational guide to the ear, nose and throat, with related conditions and services at Pankaj ENT Hospital." });
}

export default async function Anatomy({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L, hi } = await pageCtx(lang);
  const trs = await getPublishedTreatments(db);
  return (
    <>
      <PageBanner {...pageBanner("anatomy", lang, s.hospital)} image="/media/photo-head-light-exam.webp" imageAlt={L("Doctor examining a patient with a head light", "हेड लाइट से मरीज़ की जाँच करते डॉक्टर")} title={t.nav.anatomy} subtitle={L("Explore how the ear, nose and throat work — for education only.", "कान, नाक और गला कैसे काम करते हैं — आसान भाषा में समझें।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.resources }, { label: t.nav.anatomy }]} />
      {/* How to use */}
      <section className="container-x mt-10" aria-label={L("How to use the explorer", "एक्सप्लोरर का इस्तेमाल कैसे करें")}>
        <ol className="grid gap-3 md:grid-cols-3">
          {[
            [MousePointerClick, L("Pick ear, nose or throat", "कान, नाक या गला चुनें"), L("Then tap a part on the diagram or in the numbered list.", "फिर चित्र में या क्रमांकित सूची में किसी भाग पर टैप करें।")],
            [BookOpenText, L("Read how it works", "जानें यह कैसे काम करता है"), L("See common conditions linked to that part.", "उस भाग से जुड़ी सामान्य स्थितियाँ देखें।")],
            [CalendarCheck, L("Find the right service", "सही सेवा तक पहुँचें"), L("Open the related service page or request an appointment.", "संबंधित सेवा पेज खोलें या अपॉइंटमेंट की रिक्वेस्ट भेजें।")],
          ].map(([I, a, b], n) => {
            const Ic = I as typeof MousePointerClick;
            return <li key={a as string} className="flex items-start gap-4 rounded-[14px] bg-white p-4 shadow-sm"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal/15 text-teal-strong"><Ic className="size-5" aria-hidden /></span><span><span className="block text-[12.5px] font-semibold uppercase tracking-wide text-teal-strong">{L("Step", "चरण")} {n + 1}</span><span className="block text-[16px] font-semibold text-ink">{a as string}</span><span className="mt-0.5 block text-[14px] leading-6">{b as string}</span></span></li>;
          })}
        </ol>
      </section>
      <div className="container-x mt-8"><AnatomyExplorer lang={lang} phone={s.hospital.phone} services={Object.fromEntries(trs.map((x) => [x.slug, { title: pick(x, "short_title", lang), href: h(`/${x.slug}/`) }]))} /></div>
      <section className="container-x mt-16" aria-labelledby="txt-alt">
        <h2 id="txt-alt" className="text-[24px] font-semibold text-ink">{L("All parts at a glance", "सभी भाग एक नज़र में")}</h2>
        <p className="mt-2 text-[15px]">{L("Text version of the explorer, for reading or printing.", "पढ़ने या प्रिंट करने के लिए पूरी जानकारी लिखे हुए रूप में।")}</p>
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-3">
          {(["ear", "nose", "throat"] as const).map((o) => (
            <details key={o} open className="group card overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between bg-lavender px-5 py-4 text-[19px] font-semibold text-navy">{hi ? { ear: "कान", nose: "नाक", throat: "गला" }[o] : { ear: "Ear", nose: "Nose", throat: "Throat" }[o]}<span className="grid size-7 place-items-center rounded-full bg-white text-navy transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
              <dl className="space-y-3 p-5 text-[14.5px] leading-6">{REGIONS.filter((r) => r.organ === o).map((r) => <div key={r.id}><dt className="font-semibold text-ink">{hi ? r.nameHi : r.name}</dt><dd>{hi ? r.textHi : r.text}</dd></div>)}</dl>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
