import { CardPic, FACILITY_ICON, facilityPath , hasPicture } from "@/components/site/card-pic";
import { photoAlt } from "@/lib/photo-alt";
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
  { icon: Ear, title: L("Hearing & ear", "कान और सुनना"), items: [
    [L("Pure tone audiometry (PTA)", "प्योर टोन ऑडियोमेट्री (PTA)"), L("Finds the softest sounds you can hear at different pitches.", "अलग-अलग सुर की सबसे धीमी आवाज़, जो आप सुन पाते हैं, वह पता करता है।")],
    [L("Impedance audiometry (tympanometry)", "इम्पीडेंस ऑडियोमेट्री (टिम्पेनोमेट्री)"), L("Checks eardrum movement, middle-ear pressure and fluid behind the eardrum.", "पर्दा कितना हिलता है, पर्दे के पीछे दबाव और पानी, यह जाँचता है।")],
    [L("OAE (otoacoustic emissions)", "OAE (ओटोअकूस्टिक एमिशन)"), L("Records the inner ear's response to sound; a quick screen for newborns and children.", "आवाज़ पर अंदरूनी कान का जवाब रिकॉर्ड करता है; नवजात और बच्चों की जल्दी होने वाली जाँच।")],
    [L("BERA / ABR (brainstem evoked response audiometry)", "BERA / ABR (ब्रेनस्टेम रिस्पॉन्स ऑडियोमेट्री)"), L("Tests the hearing nerve pathway without needing a response; useful in infants.", "मरीज़ को कुछ करना नहीं पड़ता, और सुनने की नस की जाँच हो जाती है; छोटे बच्चों में काम आती है।")],
    [L("Hearing assessment & tinnitus matching", "सुनने की जाँच और टिनिटस मैचिंग"), L("Detailed hearing evaluation and assessment of ringing in the ears.", "सुनने की पूरी जाँच और कान में आने वाली आवाज़ों की जाँच।")],
    [L("Ear endoscopy (otoendoscopy)", "कान की एंडोस्कोपी (ओटोएंडोस्कोपी)"), L("Magnified camera view of the ear canal and eardrum.", "कैमरे से कान की नली और पर्दा बड़ा करके देखना।")],
    [L("Otoscopy", "ओटोस्कोपी"), L("First look at the ear canal and eardrum with a lighted instrument.", "रोशनी वाले उपकरण से कान की नली और पर्दे की शुरुआती जाँच।")],
    [L("Speech audiometry", "स्पीच ऑडियोमेट्री"), L("Checks how clearly you hear and understand words.", "शब्द कितने साफ़ सुनाई देते और समझ आते हैं, यह जाँचता है।")],
    [L("Free-field audiometry", "फ्री-फ़ील्ड ऑडियोमेट्री"), L("Sounds are played through speakers; useful for young children and hearing-aid users.", "स्पीकर से आवाज़ सुनाई जाती है; छोटे बच्चों और हियरिंग एड पहनने वालों के काम आती है।")],
    [L("Newborn hearing screening", "नवजात के सुनने की जाँच"), L("OAE, with BERA when needed, to find hearing loss early.", "सुनने की कमी जल्दी पहचानने के लिए OAE और ज़रूरत होने पर BERA।")],
    [L("Ear CT (temporal bone)", "कान का सीटी स्कैन (टेम्पोरल बोन)"), L("CT imaging of the ear when the ENT specialist advises it, for example before ear surgery.", "ईएनटी डॉक्टर की सलाह पर कान का सीटी स्कैन, जैसे कान की सर्जरी से पहले।")],
    [L("Hearing aid trial", "हियरिंग एड ट्रायल"), L("Try a hearing aid after your hearing test, before you decide.", "सुनने की जाँच के बाद, निर्णय से पहले हियरिंग एड आज़माएँ।")],
  ] },
  { icon: Activity, title: L("Balance", "बैलेंस"), items: [
    [L("Hearing & balance assessment", "सुनने और बैलेंस की जाँच"), L("Ear examination, hearing tests and positional tests for dizziness and unsteadiness.", "चक्कर और लड़खड़ाने में कान की जाँच, सुनने का टेस्ट और सिर की स्थिति वाले टेस्ट।")],
    [L("VNG / ENG (videonystagmography)", "VNG / ENG (वीडियोनिस्टैग्मोग्राफी)"), L("Records eye movements to assess the balance system in vertigo.", "चक्कर में बैलेंस जाँचने के लिए आँखों की हरकत रिकॉर्ड करता है।")],
  ] },
  { icon: Wind, title: L("Nose, sinus & sleep", "नाक, साइनस और नींद"), items: [
    [L("Nasal endoscopy", "नाक की एंडोस्कोपी"), L("Camera examination of the nose and sinus openings.", "कैमरे से नाक और साइनस के रास्तों की जाँच।")],
    [L("Allergy assessment & test", "एलर्जी चेकअप और टेस्ट"), L("Identifies allergens that may cause nasal allergy.", "पता करता है कि नाक की एलर्जी किस चीज़ से है।")],
    [L("Sleep study (sleep lab)", "स्लीप स्टडी (स्लीप लैब)"), L("Records breathing and oxygen during sleep for snoring and sleep apnea.", "खर्राटे और स्लीप एपनिया के लिए सोते समय साँस और ऑक्सीजन रिकॉर्ड करता है।")],
  ] },
  { icon: MicVocal, title: L("Throat & voice", "गला और आवाज़"), items: [
    [L("Laryngoscopy", "लैरिंगोस्कोपी"), L("Examination of the voice box and vocal cords.", "वॉइस बॉक्स और वोकल कॉर्ड की जाँच।")],
    [L("Flexible endoscopy", "फ्लेक्सिबल एंडोस्कोपी"), L("Thin flexible camera through the nose to view the throat.", "गले को देखने के लिए नाक से पतला लचीला कैमरा।")],
    [L("Videostroboscopy", "वीडियोस्ट्रोबोस्कोपी"), L("Shows vocal cord vibration in slow motion.", "वोकल कॉर्ड का हिलना धीमी गति में दिखाता है।")],
    [L("Pan endoscopy", "पैन एंडोस्कोपी"), L("Combined endoscopic examination of the upper airway.", "साँस के ऊपरी रास्ते की एक साथ दूरबीन से जाँच।")],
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
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs, lang)} />}
      <PageBanner {...pageBanner("diagnostics", lang, s.hospital)} image="/media/photo-ent-examination.webp" imageAlt={L("Doctor examining a patient's ear", "डॉक्टर मरीज़ के कान की जाँच करते हुए")} title={L("ENT Diagnostic Services", "ईएनटी जाँच सेवाएँ")} subtitle={L("Hearing, balance, endoscopy, allergy and sleep tests under one roof.", "सुनने, बैलेंस, एंडोस्कोपी, एलर्जी और नींद की जाँच — एक ही जगह पर।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.diagnostics, href: h("/facilities-diagnostics/") }, { label: L("ENT Diagnostic Services", "ईएनटी जाँच सेवाएँ") }]} />

      <section className="container-x mt-12" aria-labelledby="tests-h">
        <SectionHeading id="tests-h" eyebrow={L("Tests available", "उपलब्ध जाँचें")} title={L("ENT Tests at the Hospital", "अस्पताल में ईएनटी जाँचें")} body={L("Your doctor advises which tests you need after examining you.", "जाँच के बाद डॉक्टर बताते हैं कि आपको कौन-सी जाँच चाहिए।")} />
        <div className="mt-10 gap-5 md:columns-2">
          {TESTS(L).map((g) => (
            <div key={g.title} className="reveal card mb-5 break-inside-avoid p-6">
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
            {[...facs].sort((a, b) => Number(hasPicture(b.image)) - Number(hasPicture(a.image))).map((f) => (
              <Link key={f.slug} href={h(facilityPath(f.slug))} className="group overflow-hidden rounded-[14px] bg-white shadow-sm hover:shadow-[var(--shadow-card)]">
                {hasPicture(f.image) && (<div className="relative aspect-[3/2]"><CardPic src={f.image} alt={photoAlt(f.image, lang, pick(f, "name", lang))} icon={FACILITY_ICON[f.slug] ?? "hospital"} sizes="(min-width:1024px) 400px, 100vw" /></div>)}
                <div className="p-5"><h3 className="text-[18px] font-semibold text-ink group-hover:text-navy">{pick(f, "name", lang)}</h3><p className="mt-2 text-[14.5px] leading-6">{pick(f, "summary", lang)}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {services.length > 0 && (
        <section className="container-x mt-16" aria-labelledby="svc-h">
          <SectionHeading id="svc-h" align="left" eyebrow={L("Learn more", "और जानें")} title={L("Diagnostic Clinics & Services", "जाँच क्लिनिक और सेवाएँ")} />
          <ul className="even-2-md mt-8 grid gap-3 md:grid-cols-2">
            {services.map((x) => <li key={x.slug}><Link href={h(`/${x.slug}/`)} className="group flex items-center justify-between gap-3 rounded-[12px] bg-white p-4 text-[16px] font-semibold text-ink shadow-sm hover:shadow-[var(--shadow-card)]"><span>{pick(x, "short_title", lang)}<span className="mt-0.5 block text-[14px] font-normal text-body">{pick(x, "summary", lang)}</span></span><ArrowRight className="size-5 shrink-0 text-teal-strong transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>)}
          </ul>
        </section>
      )}

      <div className="container-x"><FaqSection faqs={faqs} lang={lang} className="mt-16" title={L("Frequently Asked Questions", "आम सवाल")} more={{ href: h("/faqs/"), label: L("All FAQs", "सभी सवाल") }} /></div>

      <section className="container-x mt-14">
        <div className="panel wave-bg flex flex-col items-start justify-between gap-5 bg-navy p-6 text-white md:flex-row md:items-center md:p-8">
          <div><h2 className="text-[22px] font-semibold !text-white">{L("Need a test?", "जाँच करानी है?")}</h2><p className="mt-1 text-[15px] text-white/85">{L("Request an appointment; tests are done as advised after consultation.", "अपॉइंटमेंट की रिक्वेस्ट भेजें; कंसल्टेशन के बाद सलाह के हिसाब से जाँच होती है।")}</p></div>
          <div className="flex flex-wrap gap-3"><SplitButton href={h("/book-appointment/")} variant="light">{t.cta.book}</SplitButton><a href={`tel:${s.hospital.phone}`} className="btn-pill border border-white/40 text-white hover:bg-white/10"><Phone className="size-4" aria-hidden />{s.hospital.phoneDisplay}</a></div>
        </div>
      </section>
    </>
  );
}
