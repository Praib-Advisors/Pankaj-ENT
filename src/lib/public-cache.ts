import { todayIST } from "./time";

const PUBLIC_PAGES = new Set([
  "/", "/about-us/", "/ayushman-bharat/", "/contact-us/", "/dental-care/",
  "/doctors/", "/ent-anatomy/", "/ent-diagnostic-services/", "/facilities-diagnostics/",
  "/faqs/", "/gallery/", "/health-education/", "/hearing-check/", "/insurance-tpa/",
  "/patient-information/", "/patient-testimonials/", "/sitemap/", "/specialities/",
  "/symptom-guide/", "/privacy-policy/", "/terms/", "/medical-disclaimer/",
  "/cancellation-policy/", "/patient-consent/", "/robots.txt", "/sitemap.xml",
]);
const PUBLIC_DETAIL = /^\/(?:specialities|doctors|health-education)\/[a-z0-9-]+\/$/;
const TREATMENT_PATH = /^\/([a-z0-9-]+)\/$/;
const DYNAMIC_PATH = /^\/(?:admin|api|appointment-status|book-appointment|en|hi|opd-queue|portal)(?:\/|$)/;
const BYPASS_HEADERS = [
  "authorization", "cookie", "range", "if-match", "if-none-match", "if-modified-since",
  "if-unmodified-since", "rsc", "next-router-state-tree", "next-router-prefetch",
  "next-router-segment-prefetch", "next-url", "next-action", "x-deployment-id",
];

// A revision changes in the same D1 transaction as the CMS write. Time-based
// publication and accreditation also change the key without a database write.
const CACHE_STATE = `
  SELECT revision,
    (SELECT MAX(starts_at) FROM announcements WHERE status = 'published' AND starts_at <= ?1) AS announcement_start,
    (SELECT MAX(ends_at) FROM announcements WHERE status = 'published' AND ends_at < ?1) AS announcement_end,
    (SELECT MAX(starts_at) FROM homepage_banners WHERE status = 'published' AND starts_at <= ?1) AS banner_start,
    (SELECT MAX(ends_at) FROM homepage_banners WHERE status = 'published' AND ends_at < ?1) AS banner_end
  FROM public_content_revision
  WHERE id = 1 AND (?2 IS NULL OR EXISTS (SELECT 1 FROM treatments WHERE slug = ?2 AND status = 'published'))
`;

export async function publicCacheKey(request: Request, env: CloudflareEnv): Promise<Request | null> {
  if (request.method !== "GET" || BYPASS_HEADERS.some((name) => request.headers.has(name))) return null;

  const url = new URL(request.url);
  if (url.search) return null;
  const path = url.pathname.startsWith("/hi/") ? url.pathname.slice(3) : url.pathname;
  if (DYNAMIC_PATH.test(path)) return null;
  const known = PUBLIC_PAGES.has(path) || PUBLIC_DETAIL.test(path);
  const slug = known ? null : TREATMENT_PATH.exec(path)?.[1];
  if (!known && !slug) return null;

  const now = new Date();
  // Preview/local databases can start before the revision migration. Render
  // from live data if invalidation is unavailable.
  const state = await env.DB.prepare(CACHE_STATE).bind(now.toISOString(), slug ?? null).first().catch(() => null);
  if (!state || !env.WORKER_VERSION?.id) return null;

  url.searchParams.set("__public_render", JSON.stringify([
    env.WORKER_VERSION.id, todayIST(now), now.getUTCFullYear(), state,
  ]));
  return new Request(url);
}
