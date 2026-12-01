import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, ArrowRight } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";
import type { HospitalInfo } from "@/lib/server/settings";

export function Footer({ lang, t, hospital, specialities }: { lang: Lang; t: Dict; hospital: HospitalInfo; specialities: { label: string; href: string }[] }) {
  const h = (p: string) => href(lang, p);
  const address = lang === "hi" ? `${hospital.addressLineHi}, ${hospital.landmarkHi}, लखनऊ, उत्तर प्रदेश ${hospital.pincode}` : `${hospital.addressLine}, ${hospital.landmark}, ${hospital.city}, ${hospital.state} ${hospital.pincode}`;
  return (
    <footer className="wave-bg mt-24 bg-navy pb-28 text-white md:pb-0" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">Footer</h2>
      <div className="container-x grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.25fr]">
        <div>
          <Link href={h("/")} className="inline-block rounded-[10px] bg-white px-4 py-3" aria-label="Pankaj ENT Hospital — home">
            <Image src="/media/brand/logo.webp" alt="Pankaj ENT Hospital" width={239} height={62} unoptimized className="h-12 w-auto" />
          </Link>
          <p className="mt-5 max-w-sm text-[15px] leading-7 text-white/80">
            {lang === "hi" ? "आलमबाग, लखनऊ में कान, नाक, गला और सिर-गर्दन की देखभाल हेतु समर्पित अस्पताल।" : "A dedicated hospital for ear, nose, throat and head & neck care in Alambagh, Lucknow."}
          </p>
          <div className="mt-6 flex gap-3">
            {hospital.social.facebook && <a href={hospital.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-teal"><FacebookIcon className="size-4" /></a>}
            {hospital.social.instagram && <a href={hospital.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-teal"><InstagramIcon className="size-4" /></a>}
            <a href={`https://wa.me/${hospital.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-teal"><WhatsAppIcon className="size-4" /></a>
          </div>
          <Link href={h("/book-appointment/")} className="mt-7 inline-flex h-12 items-center gap-3 rounded-md bg-teal-deep px-6 text-[15px] font-semibold uppercase tracking-wide hover:bg-teal-strong">{t.cta.book}</Link>
        </div>
        <div>
          <h3 className="mb-5 text-xl font-semibold text-white">{t.footer.specialities}</h3>
          <ul className="space-y-2.5 text-[15px]">
            {specialities.slice(0, 8).map((s) => <li key={s.href}><Link href={s.href} className="text-white/85 hover:text-teal">{s.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-5 text-xl font-semibold text-white">{t.footer.quickLinks}</h3>
          <ul className="space-y-2.5 text-[15px]">
            {[
              [t.nav.about, "/about-us/"], [t.nav.doctors, "/doctors/"], [t.nav.facilities, "/facilities-diagnostics/"], [t.nav.insurance, "/insurance-tpa/"],
              [t.nav.appointmentStatus, "/appointment-status/"], [t.nav.healthEducation, "/health-education/"], [t.nav.faqs, "/faqs/"], [t.nav.contact, "/contact-us/"],
              [lang === "hi" ? "ईएनटी जाँच सेवाएँ" : "ENT Diagnostic Services", "/ent-diagnostic-services/"], [lang === "hi" ? "मरीज़ों के अनुभव" : "Patient Testimonials", "/patient-testimonials/"], [t.nav.ayushman, "/ayushman-bharat/"],
            ].map(([label, p]) => <li key={p}><Link href={h(p!)} className="text-white/85 hover:text-teal">{label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-5 text-xl font-semibold text-white">{t.footer.contact}</h3>
          <ul className="space-y-4 text-[15px] text-white/90">
            <li className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-teal" aria-hidden /><address className="not-italic leading-7">{address}</address></li>
            <li className="flex gap-3"><Phone className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden /><span><a href={`tel:${hospital.phone}`} className="hover:text-teal">{hospital.phoneDisplay}</a><br /><a href={`tel:${hospital.landline}`} className="hover:text-teal">{hospital.landlineDisplay}</a></span></li>
            <li className="flex gap-3"><Mail className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden /><a href={`mailto:${hospital.email}`} className="hover:text-teal">{hospital.email}</a></li>
            <li><a href={hospital.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-teal hover:text-white">{t.cta.directions}<ArrowRight className="size-4" aria-hidden /></a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="container-x flex flex-col gap-4 py-6 text-[13.5px] text-white/75 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Pankaj ENT Hospital, Lucknow. {t.footer.rights}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><Link href={h("/privacy-policy/")} className="hover:text-white">{t.footer.privacy}</Link></li>
            <li><Link href={h("/terms/")} className="hover:text-white">{t.footer.terms}</Link></li>
            <li><Link href={h("/cancellation-policy/")} className="hover:text-white">{t.footer.cancellation}</Link></li>
            <li><Link href={h("/patient-consent/")} className="hover:text-white">{t.footer.consent}</Link></li>
            <li><Link href={h("/medical-disclaimer/")} className="hover:text-white">{lang === "hi" ? "चिकित्सा अस्वीकरण" : "Medical Disclaimer"}</Link></li>
            <li><Link href={h("/sitemap/")} className="hover:text-white">{lang === "hi" ? "साइटमैप" : "Sitemap"}</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
