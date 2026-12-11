import "server-only";
import { googleReviewLinks } from "@/content/google-reviews";

// Google reviews through the official Places API (New), Place Details:
//   https://developers.google.com/maps/documentation/places/web-service/place-details
// Places returns at most 5 reviews chosen by Google, so this is a selection, never "all reviews".
// Policy notes (Google Maps Platform terms and Places attribution requirements):
//  * review text, rating, author name/photo/link are shown exactly as returned; nothing is edited or invented;
//  * each review links to its author and the page carries the Google Maps attribution;
//  * content is cached only briefly for performance (CACHE_SECONDS) in the Workers cache / process memory, never
//    written to the database;
//  * the API key stays on the server (it is never sent to the browser).

export const CACHE_SECONDS = 6 * 60 * 60;
const FAIL_SECONDS = 10 * 60;
const FIELDS = "id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,googleMapsLinks,reviews";

export interface PublicReview {
  author: string; authorUrl: string | null; photo: string | null; rating: number;
  text: string; lang: string | null; relativeTime: string | null; publishTime: string | null; reviewUrl: string | null;
}
export interface PublicPlace { name: string; address: string | null; rating: number | null; count: number | null; reviewsUrl: string; writeReviewUrl: string; mapsUrl: string | null }
export type ReviewsResult =
  | { status: "ok"; place: PublicPlace; reviews: PublicReview[]; fetchedAt: string }
  | { status: "disabled" | "not_configured" | "unavailable"; links: { reviewsUrl: string; writeReviewUrl: string } };

/* Shape of the Places API (New) response fields requested in FIELDS. */
interface ApiText { text?: string; languageCode?: string }
interface ApiReview {
  rating?: number; text?: ApiText; originalText?: ApiText; relativePublishTimeDescription?: string; publishTime?: string; googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
}
export interface ApiPlace {
  id?: string; displayName?: ApiText; formattedAddress?: string; rating?: number; userRatingCount?: number; googleMapsUri?: string;
  googleMapsLinks?: { reviewsUri?: string; writeAReviewUri?: string }; reviews?: ApiReview[];
}

const https = (u: string | undefined) => (u && /^https:\/\//.test(u) ? u : null);

/** Maps the API response to what the page shows. Text is the reviewer's original wording (originalText), untouched. */
export function normalizePlace(p: ApiPlace, placeId: string): { place: PublicPlace; reviews: PublicReview[] } {
  const fallback = googleReviewLinks(placeId);
  const reviews = (p.reviews ?? [])
    .map((r): PublicReview | null => {
      const text = r.originalText?.text ?? r.text?.text ?? "";
      const author = r.authorAttribution?.displayName?.trim();
      if (!author || typeof r.rating !== "number") return null;
      return {
        author, authorUrl: https(r.authorAttribution?.uri), photo: https(r.authorAttribution?.photoUri), rating: r.rating,
        text, lang: r.originalText?.languageCode ?? r.text?.languageCode ?? null,
        relativeTime: r.relativePublishTimeDescription ?? null, publishTime: r.publishTime ?? null, reviewUrl: https(r.googleMapsUri),
      };
    })
    .filter((r): r is PublicReview => r !== null);
  return {
    place: {
      name: p.displayName?.text ?? "", address: p.formattedAddress ?? null,
      rating: typeof p.rating === "number" ? p.rating : null, count: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
      reviewsUrl: https(p.googleMapsLinks?.reviewsUri) ?? fallback.reviewsUrl,
      writeReviewUrl: https(p.googleMapsLinks?.writeAReviewUri) ?? fallback.writeReviewUrl,
      mapsUrl: https(p.googleMapsUri),
    },
    reviews,
  };
}

type Env = { GOOGLE_PLACES_API_KEY?: string; GOOGLE_PLACE_ID?: string };
type Cached = { at: number; ttl: number; value: ReviewsResult };
const memory = new Map<string, Cached>();

// Workers Cache API (per data centre). Absent under `next dev`, where the in-memory map alone is used.
function edgeCache(): Cache | null {
  const c = (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches;
  return c?.default ?? null;
}

async function readCache(key: string): Promise<ReviewsResult | null> {
  const m = memory.get(key);
  if (m && Date.now() - m.at < m.ttl * 1000) return m.value;
  const edge = edgeCache();
  if (!edge) return null;
  const hit = await edge.match(key).catch(() => undefined);
  if (!hit) return null;
  const value = (await hit.json()) as ReviewsResult;
  memory.set(key, { at: Date.now(), ttl: 300, value });
  return value;
}

async function writeCache(key: string, value: ReviewsResult, ttl: number) {
  memory.set(key, { at: Date.now(), ttl, value });
  const edge = edgeCache();
  if (edge) await edge.put(key, new Response(JSON.stringify(value), { headers: { "content-type": "application/json", "cache-control": `max-age=${ttl}` } })).catch(() => undefined);
}

/** True only when the flag is ON and the Place ID and API key are both set, i.e. when a live request can succeed. */
export function googleReviewsActive(env: Env, enabled: boolean): boolean {
  return Boolean(enabled && env.GOOGLE_PLACE_ID?.trim() && env.GOOGLE_PLACES_API_KEY);
}

export async function getGoogleReviews(env: Env, enabled: boolean, lang: "en" | "hi" = "en", fetcher: typeof fetch = fetch): Promise<ReviewsResult> {
  const placeId = env.GOOGLE_PLACE_ID?.trim();
  const links = googleReviewLinks(placeId);
  if (!enabled) return { status: "disabled", links };
  if (!placeId || !env.GOOGLE_PLACES_API_KEY) return { status: "not_configured", links };

  const key = `https://google-reviews.cache/v1/${encodeURIComponent(placeId)}/${lang}`;
  const cached = await readCache(key);
  if (cached) return cached;

  try {
    const res = await fetcher(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=${lang}`, {
      headers: { "X-Goog-Api-Key": env.GOOGLE_PLACES_API_KEY, "X-Goog-FieldMask": FIELDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Places API ${res.status}`);
    const { place, reviews } = normalizePlace((await res.json()) as ApiPlace, placeId);
    const value: ReviewsResult = { status: "ok", place, reviews, fetchedAt: new Date().toISOString() };
    await writeCache(key, value, CACHE_SECONDS);
    return value;
  } catch (e) {
    console.error("google-reviews:", e instanceof Error ? e.message : "fetch failed");
    const value: ReviewsResult = { status: "unavailable", links };
    memory.set(key, { at: Date.now(), ttl: FAIL_SECONDS, value });
    return value;
  }
}
