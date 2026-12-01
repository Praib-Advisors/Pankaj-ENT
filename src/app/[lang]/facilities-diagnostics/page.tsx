import Image from "next/image";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getFacilities, getEquipment } from "@/lib/server/content";
import { PageBanner, SectionHeading, Notice, SplitButton } from "@/components/site/blocks";
import { ClickVideo } from "@/components/features/click-video";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/facilities-diagnostics/", title: lang === "hi" ? "सुविधाएँ एवं जाँच" : "Facilities & Diagnostics", description: "Audiology (PTA, impedance, free-field, OAE, BERA), vertigo work-up, ENT endoscopy and operation theatre equipment at Pankaj ENT Hospital, Lucknow.", image: "/media/ot-wide.webp" });
}

export default async function Facilities({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, t, h, L } = await pageCtx(lang);
  const [facilities, equipment] = await Promise.all([getFacilities(db), getEquipment(db)]);
  const groups = [
    { id: "diagnostic", title: L("Diagnostics", "जाँच") }, { id: "clinic", title: L("Clinics", "क्लिनिक") }, { id: "surgical", title: L("Surgical", "सर्जिकल") }, { id: "support", title: L("Patient support", "मरीज़ सहायता") },
  ];
  return (
    <>
      <PageBanner title={t.nav.facilities} subtitle={L("Hearing and balance testing, endoscopy, and an equipped ENT operation theatre.", "श्रवण व संतुलन जाँच, एंडोस्कोपी और सुसज्जित ईएनटी ऑपरेशन थिएटर।")} image="/media/photo-head-light-exam.webp" imageAlt={L("ENT examination using an LED headlight", "एलईडी हेडलाइट से ईएनटी जाँच")} imagePosition="50% 35%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.facilities }]} />

      <section className="container-x mt-14 grid items-center gap-10 lg:grid-cols-2">
        <div className="reveal">
          <span className="eyebrow">{L("Audiology & vertigo", "ऑडियोलॉजी एवं वर्टिगो")}</span>
          <h2 className="h-section">{L("Evaluation for hearing-impaired and vertigo patients", "श्रवण-बाधित व वर्टिगो मरीज़ों का मूल्यांकन")}</h2>
          <p className="lead mt-5">{L("The hospital offers Pure Tone Audiometry (PTA), impedance and free-field audiometry, Otoacoustic Emissions (OAE) and BERA to evaluate hearing problems, including hearing assessment of newborn infants, and a complete work-up for patients with vertigo. A Speech Therapist and an Auditory Verbal Trainer (AVT) are part of the team.", "अस्पताल में प्योर टोन ऑडियोमेट्री, इम्पीडेंस व फ्री-फ़ील्ड ऑडियोमेट्री, OAE और BERA जाँच उपलब्ध है, नवजात शिशुओं की श्रवण जाँच सहित, तथा वर्टिगो की पूरी जाँच। टीम में स्पीच थेरेपिस्ट और ऑडिटरी वर्बल ट्रेनर हैं।")}</p>
          <p className="mt-3 text-[13px] text-muted">{L("Source: pankajent.com/case-details/ (former 'Case Details' page).", "स्रोत: pankajent.com/case-details/")}</p>
        </div>
        <ClickVideo src="/media/video/vertigo-clinic.mp4" poster="/media/procedure-room.webp" title={L("Vertigo clinic walkthrough", "वर्टिगो क्लिनिक")} />
      </section>

      {groups.map((g) => {
        const items = facilities.filter((f) => f.category === g.id);
        if (!items.length) return null;
        return (
          <section key={g.id} className="container-x mt-16" aria-labelledby={`g-${g.id}`}>
            <h2 id={`g-${g.id}`} className="mb-6 text-[28px] font-normal text-ink">{g.title}</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((f) => (
                <article key={f.slug} id={f.slug} className="reveal scroll-mt-28 overflow-hidden rounded-[14px] bg-white shadow-sm">
                  <div className="relative aspect-[3/2]"><Image src={f.image ?? "/media/ot-wide.webp"} alt={pick(f, "name", lang)} fill sizes="(min-width:1024px) 420px, 100vw" className="object-cover" /></div>
                  <div className="p-5"><h3 className="text-[19px] font-semibold text-ink">{pick(f, "name", lang)}</h3><p className="mt-2 text-[15px] leading-7">{pick(f, "summary", lang)}</p></div>
                </article>
              ))}
            </div>
          </section>
        );
      })}

      <section id="equipment" className="container-x mt-20 scroll-mt-28">
        <div className="panel bg-white px-5 py-12 md:px-12">
          <SectionHeading eyebrow={t.nav.equipment} title={L("Operation Theatre & Endoscopy Equipment", "ऑपरेशन थिएटर एवं एंडोस्कोपी उपकरण")} body={L("Equipment listed on the hospital's existing website. Each item will be marked as confirmed once the hospital verifies the current make and model.", "अस्पताल की वेबसाइट पर सूचीबद्ध उपकरण। अस्पताल द्वारा वर्तमान मेक व मॉडल की पुष्टि पर प्रत्येक को 'पुष्ट' चिह्नित किया जाएगा।")} />
          <div className="mt-10 space-y-5">
            {equipment.map((e, i) => (
              <article key={e.slug} id={e.slug} className={`reveal grid scroll-mt-28 items-center gap-6 rounded-[14px] border border-lavender p-4 ${e.image ? (i % 2 ? "md:grid-cols-[1fr_280px]" : "md:grid-cols-[280px_1fr]") : ""}`}>
                {e.image && <div className={`relative aspect-[4/3] overflow-hidden rounded-[10px] ${i % 2 ? "md:order-2" : ""}`}><Image src={e.image} alt={L("Photograph from the hospital's operation theatre", "अस्पताल के ऑपरेशन थिएटर का चित्र")} fill sizes="280px" className="object-cover" /></div>}
                <div>
                  <h3 className="text-[21px] font-semibold text-ink">{e.name}{e.manufacturer && <span className="text-[16px] font-medium text-teal-strong"> · {e.manufacturer}</span>}</h3>
                  <p className="mt-2 text-[15.5px] leading-7">{e.description}</p>
                  {e.used_for && <p className="mt-2 flex items-center gap-2 text-[14.5px] text-ink"><Check className="size-4 text-teal-strong" aria-hidden />{L("Used for", "उपयोग")}: {e.used_for}</p>}
                  <p className="mt-2 text-[12.5px] text-muted">{e.hospital_confirmed ? L("Confirmed by the hospital.", "अस्पताल द्वारा पुष्ट।") : `${L("Source", "स्रोत")}: ${e.source_note}`}</p>
                </div>
              </article>
            ))}
          </div>
          <Notice className="mt-8">{L("Photographs show the hospital's facilities; they are not necessarily images of the specific device described alongside.", "चित्र अस्पताल की सुविधाओं के हैं; ज़रूरी नहीं कि वे साथ वर्णित विशिष्ट उपकरण के हों।")}</Notice>
          <div className="mt-8 text-center"><SplitButton href={h("/book-appointment/")}>{t.cta.book}</SplitButton></div>
        </div>
      </section>
    </>
  );
}
