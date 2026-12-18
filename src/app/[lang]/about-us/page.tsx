import Image from "@/components/ui/photo";
import { photoAlt } from "@/lib/photo-alt";
import { CardPic, FACILITY_ICON, facilityPath , hasPicture } from "@/components/site/card-pic";
import type { Metadata } from "next";
import { HOSPITAL_FACTS } from "@/content/site";
import { Check, ShieldCheck, Target, Compass, HeartHandshake } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pick } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getDoctors, getFacilities } from "@/lib/server/content";
import { PageBanner, SectionHeading, SplitButton } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { accreditationIsShown, accreditationLabel } from "@/lib/server/settings";
import { todayIST } from "@/lib/time";
import { BOARD_STATEMENTS } from "@/content/hospital-boards";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/about-us/", title: lang === "hi" ? "हमारे बारे में" : "About Pankaj ENT Hospital, Lucknow", description: "Pankaj ENT Hospital, Singar Nagar, Alambagh, Lucknow: a dedicated ENT hospital led by Director Dr. Pankaj Srivastava, with audiology, speech therapy, endoscopy, vertigo and allergy clinics.", image: "/media/hospital-exterior-wide.webp" });
}

/** Hindi names for the NABH certificate scope (the certificate itself is in English). */
const SCOPE_HI: Record<string, string> = { Anesthesiology: "एनेस्थीसिया (बेहोशी विभाग)", Otorhinolaryngology: "ईएनटी (कान, नाक, गला)", Audiometry: "ऑडियोमेट्री (सुनने की जाँच)", Dispensary: "दवाखाना", "Speech & Language Therapy": "स्पीच और भाषा थेरेपी", Ambulance: "एम्बुलेंस" };

export default async function About({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const [doctors, facilities] = await Promise.all([getDoctors(db), getFacilities(db)]);
  const d = doctors[0];
  const acc = s.accreditation;
  const showAcc = accreditationIsShown(s);
  const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <PageBanner {...pageBanner("about", lang, s.hospital)} title={t.nav.about} subtitle={L("A dedicated Ear, Nose & Throat hospital in Alambagh, Lucknow", "आलमबाग, लखनऊ में समर्पित नाक, कान एवं गला अस्पताल")} image="/media/photo-lounge.webp" imageAlt={L("Lounge with the hospital's certificates and awards", "प्रमाणपत्रों और सम्मानों वाला लाउंज")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.about }]} />

      <section className="container-x mt-16 grid items-center gap-10 lg:grid-cols-2">
        <div className="reveal lg:sticky lg:top-[90px] lg:self-start max-lg:relative max-lg:z-10 max-lg:rounded-[20px] max-lg:bg-white max-lg:p-6 max-lg:shadow-[0_-14px_30px_-20px_rgb(25_34_115/0.45)]">
          <h2 className="h-section">{L("Pankaj E.N.T. Hospital", "पंकज ई.एन.टी. अस्पताल")}</h2>
          <div className="lead mt-5 space-y-4">
            <p>{L("Pankaj ENT Hospital is a complete Ear, Nose and Throat hospital in Lucknow for the diagnosis and treatment of diseases of the ear, nose and throat. It has its own Audiology department, Speech Therapy, Medical Store, Endoscopy unit, Allergy clinic, Vertigo clinic and hearing-aid services.", "पंकज ईएनटी अस्पताल लखनऊ का कान, नाक और गले का पूरा अस्पताल है, जहाँ जाँच से लेकर इलाज तक होता है, जिसमें ऑडियोलॉजी डिपार्टमेंट, स्पीच थेरेपी, मेडिकल स्टोर, एंडोस्कोपी यूनिट, एलर्जी क्लिनिक, वर्टिगो क्लिनिक और हियरिंग-एड सेवाएँ हैं।")}</p>
            <p>{L("Our centre is equipped with diagnostic and surgical technology to manage conditions such as sinus disorders, hearing loss, sleep-related breathing problems, vertigo, throat infections and other ENT conditions — for adults and children.", "हमारे यहाँ साइनस, कम सुनाई देना, चक्कर, गले का इन्फेक्शन और कान-नाक-गले की दूसरी दिक्कतों की जाँच और ऑपरेशन की अच्छी सुविधा है — बड़ों और बच्चों, दोनों के लिए।")}</p>
          </div>
        </div>
        <div className="reveal sticky top-3 grid grid-cols-2 gap-3 self-start max-lg:order-first md:gap-4 lg:static">
          <div className="relative col-span-2 aspect-[3/2] overflow-hidden rounded-[16px]"><Image src="/media/photo-exterior.webp" alt={L("Pankaj ENT Hospital building, Singar Nagar, Alambagh", "पंकज ईएनटी अस्पताल भवन, सिंगार नगर, आलमबाग")} fill sizes="(min-width:1024px) 600px, 100vw" className="object-cover" /></div>
          <div className="relative aspect-square overflow-hidden rounded-[16px]"><Image src="/media/photo-waiting-hall.webp" alt={L("OPD waiting hall", "ओपीडी वेटिंग रूम")} fill sizes="300px" className="object-cover" /></div>
          <div className="relative aspect-square overflow-hidden rounded-[16px]"><Image src="/media/photo-entrance.webp" alt={L("Glass entrance doors leading into the hospital lobby", "अस्पताल लॉबी का काँच का प्रवेश द्वार")} fill sizes="300px" className="object-cover" /></div>
        </div>
      </section>

      <section id="journey" className="container-x mt-20 scroll-mt-28">
        <div className="panel lavender-lines bg-lavender px-5 py-12 md:px-12">
          <SectionHeading eyebrow={t.nav.journey} title={L("Our Journey", "हमारी यात्रा")} />
          <ol className="relative mx-auto mt-12 max-w-3xl space-y-8 border-l-2 border-teal/40 pl-8">
            {[
              [L("1997", "1997"), L("Dr. Pankaj Srivastava completes M.S. (ENT) at King George's Medical College, Lucknow, awarded Best Postgraduate Student of the Year; later Chief Resident, ENT Department.", "डॉ. पंकज श्रीवास्तव ने केजीएमसी, लखनऊ से एमएस (ईएनटी) पूरा किया; साल के सबसे अच्छे पोस्टग्रेजुएट छात्र का पुरस्कार; बाद में ईएनटी डिपार्टमेंट में चीफ़ रेज़िडेंट।")],
              [L("Training", "प्रशिक्षण"), L("International training in cochlear implantation (Würzburg), laser ENT surgery (Seoul), micro-ear surgery (Singapore, House Ear Institute USA, Zurich) and digital hearing aids (Copenhagen).", "कॉक्लियर इम्प्लांट (वुर्ज़बर्ग), लेज़र ईएनटी सर्जरी (सियोल), माइक्रो-ईयर सर्जरी (सिंगापुर, हाउस ईयर इंस्टिट्यूट यूएसए, ज़्यूरिख) और डिजिटल हियरिंग एड (कोपेनहेगन) की विदेश में ट्रेनिंग।")],
              [L("2014", "2014"), L("Dr. Srivastava serves as Secretary of AOI Lucknow, and later as Vice President.", "डॉ. श्रीवास्तव एओआई लखनऊ के सचिव और बाद में उपाध्यक्ष रहे।")],
              [L("Today", "आज"), L("A dedicated ENT hospital in Singar Nagar, Alambagh with audiology, speech therapy, endoscopy, vertigo and allergy clinics and an ENT operation theatre.", "सिंगार नगर, आलमबाग में ऑडियोलॉजी, स्पीच थेरेपी, एंडोस्कोपी, वर्टिगो और एलर्जी क्लिनिक और ईएनटी ऑपरेशन थिएटर वाला समर्पित अस्पताल।")],
            ].map(([y, text]) => (
              <li key={y} className="reveal relative">
                <span className="absolute -left-[42px] top-1 size-5 rounded-full border-4 border-white bg-teal shadow" aria-hidden />
                <p className="text-[20px] font-semibold text-navy">{y}</p>
                <p className="mt-1 text-[15.5px] leading-7">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {d && (
        <section className="container-x mt-20 grid items-center gap-10 lg:grid-cols-[360px_1fr]" aria-labelledby="dir-h">
          <div className="reveal mx-auto aspect-[442/580] w-full max-w-[360px] overflow-hidden rounded-[20px] shadow-[var(--shadow-card)] sticky top-3 self-start lg:top-[90px]"><Image src={d.photo ?? ""} alt={lang === "hi" ? pick(d, "full_name", lang) : (d.photo_alt ?? d.full_name)} fill sizes="360px" className="object-cover object-top" /></div>
          <div className="reveal lg:sticky lg:top-[90px] lg:self-start max-lg:relative max-lg:z-10 max-lg:rounded-[20px] max-lg:bg-white max-lg:p-6 max-lg:shadow-[0_-14px_30px_-20px_rgb(25_34_115/0.45)]">
            <h2 id="dir-h" className="h-section">{pick(d, "full_name", lang)}</h2>
            <p className="mt-2 text-[18px] font-medium text-teal-strong">{d.qualifications} · {lang === "hi" ? `${HOSPITAL_FACTS.experienceYears} साल का अनुभव` : `${HOSPITAL_FACTS.experienceYears} years of experience`}</p>
            <p className="mt-1 text-[16px] text-ink">{pick(d, "designation", lang)}</p>
            <p className="lead mt-5">{pick(d, "bio", lang)}</p>
            {s.directorMessage.verified && <blockquote className="mt-6 border-l-4 border-teal pl-5 text-[17px] italic text-ink">{lang === "hi" ? s.directorMessage.hi : s.directorMessage.en}</blockquote>}
            <div className="mt-7"><SplitButton href={h(`/doctors/${d.slug}/`)}>{t.cta.viewProfile}</SplitButton></div>
          </div>
        </section>
      )}

      <section id="mission" className="container-x mt-20 scroll-mt-28">
        <div className="panel wave-bg bg-navy px-5 py-14 md:px-12">
          <SectionHeading light eyebrow={t.nav.mission} title={L("Mission, Approach & Values", "मिशन, विज़न और मूल्य")} />
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {[
              [Target, L("Mission", "मिशन"), L("To provide accessible, ethical, and high-quality ENT care under one roof, improving patient health through expertise, innovation, and commitment to excellence.", "एक ही जगह पर आसान, ईमानदार और अच्छी ईएनटी देखभाल देना।")],
              [Compass, L("Approach", "दृष्टिकोण"), L("Accurate diagnosis and effective treatment plans tailored to individual needs, under the leadership of Dr. Pankaj Srivastava.", "डॉ. पंकज श्रीवास्तव की देखरेख में हर मरीज़ की ज़रूरत के हिसाब से सही जाँच और असरदार इलाज।")],
              [HeartHandshake, L("Values", "मूल्य"), L("Compassionate care, transparent communication, and long-term patient relationships — from consultation to recovery.", "अपनेपन से देखभाल, साफ़-साफ़ बात और मरीज़ों से लंबा रिश्ता।")],
            ].map(([I, title, text]) => {
              const Ic = I as typeof Target;
              return <div key={title as string} className="reveal rounded-[14px] bg-white/10 p-6 text-white"><Ic className="size-9 text-teal" aria-hidden /><h3 className="mt-4 text-[22px] font-semibold !text-white">{title as string}</h3><p className="mt-3 text-[15.5px] leading-7 text-white/90">{text as string}</p></div>;
            })}
          </div>
          <dl className="mt-6 grid gap-4 rounded-[14px] border border-white/20 p-5 text-white lg:grid-cols-3">
            {([[L("Vision", "विज़न"), BOARD_STATEMENTS.vision], [L("Mission (hospital board)", "मिशन (अस्पताल बोर्ड)"), BOARD_STATEMENTS.mission], [L("Values (hospital board)", "मूल्य (अस्पताल बोर्ड)"), BOARD_STATEMENTS.values]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-[13px] font-semibold uppercase tracking-wide text-teal">{k}</dt><dd className="mt-1 text-[16px] leading-7">“{lang === "hi" ? v.hi : v.en}”</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section id="accreditation" className="container-x mt-20 scroll-mt-28" aria-labelledby="acc-h">
        <SectionHeading id="acc-h" eyebrow={t.nav.accreditation} title={L("Accreditation & Affiliations", "मान्यता और संबद्धता")} />
        <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
          <div className={showAcc ? "card relative overflow-hidden bg-gradient-to-br from-navy to-blue-2 p-6 text-white ring-2 ring-teal/60" : "card p-6"}>
            {showAcc ? (
              <>
                <div className="flex items-center gap-4">
                  <span className="grid size-[72px] shrink-0 place-items-center rounded-full bg-white text-[19px] font-extrabold tracking-[0.06em] text-navy ring-4 ring-teal/50">{acc.body}</span>
                  <div>
                    <ShieldCheck className="size-6 text-teal" aria-hidden />
                    <h3 className="mt-1 text-[21px] font-semibold text-white">{accreditationLabel(s, todayIST(), lang === "hi" ? "hi" : "en")}</h3>
                  </div>
                </div>
                <p className="mt-4 text-[15.5px] leading-7 text-white/90">{acc.entity} · {L("Certificate", "प्रमाणपत्र")} {acc.certificate} · {acc.show_as_current ? <>{L("Accredited since", "मान्यता")} {fmt(acc.valid_from)}{L("", " से")}</> : <>{L("Valid", "वैधता")} {fmt(acc.valid_from)} – {fmt(acc.valid_to)}</>}</p>
                <p className="mt-2 text-[15px] leading-7 text-white/90">{L("Scope", "दायरा")}: {lang === "hi" ? acc.scope.map((x) => SCOPE_HI[x] ?? x).join(", ") : acc.scope.join(", ")}</p>
              </>
            ) : (
              <>
                <ShieldCheck className="size-9 text-teal-strong" aria-hidden />
                <h3 className="mt-3 text-[20px] font-semibold text-ink">{L("Accreditation", "मान्यता")}</h3>
              </>
            )}
          </div>
          <div className="card p-6">
            <h3 className="text-[20px] font-semibold text-ink">{L("Professional memberships (Director)", "पेशेवर सदस्यताएँ (डायरेक्टर)")}</h3>
            <ul className="tick-list mt-3 space-y-2 text-[15px]">
              {(lang === "hi" ? ["एसोसिएशन ऑफ़ ओटोलैरिंगोलॉजिस्ट्स ऑफ़ इंडिया (AOI)", "इंडियन मेडिकल एसोसिएशन (IMA)", "कॉक्लियर इम्प्लांट ग्रुप ऑफ़ इंडिया", "न्यूरो-इक्विलिब्रियोमेट्रिक सोसाइटी ऑफ़ इंडिया"] : ["Association of Otolaryngologists of India (AOI)", "Indian Medical Association (IMA)", "Cochlear Implant Group of India", "Neuro-Equilibriometric Society of India"]).map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section id="why-choose" className="container-x mt-20 scroll-mt-28" aria-labelledby="why-h">
        <SectionHeading id="why-h" eyebrow={t.nav.whyChoose} title={L("Why Patients Choose Pankaj ENT", "मरीज़ पंकज ईएनटी क्यों चुनते हैं")} />
        <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            L("ENT-focused hospital with its own audiology and speech therapy", "अपनी ऑडियोलॉजी और स्पीच थेरेपी वाला ईएनटी-केंद्रित अस्पताल"),
            L("Hearing assessment from newborns (OAE, BERA) to adults", "नवजात (OAE, BERA) से बड़ों तक सुनने की जाँच"),
            L("Endoscopy and stroboscopy for accurate diagnosis", "सही डायग्नोसिस के लिए एंडोस्कोपी और स्ट्रोबोस्कोपी"),
            L("Operating microscopes, endoscopic systems and CO₂ laser in the OT", "ओटी में ऑपरेटिंग माइक्रोस्कोप, एंडोस्कोपिक सिस्टम और CO₂ लेज़र"),
            L("Diagnosis, options and costs explained before treatment", "इलाज से पहले बीमारी, विकल्प और खर्च की पूरी जानकारी"),
            L("Insurance desk for cashless and reimbursement guidance", "कैशलेस और रीइम्बर्समेंट में मदद के लिए इंश्योरेंस डेस्क"),
          ].map((x) => <li key={x} className="reveal flex gap-3 rounded-[12px] bg-white p-5 text-[15.5px] font-medium text-ink shadow-sm"><Check className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden />{x}</li>)}
        </ul>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {facilities.filter((f) => hasPicture(f.image)).slice(0, 5).map((f) => <a key={f.slug} href={h(facilityPath(f.slug))} className="group relative aspect-[4/3] overflow-hidden rounded-[14px]"><CardPic src={f.image} alt={photoAlt(f.image, lang, pick(f, "name", lang))} icon={FACILITY_ICON[f.slug] ?? "hospital"} sizes="260px" className="transition-transform duration-500 group-hover:scale-105" /><span className="absolute inset-0 bg-gradient-to-t from-navy/85 to-transparent" /><span className="absolute bottom-4 left-4 right-4 text-[16px] font-semibold text-white">{pick(f, "name", lang)}</span></a>)}
        </div>
      </section>
    </>
  );
}
