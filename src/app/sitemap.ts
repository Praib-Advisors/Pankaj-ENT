import type { MetadataRoute } from "next";
import { getDb, getEnv } from "@/lib/server/db";
import { getPublishedTreatments, getDoctors, getArticles } from "@/lib/server/content";
import { LEGAL } from "@/content/legal";

export const dynamic = "force-dynamic";

const STATIC = ["/", "/about-us/", "/specialities/", "/doctors/", "/facilities-diagnostics/", "/patient-information/", "/insurance-tpa/", "/ayushman-bharat/", "/gallery/", "/health-education/", "/faqs/", "/symptom-guide/", "/ent-anatomy/", "/hearing-check/", "/book-appointment/", "/contact-us/", "/ent-diagnostic-services/", "/patient-testimonials/", "/sitemap/", "/dental-care/",
  ...LEGAL.filter((d) => d.approved).map((d) => `/${d.slug}/`),
  "/specialities/ear-hearing-balance/", "/specialities/nose-sinus/", "/specialities/throat-voice-speech/", "/specialities/head-neck/"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const env = await getEnv();
  const base = (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const db = await getDb();
  const [trs, docs, arts] = await Promise.all([getPublishedTreatments(db), getDoctors(db), getArticles(db)]);
  const paths = [...STATIC, ...trs.map((t) => `/${t.slug}/`), ...docs.map((d) => `/doctors/${d.slug}/`), ...arts.map((a) => `/health-education/${a.slug}/`)];
  return paths.flatMap((p) => {
    const hi = p === "/" ? "/hi/" : `/hi${p}`;
    const alternates = { languages: { "en-IN": `${base}${p}`, "hi-IN": `${base}${hi}` } };
    return [
      { url: `${base}${p}`, changeFrequency: "monthly" as const, priority: p === "/" ? 1 : 0.7, alternates },
      { url: `${base}${hi}`, changeFrequency: "monthly" as const, priority: p === "/" ? 0.9 : 0.5, alternates },
    ];
  });
}
