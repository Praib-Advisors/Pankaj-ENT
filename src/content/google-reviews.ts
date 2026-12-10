// Google Business Profile listing supplied by the client (Dec 2026). The share link resolves to the Google knowledge
// graph entity below; its exact Place ID, name and address are confirmed with `node scripts/resolve-place-id.mjs` once a
// Places API key exists, and the Place ID is then set as the GOOGLE_PLACE_ID variable (wrangler.jsonc / .dev.vars).
export const GOOGLE_LISTING = {
  shareUrl: "https://share.google/hOSHEKhvrUMxDCtwH",
  /** The same listing in Google Maps (same entity /g/11bytyn8yb and coordinates; this is the site's "Get Directions" link). */
  mapsUrl: "https://maps.app.goo.gl/R5QhmUrmXgFtfi856",
  /** Knowledge-graph id the share link resolved to on 10 Dec 2026. Not a Place ID. */
  kgmid: "/g/11bytyn8yb",
  /** Business name shown on the listing when the share link was resolved (differs from the website name: see docs). */
  listedName: "Pankaj Ear.Nose.Throat Hospital No. 1",
} as const;

/** Public links for a listing. With a Place ID they open the reviews / review form directly. Without one, reviews
    open the listing in Google Maps and "Write a review" uses the client's share link (its Google panel has the button). */
export function googleReviewLinks(placeId: string | undefined | null) {
  const id = placeId?.trim();
  if (!id) return { reviewsUrl: GOOGLE_LISTING.mapsUrl, writeReviewUrl: GOOGLE_LISTING.shareUrl };
  const q = encodeURIComponent(id);
  return {
    reviewsUrl: `https://search.google.com/local/reviews?placeid=${q}`,
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${q}`,
  };
}
