import { CardPic, FACILITY_ICON } from "@/components/site/card-pic";
import { cn, cardGrid } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Ear, Wind, MicVocal, Activity, Phone } from "lucide-react";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getPublishedTreatments, getFacilities, getFaqDigest } from "@/lib/server/content";
import { FaqSection } from "@/components/site/faq-section";
import { PageBanner, SectionHeading, SplitButton, JsonLd } from "@/components/site/blocks";
import { pageMetadata, faqJsonLd } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/ent-diagnostic-services/", title: lang === "hi" ? "ईएनटी जाँच सेवाएँ" : "ENT Diagnostic Services in Lucknow", description: "ENT tests at Pankaj ENT Hospital, Lucknow: audiometry, impedance, OAE, BERA, nasal and flexible endoscopy, laryngoscopy, stroboscopy, VNG, allergy test and sleep study.", image: "/media/photo-audiometer.webp" });
}

// Tests listed on the hospital's services board (DSC_4316) and, for speech and free-field audiometry, on pankajent.com. Charges are not published until confirmed by the hospital.
const TESTS = (L: (en: string, hi: string) => string) => [
  { icon: Ear, title: L("Hearing & ear", "श्रवण एवं कान"), items: [
    [L("Pure tone audiometry (PTA)", "प्योर टोन ऑडियोमेट्री (PTA)"), L("Finds the softest sounds you can hear at different pitches.", "अलग-अलग आवृत्तियों पर सबसे धीमी सुनाई देने वाली ध्वनि पता करता है।")],
    [L("Impedance audiometry (tympanometry)", "इम्पीडेंस ऑडियोमेट्री (टिम्पेनोमेट्री)"), L("Checks eardrum movement, middle-ear pressure and fluid behind the eardrum.", "कान के पर्दे की गति, मध्य कान का दबाव और पर्दे के पीछे का द्रव जाँचता है।")],
    [L("OAE (otoacoustic emissions)", "OAE (ओटोअकूस्टिक एमिशन)"), L("Records the inner ear's response to sound; a quick screen for newborns and children.", "ध्वनि पर आंतरिक कान की प्रतिक्रिया रिकॉर्ड करता है; नवजात व बच्चों हेतु त्वरित जाँच।")],
    [L("BERA / ABR (brainstem evoked response audiometry)", "BERA / ABR (ब्रेनस्टेम रिस्पॉन्स ऑडियोमेट्री)"), L("Tests the hearing nerve pathway without needing a response; useful in infants.", "मरीज़ की प्रतिक्रिया के बिना श्रवण तंत्रिका मार्ग की जाँच; शिशुओं में उपयोगी।")],
    [L("Hearing assessment & tinnitus matching", "श्रवण मूल्यांकन एवं टिनिटस मैचिंग"), L("Detailed hearing evaluation and assessment of ringing in the ears.", "विस्तृत श्रवण मूल्यांकन और कान में आवाज़ की जाँच।")],
    [L("Ear endoscopy (otoendoscopy)", "कान की एंडोस्कोपी (ओटोएंडोस्कोपी)"), L("Magnified camera view of the ear canal and eardrum.", "कान की नली व पर्दे का कैमरे से बड़ा दृश्य।")],
    [L("Otoscopy", "ओटोस्कोपी"), L("First look at the ear canal and eardrum with a lighted instrument.", "रोशनी वाले उपकरण से कान की नली और पर्दे की शुरुआती जाँच।")],
    [L("Speech audiometry", "स्पीच ऑडियोमेट्री"), L("Checks how clearly you hear and understand words.", "शब्द कितने साफ़ सुनाई देते और समझ आते हैं, यह जाँचता है।")],
    [L("Free-field audiometry", "फ्री-फ़ील्ड ऑडियोमेट्री"), L("Sounds are played through speakers; useful for young children and hearing-aid users.", "स्पीकर से ध्वनि सुनाई जाती है; छोटे बच्चों और हियरिंग एड उपयोगकर्ताओं हेतु उपयोगी।")],
    [L("Newborn hearing screening", "नवजात श्रवण स्क्रीनिंग"), L("OAE, with BERA when needed, to find hearing loss early.", "सुनने की कमी जल्दी पहचानने हेतु OAE और आवश्यकता होने पर BERA।")],
    [L("Ear CT (temporal bone)", "कान का सीटी स्कैन (टेम्पोरल बोन)"), L("CT imaging of the ear when the ENT specialist advises it, for example before ear surgery.", "ईएनटी विशेषज्ञ की सलाह पर कान की सीटी इमेजिंग, जैसे कान की सर्जरी से पहले।")],
    [L("Hearing aid trial", "हियरिंग एड ट्रायल"), L("Try a hearing aid after your hearing test, before you decide.", "श्रवण जाँच के बाद, निर्णय से पहले हियरिंग एड आज़माएँ।")],
  ] },
  { icon: Activity, title: L("Balance", "संतुलन"), items: [
    [L("Hearing & balance assessment", "श्रवण एवं संतुलन मूल्यांकन"), L("Ear examination, hearing tests and positional tests for dizziness and unsteadiness.", "चक्कर और असंतुलन हेतु कान की परीक्षा, श्रवण जाँच और स्थिति-आधारित परीक्षण।")],
    [L("VNG / ENG (videonystagmography)", "VNG / ENG (वीडियोनिस्टैग्मोग्राफी)"), L("Records eye movements to assess the balance system in vertigo.", "वर्टिगो में संतुलन तंत्र जाँचने हेतु आँखों की गति रिकॉर्ड करता है।")],
  ] },
  { icon: Wind, title: L("Nose, sinus & sleep", "नाक, साइनस एवं नींद"), items: [
    [L("Nasal endoscopy", "नाक की एंडोस्कोपी"), L("Camera examination of the nose and sinus openings.", "नाक और साइनस के मार्गों की कैमरे से जाँच।")],
    [L("Allergy assessment & test", "एलर्जी मूल्यांकन एवं टेस्ट"), L("Identifies allergens that may cause nasal allergy.", "नाक की एलर्जी के कारक पहचानता है।")],
    [L("Sleep study (sleep lab)", "स्लीप स्टडी (स्लीप लैब)"), L("Records breathing and oxygen during sleep for snoring and sleep apnea.", "खर्राटे व स्लीप एपनिया हेतु नींद में साँस व ऑक्सीजन रिकॉर्ड करता है।")],
  ] },
  { icon: MicVocal, title: L("Throat & voice", "गला एवं आवाज़"), items: [
    [L("Laryngoscopy", "लैरिंगोस्कोपी"), L("Examination of the voice box and vocal cords.", "स्वरयंत्र और स्वर तंतुओं की जाँच।")],
    [L("Flexible endoscopy", "फ्लेक्सिबल एंडोस्कोपी"), L("Thin flexible camera through the nose to view the throat.", "गले को देखने हेतु नाक से पतला लचीला कैमरा।")],
    [L("Videostroboscopy", "वीडियोस्ट्रोबोस्कोपी"), L("Shows vocal cord vibration in slow motion.", "स्वर तंतुओं के कंपन को धीमी गति में दिखाता है।")],
    [L("Pan endoscopy", "पैन एंडोस्कोपी"), L("Combined endoscopic examination of the upper airway.", "ऊपरी श्वास मार्ग की संयुक्त एंडोस्कोपिक जाँच।")],
  ] },
];

export default async function Diagnostics({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [trs, facilities] = await Promise.all([getPublishedTreatments(db), getFacilities(db)]);
  const services = trs.filter((x) => x.kind === "diagnostic" || ["vertigo-clinic", "voice-clinic", "allergy-clinic"].includes(x.slug));
  const facs = facilities.filter((f) => f.category === "diagnostic");
  const faqs = await getFaqDigest(db, services.map((x) => x.id));
  return (
    <>
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}
      <PageBanner {...pageBanner("diagnostics", lang, s.hospital)} title={L("ENT Diagnostic Services", "ईएनटी जाँच सेवाएँ")} subtitle={L("Hearing, balance, endoscopy, allergy and sleep tests under one roof.", "श्रवण, संतुलन, एंडोस्कोपी, एलर्जी और नींद की जाँच — एक ही स्थान पर।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.diagnostics, href: h("/facilities-diagnostics/") }, { label: L("ENT Diagnostic Services", "ईएनटी जाँच सेवाएँ") }]} />

      <section className="container-x mt-12" aria-labelledby="tests-h">
        <SectionHeading id="tests-h" eyebrow={L("Tests available", "उपलब्ध जाँचें")} title={L("ENT Tests at the Hospital", "अस्पताल में ईएनटी जाँचें")} body={L("Your doctor advises which tests you need after examining you.", "जाँच के बाद डॉक्टर बताते हैं कि आपको कौन-सी जाँच चाहिए।")} />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {TESTS(L).map((g) => (
            <div key={g.title} className="reveal card p-6">
              <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-teal/15 text-teal-strong"><g.icon className="size-5" aria-hidden /></span><h3 className="text-[20px] font-semibold text-ink">{g.title}</h3></div>
              <dl className="mt-4 divide-y divide-lavender">
                {g.items.map(([a, b]) => <div key={a} className="py-3"><dt className="text-[15.5px] font-semibold text-navy">{a}</dt><dd className="mt-0.5 text-[14.5px] leading-6">{b}</dd></div>)}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {facs.length > 0 && (
        <section className="container-x mt-16" aria-labelledby="fac-h">
          <SectionHeading id="fac-h" align="left" eyebrow={t.nav.facilities} title={L("Diagnostic Facilities", "जाँच सुविधाएँ")} />
          <div className={cn("mt-8 grid gap-5", cardGrid(facs.length))}>
            {facs.map((f) => (
              <Link key={f.slug} href={h(`/facilities-diagnostics/#${f.slug}`)} className="group overflow-hidden rounded-[14px] bg-white shadow-sm hover:shadow-[var(--shadow-card)]">
                <div className="relative aspect-[3/2]"><CardPic src={f.image} alt={pick(f, "name", lang)} icon={FACILITY_ICON[f.slug] ?? "hospital"} sizes="(min-width:1024px) 400px, 100vw" /></div>
                <div className="p-5"><h3 className="text-[18px] font-semibold text-ink group-hover:text-navy">{pick(f, "name", lang)}</h3><p className="mt-2 text-[14.5px] leading-6">{pick(f, "summary", lang)}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {services.length > 0 && (
        <section className="container-x mt-16" aria-labelledby="svc-h">
          <SectionHeading id="svc-h" align="left" eyebrow={L("Learn more", "और जानें")} title={L("Diagnostic Clinics & Services", "जाँच क्लिनिक एवं सेवाएँ")} />
          <ul className="even-2-md mt-8 grid gap-3 md:grid-cols-2">
            {services.map((x) => <li key={x.slug}><Link href={h(`/${x.slug}/`)} className="group flex items-center justify-between gap-3 rounded-[12px] bg-white p-4 text-[16px] font-semibold text-ink shadow-sm hover:shadow-[var(--shadow-card)]"><span>{pick(x, "short_title", lang)}<span className="mt-0.5 block text-[14px] font-normal text-body">{pick(x, "summary", lang)}</span></span><ArrowRight className="size-5 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>)}
          </ul>
        </section>
      )}

      <div className="container-x"><FaqSection faqs={faqs} lang={lang} className="mt-16" title={L("Frequently Asked Questions", "सामान्य प्रश्न")} more={{ href: h("/faqs/"), label: L("All FAQs", "सभी प्रश्न") }} /></div>

      <section className="container-x mt-14">
        <div className="panel wave-bg flex flex-col items-start justify-between gap-5 bg-navy p-6 text-white md:flex-row md:items-center md:p-8">
          <div><h2 className="text-[22px] font-semibold !text-white">{L("Need a test?", "जाँच करानी है?")}</h2><p className="mt-1 text-[15px] text-white/85">{L("Request an appointment; tests are done as advised after consultation.", "अपॉइंटमेंट का अनुरोध करें; परामर्श के बाद सलाह अनुसार जाँच होती है।")}</p></div>
          <div className="flex flex-wrap gap-3"><SplitButton href={h("/book-appointment/")} variant="light">{t.cta.book}</SplitButton><a href={`tel:${s.hospital.phone}`} className="btn-pill border border-white/40 text-white hover:bg-white/10"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a></div>
        </div>
      </section>
    </>
  );
}
