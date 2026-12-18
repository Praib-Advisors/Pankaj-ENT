import Link from "next/link";
import Image from "@/components/ui/photo";
import { MapPin, Phone, Mail, ArrowRight, ArrowUpRight, CalendarCheck, Clock, Siren } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";
import type { HospitalInfo } from "@/lib/server/settings";
import { OPEN_24X7 } from "@/content/site";

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 border-b border-white/15 pb-3 text-[15px] font-bold uppercase tracking-[0.06em] text-white">{title}</h3>
      {children}
    </div>
  );
}
function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-block py-0.5 text-white/80 transition-colors hover:text-amber">{children}</Link>;
}

export function Footer({ lang, t, hospital, open24x7, departments, specialities }: { lang: Lang; t: Dict; hospital: HospitalInfo; open24x7: boolean; departments: { label: string; href: string }[]; specialities: { label: string; href: string }[] }) {
  const h = (p: string) => href(lang, p);
  const hi = lang === "hi";
  const address = hi ? `${hospital.addressLineHi}, ${hospital.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hospital.pincode}` : `${hospital.addressLine}, ${hospital.landmark}, ${hospital.city}, ${hospital.state} ${hospital.pincode}`;
  const social = "grid size-10 place-items-center rounded-md border border-white/20 bg-white/5 transition-colors hover:border-amber hover:bg-amber hover:text-navy";

  return (
    // Bottom padding on phones keeps the last row clear of the fixed mobile action bar.
    <footer className="bg-navy pb-28 text-white md:pb-0" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">{hi ? "वेबसाइट का निचला हिस्सा" : "Footer"}</h2>

      {/* Appointment band */}
      <div className="border-b border-white/10 bg-teal-deep">
        <div className="container-x flex flex-col items-start gap-4 py-7 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[clamp(1.2rem,1rem+0.8vw,1.6rem)] font-bold leading-snug">{hi ? "कान, नाक या गले की समस्या? आज ही डॉक्टर से सलाह लें।" : "Ear, nose or throat trouble? Consult a specialist today."}</p>
            <p className="mt-1 text-[15px] text-white/85">{open24x7 && <strong className="font-bold text-amber-light">{OPEN_24X7[lang]}{hi ? "। " : ". "}</strong>}{hi ? "अपॉइंटमेंट बुक करें या सीधे अस्पताल को कॉल करें।" : "Book an appointment online or call the hospital directly."}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <a href={`tel:${hospital.phone}`} className="btn-pill !h-12 border border-white/40 text-white hover:bg-white hover:text-navy"><Phone className="size-4" aria-hidden />{hospital.phoneDisplay}</a>
            <Link href={h("/book-appointment/?from=footer")} className="btn-pill amber !h-12"><CalendarCheck className="size-4" aria-hidden />{t.cta.book}</Link>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-x-10 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.2fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href={h("/")} className="inline-block" aria-label={hi ? "पंकज ईएनटी अस्पताल — होम" : "Pankaj ENT Hospital — home"}>
            <Image src={hi ? "/media/brand/pankaj-ent-logo-hindi-light-sm.webp" : "/media/brand/pankaj-ent-logo-light-sm.webp"} alt={hi ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={hi ? 600 : 889} height={240} unoptimized className={hi ? "h-[64px] w-auto" : "h-12 w-auto"} />
          </Link>
          <p className="mt-4 text-[15px] font-semibold text-white">{hi ? "उन्नत ईएनटी देखभाल। भरोसेमंद विशेषज्ञता।" : "Advanced ENT Care. Trusted Expertise."}</p>
          <p className="mt-2 max-w-sm text-[14.5px] leading-7 text-white/75">{hi ? "आलमबाग, लखनऊ में कान, नाक, गला और सिर-गर्दन की देखभाल के लिए समर्पित अस्पताल।" : "A dedicated hospital for ear, nose, throat and head & neck care in Alambagh, Lucknow."}</p>
          <div className="mt-5 flex gap-2.5">
            {hospital.social.facebook && <a href={hospital.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={social}><FacebookIcon className="size-4" /></a>}
            {hospital.social.instagram && <a href={hospital.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={social}><InstagramIcon className="size-4" /></a>}
            <a href={`https://wa.me/${hospital.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={social}><WhatsAppIcon className="size-4" /></a>
          </div>
        </div>

        <Col title={hi ? "ईएनटी विशेषताएँ" : "ENT Specialties"}>
          <ul className="space-y-1 text-[14.5px]">
            {departments.map((d) => <li key={d.href}><FooterLink href={d.href}>{d.label}</FooterLink></li>)}
            <li><FooterLink href={h("/dental-care/")}>{hi ? "दाँतों का इलाज" : "Dental Care"}</FooterLink></li>
            <li><FooterLink href={h("/doctors/")}>{t.nav.doctors}</FooterLink></li>
          </ul>
        </Col>

        <Col title={hi ? "इलाज और जाँच" : "Treatments & Diagnostics"}>
          <ul className="space-y-1 text-[14.5px]">
            {specialities.slice(0, 7).map((s) => <li key={s.href}><FooterLink href={s.href}>{s.label}</FooterLink></li>)}
            <li><FooterLink href={h("/facilities-diagnostics/")}>{t.nav.facilities}</FooterLink></li>
          </ul>
        </Col>

        <Col title={hi ? "मरीज़ संसाधन" : "Patient Resources"}>
          <ul className="space-y-1 text-[14.5px]">
            {[
              [t.nav.book, "/book-appointment/"], [t.nav.appointmentStatus, "/appointment-status/"], [t.nav.opdQueue, "/opd-queue/"], [t.nav.insurance, "/insurance-tpa/"], [t.nav.ayushman, "/ayushman-bharat/"],
              [t.nav.patientInfo, "/patient-information/"], [t.nav.healthEducation, "/health-education/"], [t.nav.symptomGuide, "/symptom-guide/"], [t.nav.faqs, "/faqs/"], [t.nav.gallery, "/gallery/"], [t.nav.about, "/about-us/"],
            ].map(([label, p]) => <li key={p}><FooterLink href={h(p!)}>{label}</FooterLink></li>)}
          </ul>
        </Col>

        <Col title={t.footer.contact}>
          <ul className="space-y-3.5 text-[14.5px] text-white/90">
            <li className="flex gap-3"><MapPin className="mt-1 size-4 shrink-0 text-amber" aria-hidden /><address className="not-italic leading-6">{address}</address></li>
            <li className="flex gap-3"><Phone className="mt-1 size-4 shrink-0 text-amber" aria-hidden /><span className="leading-6"><a href={`tel:${hospital.phone}`} className="hover:text-amber">{hospital.phoneDisplay}</a><br /><a href={`tel:${hospital.landline}`} className="hover:text-amber">{hospital.landlineDisplay}</a>{hospital.landline2Display && <><br /><a href={`tel:${hospital.landline2}`} className="hover:text-amber">{hospital.landline2Display}</a></>}</span></li>
            <li className="flex gap-3"><Mail className="mt-1 size-4 shrink-0 text-amber" aria-hidden /><a href={`mailto:${hospital.email}`} className="break-all hover:text-amber">{hospital.email}</a></li>
            {open24x7 && <li className="flex gap-3"><Siren className="mt-1 size-4 shrink-0 text-amber" aria-hidden /><span className="leading-6">{OPEN_24X7[lang]}</span></li>}
            <li className="flex gap-3"><Clock className="mt-1 size-4 shrink-0 text-amber" aria-hidden /><Link href={h("/opd-queue/")} className="hover:text-amber">{hi ? "ओपीडी जानकारी और टोकन कतार" : "OPD information & token queue"}</Link></li>
            <li><a href={hospital.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-amber hover:text-white">{t.cta.directions}<ArrowRight className="size-4" aria-hidden /></a></li>
          </ul>
        </Col>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-[13.5px] text-white/70 md:items-center md:text-center">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 md:justify-center">
            <li><Link href={h("/privacy-policy/")} className="hover:text-white">{t.footer.privacy}</Link></li>
            <li><Link href={h("/terms/")} className="hover:text-white">{t.footer.terms}</Link></li>
            <li><Link href={h("/cancellation-policy/")} className="hover:text-white">{t.footer.cancellation}</Link></li>
            <li><Link href={h("/patient-consent/")} className="hover:text-white">{t.footer.consent}</Link></li>
            <li><Link href={h("/medical-disclaimer/")} className="hover:text-white">{hi ? "मेडिकल डिस्क्लेमर" : "Medical Disclaimer"}</Link></li>
            <li><Link href={h("/sitemap/")} className="hover:text-white">{hi ? "साइटमैप" : "Sitemap"}</Link></li>
          </ul>
          <p className="mx-auto max-w-3xl text-[12.5px] leading-5 text-white/60">
            {hi ? "इस वेबसाइट की जानकारी सिर्फ़ आम समझ के लिए है और पेशेवर मेडिकल सलाह, डायग्नोसिस या इलाज का विकल्प नहीं है। इमरजेंसी में तुरंत नज़दीकी इमरजेंसी अस्पताल जाएँ।" : "Information on this website is for general educational purposes only and is not a substitute for professional medical advice, diagnosis or treatment. In an emergency, seek immediate care at the nearest emergency facility."}{" "}
            <Link href={h("/medical-disclaimer/")} className="underline hover:text-white">{hi ? "पूरा मेडिकल डिस्क्लेमर" : "Read the full Medical Disclaimer"}</Link>
          </p>
          <p className="text-white/60">© {new Date().getFullYear()} {hi ? "पंकज ईएनटी अस्पताल, लखनऊ।" : "Pankaj ENT Hospital, Lucknow."} {t.footer.rights}</p>
        </div>
      </div>

      {/* Developer credit */}
      <div className="container-x pb-8">
        <p className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1.5 rounded-md border border-white/15 bg-navy-deep px-5 py-2.5 text-center text-[13px] text-white/75 md:text-[13.5px]">
          <span>{hi ? "डिज़ाइन और विकास" : "Designed & Developed by"}</span>
          <a href="https://praibadvisors.com/" target="_blank" rel="noopener" aria-label={hi ? "Praib Advisors LLP (नए टैब में खुलेगा)" : "Praib Advisors LLP (opens in a new tab)"} className="group inline-flex items-center gap-1 rounded bg-white/10 px-2.5 py-0.5 font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-amber hover:text-navy">
            Praib Advisors LLP<ArrowUpRight className="size-3.5" aria-hidden />
          </a>
          <span className="hidden text-white/35 sm:inline" aria-hidden>|</span>
          <span className="text-amber">{hi ? "भरोसेमंद डिजिटल समाधान" : "Crafting Trusted Digital Experiences"}</span>
        </p>
      </div>
    </footer>
  );
}
