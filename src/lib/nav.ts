import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";

export interface NavLink { label: string; href: string; description?: string; badge?: string }
export interface NavItem { label: string; short?: string; href: string; children?: NavLink[]; groups?: { title: string; href?: string; links: NavLink[] }[] }

export interface NavTreatment { slug: string; short_title: string; short_title_hi: string | null; speciality_id: string | null }
export interface NavSpeciality { id: string; name: string; name_hi: string | null; slug: string }

export function buildNav(lang: Lang, t: Dict, specialities: NavSpeciality[], treatments: NavTreatment[]): NavItem[] {
  const h = (p: string) => href(lang, p);
  return [
    { label: t.nav.home, href: h("/") },
    {
      label: t.nav.about, href: h("/about-us/"), children: [
        { label: t.nav.aboutHospital, href: h("/about-us/") },
        { label: t.nav.journey, href: h("/about-us/#journey") },
        { label: t.nav.director, href: h("/doctors/dr-pankaj-srivastava/") },
        { label: t.nav.mission, href: h("/about-us/#mission") },
        { label: t.nav.accreditation, href: h("/about-us/#accreditation") },
        { label: t.nav.infrastructure, href: h("/facilities-diagnostics/") },
        { label: t.nav.whyChoose, href: h("/about-us/#why-choose") },
      ],
    },
    {
      label: t.nav.specialities, href: h("/specialities/"),
      groups: [
        ...specialities.map((s) => ({
          title: lang === "hi" && s.name_hi ? s.name_hi : s.name,
          href: h(`/specialities/${s.slug}/`),
          links: treatments.filter((tr) => tr.speciality_id === s.id).map((tr) => ({ label: lang === "hi" && tr.short_title_hi ? tr.short_title_hi : tr.short_title, href: h(`/${tr.slug}/`) })),
        })),
      ],
      children: [{ label: t.nav.allSpecialities, href: h("/specialities/") }],
    },
    { label: lang === "hi" ? "दाँतों का इलाज" : "Dental Care", href: h("/dental-care/") },
    { label: t.nav.doctors, href: h("/doctors/") },
    {
      label: t.nav.diagnostics, short: lang === "hi" ? "जाँच" : "Diagnostics", href: h("/facilities-diagnostics/"), children: [
        { label: t.nav.facilities, href: h("/facilities-diagnostics/") },
        { label: t.nav.equipment, href: h("/facilities-diagnostics/#equipment") },
        { label: "Audiometry", href: h("/audiometry-in-lucknow/") },
        { label: "ENT Endoscopy", href: h("/endoscopy/") },
        { label: lang === "hi" ? "ईएनटी जाँच सेवाएँ" : "ENT Diagnostic Services", href: h("/ent-diagnostic-services/") },
      ],
    },
    {
      label: t.nav.patientCare, href: h("/patient-information/"), children: [
        { label: t.nav.book, href: h("/book-appointment/") },
        { label: t.nav.appointmentStatus, href: h("/appointment-status/") },
        { label: t.nav.opdQueue, href: h("/opd-queue/") },
        { label: t.nav.insurance, href: h("/insurance-tpa/") },
        { label: t.nav.ayushman, href: h("/ayushman-bharat/"), badge: "PM-JAY" },
        { label: t.nav.patientInfo, href: h("/patient-information/") },
        { label: lang === "hi" ? "मरीज़ों के अनुभव" : "Patient Testimonials", href: h("/patient-testimonials/") },
        { label: t.nav.portal, href: h("/portal/") },
      ],
    },
    { label: t.nav.gallery, href: h("/gallery/") },
    {
      label: t.nav.resources, short: lang === "hi" ? "जानकारी" : "Resources", href: h("/health-education/"), children: [
        { label: t.nav.healthEducation, href: h("/health-education/") },
        { label: t.nav.faqs, href: h("/faqs/") },
        { label: t.nav.symptomGuide, href: h("/symptom-guide/") },
        { label: t.nav.anatomy, href: h("/ent-anatomy/") },
        { label: t.nav.hearingCheck, href: h("/hearing-check/") },
      ],
    },
    { label: t.nav.contact, short: lang === "hi" ? "संपर्क" : "Contact", href: h("/contact-us/") },
  ];
}
