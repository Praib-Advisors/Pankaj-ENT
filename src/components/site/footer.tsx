import Link from "next/link";
import Image from "@/components/ui/photo";
import { MapPin, Phone, Mail, ArrowRight, ArrowUpRight, ChevronRight, CalendarCheck, Sparkles } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";
import type { HospitalInfo } from "@/lib/server/settings";
import { OPEN_24X7 } from "@/content/site";

function ColHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-5 text-[19px] font-semibold text-white">
      {children}
      <span className="mt-2.5 flex gap-1" aria-hidden><span className="h-[3px] w-8 rounded-full bg-teal" /><span className="h-[3px] w-2 rounded-full bg-teal/50" /></span>
    </h3>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-start gap-1.5 text-white/80 transition-colors hover:text-teal">
      <ChevronRight className="mt-[5px] size-3.5 shrink-0 text-teal/70 transition-transform group-hover:translate-x-0.5" aria-hidden />
      <span>{children}</span>
    </Link>
  );
}

export function Footer({ lang, t, hospital, open24x7, specialities }: { lang: Lang; t: Dict; hospital: HospitalInfo; open24x7: boolean; specialities: { label: string; href: string }[] }) {
  const h = (p: string) => href(lang, p);
  const hi = lang === "hi";
  const address = hi ? `${hospital.addressLineHi}, ${hospital.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hospital.pincode}` : `${hospital.addressLine}, ${hospital.landmark}, ${hospital.city}, ${hospital.state} ${hospital.pincode}`;
  const social = "grid size-10 place-items-center rounded-full border border-white/20 bg-white/10 transition-colors hover:border-teal hover:bg-teal";

  return (
    // Bottom padding on phones keeps the last row clear of the fixed mobile action bar.
    <footer className="wave-bg mt-14 bg-navy pb-28 text-white md:mt-24 md:pb-0" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">{hi ? "वेबसाइट का निचला हिस्सा" : "Footer"}</h2>

      {/* Appointment call-to-action band */}
      <div className="container-x pt-12 md:pt-14">
        <div className="flex flex-col items-start gap-5 rounded-[18px] border border-white/15 bg-gradient-to-r from-white/[0.09] to-teal/[0.12] p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <p className="text-[clamp(1.25rem,1.05rem+0.8vw,1.65rem)] font-semibold leading-snug">{hi ? "कान, नाक या गले की समस्या? आज ही डॉक्टर से सलाह लें।" : "Ear, nose or throat trouble? Consult a specialist today."}</p>
            <p className="mt-1.5 text-[15px] text-white/75">{open24x7 && <strong className="font-semibold text-teal">{OPEN_24X7[lang]}{hi ? "। " : ". "}</strong>}{hi ? "अपॉइंटमेंट बुक करें या सीधे अस्पताल को कॉल करें।" : "Book an appointment online or call the hospital directly."}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <a href={`tel:${hospital.phone}`} className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-white/30 px-6 text-[15px] font-semibold transition-colors hover:border-teal hover:text-teal"><Phone className="size-4" aria-hidden />{hospital.phoneDisplay}</a>
            <Link href={h("/book-appointment/?from=footer")} className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-teal px-6 text-[15px] font-semibold text-navy transition-colors hover:bg-white"><CalendarCheck className="size-4" aria-hidden />{t.cta.book}</Link>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-x-8 gap-y-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1.1fr_1.3fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href={h("/")} className="inline-block" aria-label={hi ? "पंकज ईएनटी अस्पताल — होम" : "Pankaj ENT Hospital — home"}>
            <Image src={hi ? "/media/brand/pankaj-ent-logo-hindi-light-sm.webp" : "/media/brand/pankaj-ent-logo-light-sm.webp"} alt={hi ? "पंकज कान, नाक, गला अस्पताल" : "Pankaj ENT Hospital"} width={hi ? 600 : 889} height={240} unoptimized className={hi ? "h-[68px] w-auto" : "h-14 w-auto"} />
          </Link>
          <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.08em] text-teal">{hi ? "पंकज ईएनटी अस्पताल" : "PANKAJ ENT HOSPITAL"}</p>
          <p className="mt-1 text-[17px] font-semibold text-white">{hi ? "उन्नत ईएनटी देखभाल। भरोसेमंद विशेषज्ञता।" : "Advanced ENT Care. Trusted Expertise."}</p>
          <p className="mt-3 max-w-sm text-[15px] leading-7 text-white/80">
            {hi ? "आलमबाग, लखनऊ में कान, नाक, गला और सिर-गर्दन की देखभाल के लिए समर्पित अस्पताल।" : "A dedicated hospital for ear, nose, throat and head & neck care in Alambagh, Lucknow."}
          </p>
          <p className="mt-2 flex items-center gap-2 text-[14px] text-white/70"><MapPin className="size-4 text-teal" aria-hidden />{hi ? "लखनऊ, उत्तर प्रदेश, भारत" : "Lucknow, Uttar Pradesh, India"}</p>
          <div className="mt-6 flex gap-3">
            {hospital.social.facebook && <a href={hospital.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={social}><FacebookIcon className="size-4" /></a>}
            {hospital.social.instagram && <a href={hospital.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={social}><InstagramIcon className="size-4" /></a>}
            <a href={`https://wa.me/${hospital.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={social}><WhatsAppIcon className="size-4" /></a>
          </div>
        </div>

        {/* Two link columns sit side by side on phones too, so the footer stays short. */}
        <div className="grid grid-cols-2 gap-6 sm:col-span-2 lg:col-span-2 lg:gap-8">
          <div>
            <ColHeading>{t.footer.specialities}</ColHeading>
            <ul className="space-y-2.5 text-[14.5px] md:text-[15px]">
              {specialities.slice(0, 8).map((s) => <li key={s.href}><FooterLink href={s.href}>{s.label}</FooterLink></li>)}
              <li><FooterLink href={h("/dental-care/")}>{hi ? "दाँतों का इलाज" : "Dental Care"}</FooterLink></li>
              <li><FooterLink href={h("/specialities/")}>{t.nav.allSpecialities}</FooterLink></li>
            </ul>
          </div>
          <div>
            <ColHeading>{t.footer.quickLinks}</ColHeading>
            <ul className="space-y-2.5 text-[14.5px] md:text-[15px]">
              {[
                [t.nav.about, "/about-us/"], [hi ? "दाँतों का इलाज" : "Dental Care", "/dental-care/"], [t.nav.doctors, "/doctors/"], [t.nav.facilities, "/facilities-diagnostics/"], [t.nav.insurance, "/insurance-tpa/"],
                [t.nav.appointmentStatus, "/appointment-status/"], [t.nav.healthEducation, "/health-education/"], [t.nav.faqs, "/faqs/"], [t.nav.contact, "/contact-us/"],
                [hi ? "ईएनटी जाँच सेवाएँ" : "ENT Diagnostic Services", "/ent-diagnostic-services/"], [hi ? "मरीज़ों के रिव्यू" : "Patient Reviews", "/patient-testimonials/"], [t.nav.ayushman, "/ayushman-bharat/"],
              ].map(([label, p]) => <li key={p}><FooterLink href={h(p!)}>{label}</FooterLink></li>)}
            </ul>
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-1">
          <ColHeading>{t.footer.contact}</ColHeading>
          <ul className="space-y-4 text-[15px] text-white/90">
            <li className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10"><MapPin className="size-[18px] text-teal" aria-hidden /></span><address className="not-italic leading-7">{address}</address></li>
            <li className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10"><Phone className="size-[18px] text-teal" aria-hidden /></span><span className="leading-7"><a href={`tel:${hospital.phone}`} className="hover:text-teal">{hospital.phoneDisplay}</a><br /><a href={`tel:${hospital.landline}`} className="hover:text-teal">{hospital.landlineDisplay}</a>{hospital.landline2Display && <><br /><a href={`tel:${hospital.landline2}`} className="hover:text-teal">{hospital.landline2Display}</a></>}</span></li>
            <li className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10"><Mail className="size-[18px] text-teal" aria-hidden /></span><a href={`mailto:${hospital.email}`} className="break-all hover:text-teal">{hospital.email}</a></li>
            <li><a href={hospital.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-teal hover:text-white">{t.cta.directions}<ArrowRight className="size-4" aria-hidden /></a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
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
        <div className="mx-auto w-fit max-w-full rounded-full bg-gradient-to-r from-teal via-[#6f8bff] to-teal p-px shadow-[0_0_24px_-6px_rgb(26_204_191/0.55)]">
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 rounded-full bg-navy-deep px-5 py-2.5 text-center text-[13px] text-white/75 md:text-[13.5px]">
            <Sparkles className="size-3.5 shrink-0 text-teal" aria-hidden />
            <span>{hi ? "डिज़ाइन और विकास" : "Designed & Developed by"}</span>
            <a href="https://praibadvisors.com/" target="_blank" rel="noopener" aria-label={hi ? "Praib Advisors LLP (नए टैब में खुलेगा)" : "Praib Advisors LLP (opens in a new tab)"}
              className="group inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-0.5 font-semibold tracking-wide text-white ring-1 ring-white/20 transition-all hover:bg-teal hover:text-navy hover:ring-teal">
              Praib Advisors LLP
              <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" aria-hidden />
            </a>
            <span className="hidden text-white/35 sm:inline" aria-hidden>|</span>
            <span className="italic text-teal">{hi ? "भरोसेमंद डिजिटल समाधान" : "Crafting Trusted Digital Experiences"}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
