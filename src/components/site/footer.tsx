import Link from "next/link";
import Image from "@/components/ui/photo";
import { MapPin, Phone, Mail, ArrowRight, ArrowUpRight, Siren, Navigation } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";
import type { HospitalInfo } from "@/lib/server/settings";
import { OPEN_24X7 } from "@/content/site";
import { CONDITIONS } from "@/content/conditions";

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-3 text-[15px] font-bold text-teal-strong">{title}</h3>
      {children}
    </div>
  );
}
function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-block py-1 text-[14px] leading-snug text-navy/80 transition-colors hover:text-teal-strong">{children}</Link>;
}

/** Large light footer: logo with contact boxes, link columns for every part of the site, address strip, legal links and credit. */
export function Footer({ lang, t, hospital, open24x7, departments, specialities }: { lang: Lang; t: Dict; hospital: HospitalInfo; open24x7: boolean; departments: { label: string; href: string }[]; specialities: { label: string; href: string }[] }) {
  const h = (p: string) => href(lang, p);
  const hi = lang === "hi";
  const L = (en: string, hiText: string) => (hi ? hiText : en);
  const address = hi ? `${hospital.addressLineHi}, ${hospital.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hospital.pincode}` : `${hospital.addressLine}, ${hospital.landmark}, ${hospital.city}, ${hospital.state} ${hospital.pincode}`;
  const social = "grid size-10 place-items-center rounded-full border border-navy/15 bg-white text-navy transition-colors hover:border-teal hover:bg-teal-deep hover:text-white";

  return (
    // Bottom padding on phones keeps the last row clear of the fixed mobile action bar.
    <footer className="border-t border-lavender-2 bg-[#eef5f7] pb-28 text-navy md:pb-0" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">{L("Footer", "वेबसाइट का निचला हिस्सा")}</h2>

      {/* Logo and contact boxes */}
      <div className="container-x !max-w-[1400px] grid gap-6 border-b border-navy/10 py-8 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
        <div>
          <Link href={h("/")} className="inline-block" aria-label={L("Pankaj ENT Hospital, home", "पंकज ईएनटी अस्पताल, होम")}>
            <Image src={`/media/brand/pankaj-ent-logo${hi ? "-hindi" : ""}-sm.webp`} alt={L("Pankaj ENT Hospital", "पंकज कान, नाक, गला अस्पताल")} width={hi ? 600 : 889} height={240} unoptimized className={hi ? "h-[60px] w-auto" : "h-12 w-auto"} />
          </Link>
          <div className="mt-4 flex gap-2.5">
            {hospital.social.facebook && <a href={hospital.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={social}><FacebookIcon className="size-4" /></a>}
            {hospital.social.instagram && <a href={hospital.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={social}><InstagramIcon className="size-4" /></a>}
            <a href={`https://wa.me/${hospital.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={social}><WhatsAppIcon className="size-4" /></a>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3 lg:justify-end">
          <li className="rounded-[var(--radius-card)] bg-[#fff6dc] p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-body"><Siren className="size-4 text-alert" aria-hidden />{L("Emergency & ambulance", "इमरजेंसी और एम्बुलेंस")}</p>
            <a href={`tel:${hospital.phone}`} className="mt-1 block text-[18px] font-bold text-navy hover:text-teal-strong">{hospital.phoneDisplay}</a>
            {open24x7 && <p className="mt-0.5 text-[12.5px] font-semibold text-navy">{OPEN_24X7[lang]}</p>}
          </li>
          <li className="rounded-[var(--radius-card)] bg-[#fff6dc] p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-body"><Phone className="size-4 text-teal-strong" aria-hidden />{L("Hospital landline", "अस्पताल लैंडलाइन")}</p>
            <a href={`tel:${hospital.landline}`} className="mt-1 block text-[18px] font-bold text-navy hover:text-teal-strong">{hospital.landlineDisplay}</a>
            {hospital.landline2Display && <a href={`tel:${hospital.landline2}`} className="block text-[15px] font-bold text-navy hover:text-teal-strong">{hospital.landline2Display}</a>}
          </li>
          <li className="rounded-[var(--radius-card)] bg-[#fff6dc] p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-body"><WhatsAppIcon className="size-4 text-[#1a8f47]" />{L("Appointments on WhatsApp", "व्हाट्सऐप पर अपॉइंटमेंट")}</p>
            <a href={`https://wa.me/${hospital.whatsapp}`} target="_blank" rel="noopener noreferrer" className="mt-1 block text-[18px] font-bold text-navy hover:text-teal-strong">{hospital.phoneDisplay}</a>
            <a href={`mailto:${hospital.email}`} className="mt-0.5 flex items-center gap-1.5 break-all text-[13px] font-semibold text-teal-strong hover:underline"><Mail className="size-3.5 shrink-0" aria-hidden />{hospital.email}</a>
          </li>
        </ul>
      </div>

      {/* Link columns */}
      <div className="container-x !max-w-[1400px] grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-3 xl:grid-cols-6">
        <Col title={L("Hospital", "अस्पताल")}>
          <ul>
            {[[t.nav.aboutHospital, "/about-us/"], [t.nav.journey, "/about-us/#journey"], [t.nav.mission, "/about-us/#mission"], [t.nav.accreditation, "/about-us/#accreditation"], [L("Our Doctors", "हमारे डॉक्टर"), "/doctors/"], [t.nav.facilities, "/facilities-diagnostics/"], [t.nav.gallery, "/gallery/"], [t.nav.contact, "/contact-us/"]].map(([label, p]) => <li key={p}><FooterLink href={h(p!)}>{label}</FooterLink></li>)}
          </ul>
        </Col>
        <Col title={L("ENT Specialities", "ईएनटी विशेषताएँ")}>
          <ul>
            {departments.map((d) => <li key={d.href}><FooterLink href={d.href}>{d.label}</FooterLink></li>)}
            <li><FooterLink href={h("/dental-care/")}>{L("Dental Care", "दाँतों का इलाज")}</FooterLink></li>
            <li><FooterLink href={h("/specialities/")}>{t.nav.allSpecialities}</FooterLink></li>
          </ul>
        </Col>
        <Col title={L("Treatments & Diagnostics", "इलाज और जाँच")}>
          <ul>
            {specialities.slice(0, 9).map((s) => <li key={s.href}><FooterLink href={s.href}>{s.label}</FooterLink></li>)}
            <li><FooterLink href={h("/ent-diagnostic-services/")}>{L("ENT Diagnostic Services", "ईएनटी जाँच सेवाएँ")}</FooterLink></li>
          </ul>
        </Col>
        <Col title={L("Diseases & Conditions", "बीमारियाँ और समस्याएँ")}>
          <ul>
            {CONDITIONS.slice(0, 9).map((c) => <li key={c.slug}><FooterLink href={h(`/conditions/${c.slug}/`)}>{hi ? c.nameHi : c.name}</FooterLink></li>)}
            <li><Link href={h("/conditions/")} className="inline-flex items-center gap-1 py-1 text-[14px] font-bold text-teal-strong hover:underline">{L("View all", "सभी देखें")}<ArrowRight className="size-3.5" aria-hidden /></Link></li>
          </ul>
        </Col>
        <Col title={L("Patient Care", "मरीज़ सेवाएँ")}>
          <ul>
            {[[t.nav.book, "/book-appointment/"], [t.nav.appointmentStatus, "/appointment-status/"], [t.nav.opdQueue, "/opd-queue/"], [L("Patient Login", "पेशेंट लॉगिन"), "/portal/"], [t.nav.insurance, "/insurance-tpa/"], [t.nav.ayushman, "/ayushman-bharat/"], [t.nav.patientInfo, "/patient-information/"], [L("Patient Reviews", "मरीज़ों के रिव्यू"), "/patient-testimonials/"]].map(([label, p]) => <li key={p}><FooterLink href={h(p!)}>{label}</FooterLink></li>)}
          </ul>
        </Col>
        <Col title={L("Health Library", "हेल्थ लाइब्रेरी")}>
          <ul>
            {[[t.nav.healthEducation, "/health-education/"], [t.nav.symptomGuide, "/symptom-guide/"], [t.nav.anatomy, "/ent-anatomy/"], [t.nav.hearingCheck, "/hearing-check/"], [t.nav.faqs, "/faqs/"]].map(([label, p]) => <li key={p}><FooterLink href={h(p!)}>{label}</FooterLink></li>)}
          </ul>
        </Col>
      </div>

      {/* Address strip */}
      <div className="container-x !max-w-[1400px]">
        <div className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-white p-4 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-start gap-3 text-[14.5px] leading-6"><MapPin className="mt-1 size-4 shrink-0 text-teal-strong" aria-hidden /><address className="not-italic">{address}</address></div>
          <a href={hospital.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-teal-deep px-4 py-2 text-[14px] font-bold text-white hover:bg-navy md:self-auto"><Navigation className="size-4" aria-hidden />{t.cta.directions}</a>
        </div>
      </div>

      {/* Legal, disclaimer and copyright */}
      <div className="mt-8 border-t border-navy/10 bg-[#e1edf1]">
        <div className="container-x !max-w-[1400px] flex flex-col gap-3 py-6 text-[13.5px] text-body">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p>© {new Date().getFullYear()} {L("Pankaj ENT Hospital, Lucknow.", "पंकज ईएनटी अस्पताल, लखनऊ।")} {t.footer.rights}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              <li><Link href={h("/privacy-policy/")} className="hover:text-teal-strong">{t.footer.privacy}</Link></li>
              <li><Link href={h("/terms/")} className="hover:text-teal-strong">{t.footer.terms}</Link></li>
              <li><Link href={h("/cancellation-policy/")} className="hover:text-teal-strong">{t.footer.cancellation}</Link></li>
              <li><Link href={h("/patient-consent/")} className="hover:text-teal-strong">{t.footer.consent}</Link></li>
              <li><Link href={h("/medical-disclaimer/")} className="hover:text-teal-strong">{L("Medical Disclaimer", "मेडिकल डिस्क्लेमर")}</Link></li>
              <li><Link href={h("/sitemap/")} className="hover:text-teal-strong">{L("Sitemap", "साइटमैप")}</Link></li>
            </ul>
          </div>
          <p className="text-[12.5px] leading-5 text-muted">
            {L("Information on this website is for general educational purposes only and is not a substitute for professional medical advice, diagnosis or treatment. In an emergency, seek immediate care at the nearest emergency facility.", "इस वेबसाइट की जानकारी सिर्फ़ आम समझ के लिए है और पेशेवर मेडिकल सलाह, डायग्नोसिस या इलाज का विकल्प नहीं है। इमरजेंसी में तुरंत नज़दीकी इमरजेंसी अस्पताल जाएँ।")}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            <span>{L("Designed & Developed by", "डिज़ाइन और विकास")}</span>
            <a href="https://praibadvisors.com/" target="_blank" rel="noopener" aria-label={L("Praib Advisors LLP (opens in a new tab)", "Praib Advisors LLP (नए टैब में खुलेगा)")} className="inline-flex items-center gap-1 font-semibold text-teal-strong hover:underline">Praib Advisors LLP<ArrowUpRight className="size-3.5" aria-hidden /></a>
            <span className="text-teal-strong">{L("Crafting Trusted Digital Experiences", "भरोसेमंद डिजिटल समाधान")}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
