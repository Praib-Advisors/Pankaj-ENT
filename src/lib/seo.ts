import "server-only";
import type { Metadata } from "next";
import { getDb, getEnv } from "./server/db";
import { getSeoOverride } from "./server/content";
import type { Lang } from "@/i18n/dictionaries";
import type { HospitalInfo } from "./server/settings";

export async function siteUrl(): Promise<string> {
  const env = await getEnv();
  return (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Staging/development are never indexable. */
export async function robotsForEnv(): Promise<Metadata["robots"]> {
  const env = await getEnv();
  return env.APP_ENV === "production" ? { index: true, follow: true } : { index: false, follow: false };
}

export async function pageMetadata(o: { lang: Lang; path: string; title: string; description: string; image?: string; noindex?: boolean }): Promise<Metadata> {
  const base = await siteUrl();
  const enPath = o.path;
  const hiPath = o.path === "/" ? "/hi/" : `/hi${o.path}`;
  const canonical = o.lang === "hi" ? hiPath : enPath;
  const env = await getEnv();
  // Staff overrides (Admin → SEO metadata) take precedence for the matching path.
  const ov = await getSeoOverride(await getDb(), o.path).catch(() => null);
  if (ov?.title) o = { ...o, title: ov.title };
  if (ov?.description) o = { ...o, description: ov.description };
  if (ov?.og_image) o = { ...o, image: ov.og_image };
  if (ov?.noindex) o = { ...o, noindex: true };
  const img = o.image?.startsWith("/media/") && /\.webp$/.test(o.image) ? o.image.replace(/^\/media\//, "/media/w1200/") : o.image;
  const canon = ov?.canonical || `${base}${canonical}`;
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: canon, languages: { "en-IN": `${base}${enPath}`, "hi-IN": `${base}${hiPath}`, "x-default": `${base}${enPath}` } },
    openGraph: { title: o.title, description: o.description, url: canon, images: img ? [{ url: img }] : undefined, locale: o.lang === "hi" ? "hi_IN" : "en_IN" },
    robots: o.noindex || env.APP_ENV !== "production" ? { index: false, follow: !o.noindex } : undefined,
  };
}

/** Hospital / MedicalClinic structured data from verified settings only (no ratings, no 24x7 hours, no keywords). */
export function hospitalJsonLd(h: HospitalInfo, base: string) {
  return {
    "@context": "https://schema.org",
    "@type": ["Hospital", "MedicalClinic"],
    "@id": `${base}/#hospital`,
    name: h.name,
    alternateName: h.nameHi,
    url: `${base}/`,
    logo: `${base}/media/brand/pankaj-ent-logo.webp`,
    image: `${base}/media/w1200/hospital-exterior-wide.webp`,
    telephone: h.phone,
    email: h.email,
    medicalSpecialty: "Otolaryngologic",
    address: { "@type": "PostalAddress", streetAddress: h.addressLine, addressLocality: h.city, addressRegion: h.state, postalCode: h.pincode, addressCountry: "IN" },
    geo: { "@type": "GeoCoordinates", latitude: h.geo.lat, longitude: h.geo.lng },
    hasMap: h.mapUrl,
    sameAs: [h.social.facebook, h.social.instagram].filter(Boolean),
  };
}

export function breadcrumbJsonLd(base: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${base}${it.path}` })),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) };
}
