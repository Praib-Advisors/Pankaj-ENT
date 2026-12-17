import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import Link from "next/link";
import { CardPic, FACILITY_ICON, isWeakImage, facilityServicePath , hasPicture } from "@/components/site/card-pic";
import type { Metadata } from "next";
import { Check, Stethoscope } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getFacilities, getEquipment } from "@/lib/server/content";
import { PageBanner, SectionHeading, SplitButton } from "@/components/site/blocks";
import { ClickVideo } from "@/components/features/click-video";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/facilities-diagnostics/", title: lang === "hi" ? "सुविधाएँ और जाँच" : "Facilities & Diagnostics", description: "Audiology (PTA, impedance, free-field, OAE, BERA), vertigo work-up, ENT endoscopy and operation theatre equipment at Pankaj ENT Hospital, Lucknow.", image: "/media/ot-wide.webp" });
}

export default async function Facilities({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const [facilities, equipment] = await Promise.all([getFacilities(db), getEquipment(db)]);
  const groups = [
    { id: "diagnostic", title: L("Diagnostics", "जाँच") }, { id: "clinic", title: L("Clinics", "क्लिनिक") }, { id: "surgical", title: L("Surgical", "सर्जिकल") }, { id: "support", title: L("Patient support", "मरीज़ मदद") },
  ];
  const cards = groups.flatMap((g) => facilities.filter((f) => f.category === g.id && f.slug !== "medical-store").sort((a, b) => Number(hasPicture(b.image)) - Number(hasPicture(a.image))).map((f) => ({ f, g })));
  // Wide screens: five or three per row, whichever divides the count, so the last row is full.
  const wide = cards.length % 5 === 0 ? "xl:basis-[calc((100%-5rem)/5)]" : cards.length % 4 === 0 ? "xl:basis-[calc((100%-3.75rem)/4)]" : "lg:basis-[calc((100%-2.5rem)/3)]";
  return (
    <>
      <PageBanner {...pageBanner("facilities", lang, s.hospital)} title={t.nav.facilities} subtitle={L("Hearing and balance testing, endoscopy, and an equipped ENT operation theatre.", "सुनने और बैलेंस की जाँच, एंडोस्कोपी और अच्छी मशीनों वाला ईएनटी ऑपरेशन थिएटर।")} image="/media/photo-head-light-exam.webp" imageAlt={L("ENT examination using an LED headlight", "एलईडी हेडलाइट से ईएनटी जाँच")} imagePosition="50% 35%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.facilities }]} />

      <section className="container-x mt-14 grid items-center gap-10 lg:grid-cols-2">
        <div className="reveal">
          <h2 className="h-section">{L("Evaluation for hearing-impaired and vertigo patients", "कम सुनने वाले और चक्कर के मरीज़ों की जाँच")}</h2>
          <p className="lead mt-5">{L("The hospital offers Pure Tone Audiometry (PTA), impedance and free-field audiometry, Otoacoustic Emissions (OAE) and BERA to evaluate hearing problems, including hearing assessment of newborn infants, and a complete work-up for patients with vertigo. A Speech Therapist and an Auditory Verbal Trainer (AVT) are part of the team.", "अस्पताल में प्योर टोन ऑडियोमेट्री, इम्पीडेंस और फ्री-फ़ील्ड ऑडियोमेट्री, OAE और BERA जाँच उपलब्ध है, नवजात बच्चों के सुनने की जाँच भी, और वर्टिगो की पूरी जाँच। टीम में स्पीच थेरेपिस्ट और ऑडिटरी वर्बल ट्रेनर हैं।")}</p>
        </div>
        <ClickVideo src="/media/video/vertigo-clinic.mp4" poster="/media/procedure-room.webp" title={L("Vertigo clinic walkthrough", "वर्टिगो क्लिनिक")} />
      </section>

      {/* One even grid for every facility (grouped by category, labelled on each card), so no row is left half-empty. */}
      <section className="container-x mt-16" aria-labelledby="fac-title">
        <SectionHeading id="fac-title" eyebrow={L("Facilities", "सुविधाएँ")} title={L("Diagnostics, Clinics & Surgical Care", "जाँच, क्लिनिक और सर्जिकल देखभाल")} />
        <div className="mt-10 flex flex-wrap justify-center gap-5">
          {/* The medical store has no photograph, so it is not shown as a picture card here (the hospital asked for this). */}
          {cards.map(({ f, g }) => (
            <article key={f.slug} id={f.slug} className={`reveal flex scroll-mt-28 basis-full flex-col overflow-hidden rounded-[14px] bg-white shadow-sm sm:basis-[calc((100%-1.25rem)/2)] ${wide}`}>
              <FacilityCardLink href={facilityServicePath(f.slug) && h(facilityServicePath(f.slug)!)}>
              {hasPicture(f.image) && (<div className="relative aspect-[4/3]"><CardPic src={f.image} alt={photoAlt(f.image, lang, pick(f, "name", lang))} icon={FACILITY_ICON[f.slug] ?? "hospital"} sizes="(min-width:1280px) 250px, (min-width:640px) 50vw, 100vw" /></div>)}
              <div className="flex-1 p-5">
                <span className="text-[12px] font-semibold uppercase tracking-wide text-teal-strong">{g.title}</span>
                <h3 className="mt-1 text-[18px] font-semibold leading-snug text-ink group-hover:text-navy">{pick(f, "name", lang)}</h3>
                <p className="mt-2 text-[14.5px] leading-6">{pick(f, "summary", lang)}</p>
              </div>
              </FacilityCardLink>
            </article>
          ))}
        </div>
      </section>

      <section id="equipment" className="container-x mt-20 scroll-mt-28">
        <div className="panel bg-white px-5 py-12 md:px-12">
          <SectionHeading eyebrow={t.nav.equipment} title={L("Operation Theatre & Endoscopy Equipment", "ऑपरेशन थिएटर और एंडोस्कोपी उपकरण")} />
          {/* Picture on top and details below on phones and in the two-column grid; side by side only where a card is wide enough. */}
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {equipment.map((e) => (
              <article key={e.slug} id={e.slug} className="reveal grid scroll-mt-28 content-start gap-4 rounded-[14px] border border-lavender p-4 sm:p-5 md:grid-cols-[220px_1fr] md:items-start md:gap-5 lg:grid-cols-1 xl:grid-cols-[200px_1fr]">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-lavender md:aspect-[4/3]">
                  {e.image ? <Image src={e.image} alt={L(`${pick(e, "name", "en")} in the operation theatre`, `ऑपरेशन थिएटर में ${pick(e, "name", "hi")}`)} fill sizes="(min-width:1280px) 200px, (min-width:768px) 220px, 100vw" className={isWeakImage(e.image) ? "object-contain" : "object-cover"} /> : <span className="grid size-full place-items-center text-navy"><Stethoscope className="size-10" aria-hidden /></span>}
                </div>
                <div className="min-w-0">
                  <h3 className="text-[18px] font-semibold leading-snug text-ink sm:text-[20px]">{pick(e, "name", lang)}{e.manufacturer && <span className="block whitespace-nowrap text-[15px] font-medium text-teal-strong sm:inline"><span className="hidden sm:inline"> · </span>{e.manufacturer}</span>}</h3>
                  <p className="mt-2 text-[14.5px] leading-6 sm:text-[15.5px] sm:leading-7">{pick(e, "description", lang)}</p>
                  {e.used_for && <p className="mt-2 flex items-start gap-2 text-[14px] text-ink"><Check className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden />{L("Used for", "इस्तेमाल")}: {pick(e, "used_for", lang)}</p>}
                </div>
              </article>
            ))}
          </div>
          <div className="mt-8 text-center"><SplitButton href={h("/book-appointment/")}>{t.cta.book}</SplitButton></div>
        </div>
      </section>
    </>
  );
}

/** A facility card's content, linked to its service page when it has one. */
function FacilityCardLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  return href ? <Link href={href} className="group flex flex-1 flex-col">{children}</Link> : <>{children}</>;
}
