import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";
import { CONDITIONS } from "@/content/conditions";

export interface NavLink { label: string; href: string; description?: string; badge?: string }
export interface NavGroup { title: string; href?: string; links: NavLink[] }
export interface NavItem {
  label: string;
  short?: string;
  href: string;
  /** Simple dropdown links (used when there are no groups). */
  children?: NavLink[];
  /** Mega-menu columns. */
  groups?: NavGroup[];
}

export interface NavTreatment { slug: string; short_title: string; short_title_hi: string | null; speciality_id: string | null; kind?: "treatment" | "clinic" | "diagnostic" }
export interface NavSpeciality { id: string; name: string; name_hi: string | null; slug: string }

/**
 * Main navigation: four grouped categories (hospital, specialities & treatments, patient services, health library).
 * Every href is an existing route. Treatment and speciality names come from the published database content (unconfirmed
 * services are filtered out by the caller), so the menus never list a service the CMS does not publish.
 */
export function buildNav(lang: Lang, t: Dict, specialities: NavSpeciality[], treatments: NavTreatment[]): NavItem[] {
  const h = (p: string) => href(lang, p);
  const hi = lang === "hi";
  const tt = (tr: NavTreatment) => (hi && tr.short_title_hi ? tr.short_title_hi : tr.short_title);
  const order = { treatment: 0, clinic: 1, diagnostic: 2 } as const;
  const conditionLinks = CONDITIONS.map((c) => ({ label: hi ? c.nameHi : c.name, href: h(`/conditions/${c.slug}/`) }));
  const half = Math.ceil(conditionLinks.length / 2);

  return [
    {
      label: hi ? "अस्पताल" : "Hospital", href: h("/about-us/"),
      groups: [
        {
          title: hi ? "हमारे बारे में" : "About us", href: h("/about-us/"), links: [
            { label: t.nav.aboutHospital, href: h("/about-us/") },
            { label: t.nav.journey, href: h("/about-us/#journey") },
            { label: t.nav.mission, href: h("/about-us/#mission") },
            { label: t.nav.accreditation, href: h("/about-us/#accreditation") },
            { label: t.nav.whyChoose, href: h("/about-us/#why-choose") },
          ],
        },
        {
          title: hi ? "डॉक्टर और सुविधाएँ" : "Doctors & facilities", links: [
            { label: hi ? "हमारे डॉक्टर" : "Our Doctors", href: h("/doctors/") },
            { label: t.nav.facilities, href: h("/facilities-diagnostics/") },
            { label: t.nav.equipment, href: h("/facilities-diagnostics/#equipment") },
            { label: t.nav.gallery, href: h("/gallery/") },
          ],
        },
        {
          title: hi ? "अस्पताल आएँ" : "Visit", links: [
            { label: t.nav.contact, href: h("/contact-us/") },
            { label: hi ? "ओपीडी समय और टोकन" : "OPD timings & token queue", href: h("/opd-queue/") },
            { label: hi ? "इमरजेंसी और एम्बुलेंस" : "Emergency & ambulance", href: h("/patient-information/#emergency") },
          ],
        },
      ],
    },
    {
      label: hi ? "विशेषताएँ और इलाज" : "Specialities & Treatments", href: h("/specialities/"),
      groups: specialities
        .map((s) => ({
          title: hi && s.name_hi ? s.name_hi : s.name, href: h(`/specialities/${s.slug}/`),
          links: treatments.filter((tr) => tr.speciality_id === s.id).sort((a, b) => order[a.kind ?? "treatment"] - order[b.kind ?? "treatment"]).map((tr) => ({ label: tt(tr), href: h(`/${tr.slug}/`) })),
        }))
        .filter((g) => g.links.length > 0),
      children: [
        { label: t.nav.allSpecialities, href: h("/specialities/") },
        { label: hi ? "ईएनटी जाँच सेवाएँ" : "ENT Diagnostic Services", href: h("/ent-diagnostic-services/") },
        { label: hi ? "दाँतों का इलाज" : "Dental Care", href: h("/dental-care/") },
        { label: t.nav.symptomGuide, href: h("/symptom-guide/") },
      ],
    },
    {
      label: hi ? "मरीज़ सेवाएँ" : "Patient Services", href: h("/patient-information/"),
      groups: [
        {
          title: hi ? "अपॉइंटमेंट" : "Appointments", links: [
            { label: t.nav.book, href: h("/book-appointment/") },
            { label: t.nav.appointmentStatus, href: h("/appointment-status/") },
            { label: t.nav.opdQueue, href: h("/opd-queue/") },
            { label: t.nav.portal, href: h("/portal/") },
          ],
        },
        {
          title: hi ? "बीमा और योजनाएँ" : "Insurance & schemes", links: [
            { label: t.nav.insurance, href: h("/insurance-tpa/") },
            { label: t.nav.ayushman, href: h("/ayushman-bharat/"), badge: "PM-JAY" },
          ],
        },
        {
          title: hi ? "जानकारी और फ़ीडबैक" : "Information & feedback", links: [
            { label: t.nav.patientInfo, href: h("/patient-information/") },
            { label: hi ? "मरीज़ों के रिव्यू" : "Patient Reviews", href: h("/patient-testimonials/") },
            { label: t.nav.faqs, href: h("/faqs/") },
          ],
        },
      ],
    },
    {
      label: hi ? "हेल्थ लाइब्रेरी" : "Health Library", href: h("/health-education/"),
      groups: [
        { title: hi ? "बीमारियाँ और समस्याएँ" : "Diseases & conditions", href: h("/conditions/"), links: conditionLinks.slice(0, half) },
        { title: hi ? "और बीमारियाँ" : "More conditions", links: conditionLinks.slice(half) },
        {
          title: hi ? "समझें" : "Learn", links: [
            { label: t.nav.healthEducation, href: h("/health-education/") },
            { label: t.nav.symptomGuide, href: h("/symptom-guide/") },
            { label: t.nav.anatomy, href: h("/ent-anatomy/") },
            { label: t.nav.hearingCheck, href: h("/hearing-check/") },
          ],
        },
      ],
    },
  ];
}
