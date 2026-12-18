import type { Dict, Lang } from "@/i18n/dictionaries";
import { href } from "@/i18n/dictionaries";
import { CONDITIONS } from "@/content/conditions";

export interface NavLink { label: string; href: string; description?: string; badge?: string }
export interface NavGroup { title: string; href?: string; links: NavLink[] }
export interface NavFeature { title: string; body: string; href: string; cta: string }
export interface NavItem {
  label: string;
  short?: string;
  href: string;
  /** Simple dropdown links (used when there are no groups). */
  children?: NavLink[];
  /** Mega-menu columns. */
  groups?: NavGroup[];
  /** Highlighted card shown beside the columns of a mega menu. */
  feature?: NavFeature;
}

export interface NavTreatment { slug: string; short_title: string; short_title_hi: string | null; speciality_id: string | null; kind?: "treatment" | "clinic" | "diagnostic" }
export interface NavSpeciality { id: string; name: string; name_hi: string | null; slug: string }

/**
 * Main navigation. Labels follow the redesign brief; every href is an existing route. Treatment and speciality
 * names come from the published database content, so the menus never list a service the CMS does not publish.
 */
export function buildNav(lang: Lang, t: Dict, specialities: NavSpeciality[], treatments: NavTreatment[]): NavItem[] {
  const h = (p: string) => href(lang, p);
  const hi = lang === "hi";
  const tt = (tr: NavTreatment) => (hi && tr.short_title_hi ? tr.short_title_hi : tr.short_title);
  const procedures = treatments.filter((tr) => tr.kind === "treatment" || !tr.kind);
  const clinics = treatments.filter((tr) => tr.kind === "clinic");
  const diagnostics = treatments.filter((tr) => tr.kind === "diagnostic");
  const conditionLinks = CONDITIONS.map((c) => ({ label: hi ? c.nameHi : c.name, href: h(`/conditions/${c.slug}/`) }));

  return [
    { label: t.nav.home, href: h("/") },
    {
      label: t.nav.about, short: t.nav.about, href: h("/about-us/"),
      children: [
        { label: t.nav.aboutHospital, href: h("/about-us/") },
        { label: t.nav.journey, href: h("/about-us/#journey") },
        { label: t.nav.mission, href: h("/about-us/#mission") },
        { label: t.nav.accreditation, href: h("/about-us/#accreditation") },
        { label: t.nav.infrastructure, href: h("/facilities-diagnostics/") },
        { label: t.nav.whyChoose, href: h("/about-us/#why-choose") },
        { label: t.nav.gallery, href: h("/gallery/") },
      ],
    },
    { label: hi ? "हमारे डॉक्टर" : "Our Doctors", short: t.nav.doctors, href: h("/doctors/") },
    {
      label: hi ? "ईएनटी विशेषताएँ" : "ENT Specialties", short: t.nav.specialities, href: h("/specialities/"),
      groups: [
        {
          title: hi ? "विभाग" : "Departments", href: h("/specialities/"),
          links: [
            ...specialities.map((s) => ({ label: hi && s.name_hi ? s.name_hi : s.name, href: h(`/specialities/${s.slug}/`) })),
            { label: hi ? "दाँतों का इलाज" : "Dental Care", href: h("/dental-care/") },
          ],
        },
        ...(clinics.length ? [{ title: hi ? "विशेष क्लिनिक" : "Specialised clinics", links: clinics.map((c) => ({ label: tt(c), href: h(`/${c.slug}/`) })) }] : []),
      ],
      feature: { title: hi ? "किस विभाग में दिखाएँ?" : "Not sure which department?", body: hi ? "अपनी समस्या चुनें और जानें कि कौन-सा विभाग आमतौर पर इसे देखता है।" : "Choose what you are experiencing to see which department usually evaluates it.", href: h("/symptom-guide/"), cta: hi ? "सिम्पटम गाइड" : "Symptom guide" },
    },
    {
      label: hi ? "बीमारियाँ और समस्याएँ" : "Diseases & Conditions", short: hi ? "समस्याएँ" : "Conditions", href: h("/conditions/"),
      groups: [
        { title: hi ? "कान, नाक और गला" : "Ear, nose & throat", href: h("/conditions/"), links: conditionLinks.slice(0, 8) },
        { title: hi ? "और बीमारियाँ" : "More conditions", links: [...conditionLinks.slice(8), { label: hi ? "सभी बीमारियाँ" : "All conditions", href: h("/conditions/") }] },
        {
          title: hi ? "समझें" : "Learn", links: [
            { label: t.nav.symptomGuide, href: h("/symptom-guide/") },
            { label: t.nav.anatomy, href: h("/ent-anatomy/") },
            { label: t.nav.healthEducation, href: h("/health-education/") },
            { label: t.nav.hearingCheck, href: h("/hearing-check/") },
          ],
        },
      ],
    },
    {
      label: hi ? "इलाज और प्रक्रियाएँ" : "Treatments & Procedures", short: hi ? "इलाज" : "Treatments", href: h("/specialities/"),
      groups: specialities
        .map((s) => ({ title: hi && s.name_hi ? s.name_hi : s.name, href: h(`/specialities/${s.slug}/`), links: procedures.filter((tr) => tr.speciality_id === s.id).map((tr) => ({ label: tt(tr), href: h(`/${tr.slug}/`) })) }))
        .filter((g) => g.links.length > 0),
      children: [{ label: t.nav.allSpecialities, href: h("/specialities/") }],
    },
    {
      label: hi ? "जाँच और सुनने की देखभाल" : "Diagnostics & Hearing Care", short: hi ? "जाँच" : "Diagnostics", href: h("/facilities-diagnostics/"),
      groups: [
        {
          title: hi ? "जाँच और तकनीक" : "Diagnostics & technology", href: h("/facilities-diagnostics/"), links: [
            { label: t.nav.facilities, href: h("/facilities-diagnostics/") },
            { label: t.nav.equipment, href: h("/facilities-diagnostics/#equipment") },
            { label: hi ? "ईएनटी जाँच सेवाएँ" : "ENT Diagnostic Services", href: h("/ent-diagnostic-services/") },
            ...diagnostics.map((d) => ({ label: tt(d), href: h(`/${d.slug}/`) })),
          ],
        },
        {
          title: hi ? "सुनने की देखभाल" : "Hearing care", links: [
            { label: hi ? "सुनने की जाँच (ऑडियोमेट्री)" : "Hearing test (Audiometry)", href: h("/audiometry-in-lucknow/") },
            { label: hi ? "हियरिंग एड ट्रायल और प्रोग्रामिंग" : "Hearing aid trial & programming", href: h("/facilities-diagnostics/#hearing-aid-trial") },
            { label: t.nav.hearingCheck, href: h("/hearing-check/") },
          ],
        },
      ],
    },
    {
      label: hi ? "मरीज़ सेवाएँ" : "Patient Services", short: hi ? "मरीज़ सेवाएँ" : "Patients", href: h("/patient-information/"),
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
          title: hi ? "बीमा और जानकारी" : "Insurance & information", links: [
            { label: t.nav.insurance, href: h("/insurance-tpa/") },
            { label: t.nav.ayushman, href: h("/ayushman-bharat/"), badge: "PM-JAY" },
            { label: t.nav.patientInfo, href: h("/patient-information/") },
            { label: hi ? "मरीज़ों के रिव्यू" : "Patient Reviews", href: h("/patient-testimonials/") },
          ],
        },
      ],
    },
    {
      label: hi ? "हेल्थ लाइब्रेरी" : "Health Library", short: hi ? "लाइब्रेरी" : "Library", href: h("/health-education/"),
      children: [
        { label: t.nav.healthEducation, href: h("/health-education/") },
        { label: t.nav.faqs, href: h("/faqs/") },
        { label: t.nav.symptomGuide, href: h("/symptom-guide/") },
        { label: t.nav.anatomy, href: h("/ent-anatomy/") },
        { label: t.nav.hearingCheck, href: h("/hearing-check/") },
      ],
    },
    { label: t.nav.contact, short: hi ? "संपर्क" : "Contact", href: h("/contact-us/") },
  ];
}
