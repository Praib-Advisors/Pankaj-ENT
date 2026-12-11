import { describe, it, expect, vi } from "vitest";
import { normalizePlace, getGoogleReviews, type ApiPlace } from "../../src/lib/server/google-reviews";
import { googleReviewLinks, GOOGLE_LISTING } from "../../src/content/google-reviews";

const SAMPLE: ApiPlace = {
  id: "ChIJtest", displayName: { text: "Pankaj ENT Hospital" }, formattedAddress: "Alambagh, Lucknow", rating: 4.3, userRatingCount: 120,
  googleMapsUri: "https://maps.google.com/?cid=1",
  googleMapsLinks: { reviewsUri: "https://www.google.com/maps/place//reviews", writeAReviewUri: "https://www.google.com/maps/place//writereview" },
  reviews: [
    { rating: 5, text: { text: "Translated text", languageCode: "en" }, originalText: { text: "मूल समीक्षा", languageCode: "hi" }, relativePublishTimeDescription: "a month ago", publishTime: "2026-11-01T10:00:00Z", googleMapsUri: "https://maps.google.com/r/1",
      authorAttribution: { displayName: "A. Reviewer", uri: "https://www.google.com/maps/contrib/1", photoUri: "https://lh3.googleusercontent.com/a/x" } },
    { rating: 4, text: { text: "Only text" }, authorAttribution: { displayName: "B", uri: "javascript:alert(1)" } },
    { rating: 3, authorAttribution: {} }, // no author name: dropped, never shown anonymously
  ],
};

describe("Google reviews (Places API)", () => {
  it("keeps the reviewer's original wording, rating, author link and date unchanged", () => {
    const { place, reviews } = normalizePlace(SAMPLE, "ChIJtest");
    expect(place).toMatchObject({ name: "Pankaj ENT Hospital", rating: 4.3, count: 120, reviewsUrl: SAMPLE.googleMapsLinks!.reviewsUri, writeReviewUrl: SAMPLE.googleMapsLinks!.writeAReviewUri });
    expect(reviews).toHaveLength(2);
    expect(reviews[0]).toMatchObject({ author: "A. Reviewer", rating: 5, text: "मूल समीक्षा", lang: "hi", publishTime: "2026-11-01T10:00:00Z", authorUrl: "https://www.google.com/maps/contrib/1" });
    expect(reviews[1]!.text).toBe("Only text");
    expect(reviews[1]!.authorUrl).toBeNull(); // non-https links are not rendered
  });

  it("does not call Google when the feature is off or not configured, and returns fallback links", async () => {
    const fetcher = vi.fn();
    expect(await getGoogleReviews({ GOOGLE_PLACES_API_KEY: "k", GOOGLE_PLACE_ID: "p" }, false, "en", fetcher)).toMatchObject({ status: "disabled" });
    expect(await getGoogleReviews({ GOOGLE_PLACE_ID: "p" }, true, "en", fetcher)).toMatchObject({ status: "not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
    // Without the env variable the supplied Place ID of the listing is used (links only; the API stays off).
    expect(googleReviewLinks(undefined)).toEqual({ reviewsUrl: `https://search.google.com/local/reviews?placeid=${GOOGLE_LISTING.placeId}`, writeReviewUrl: `https://search.google.com/local/writereview?placeid=${GOOGLE_LISTING.placeId}` });
    expect(googleReviewLinks("ChIJ x").writeReviewUrl).toBe("https://search.google.com/local/writereview?placeid=ChIJ%20x");
  });

  it("sends the key only in a server-side header, caches the result briefly, and degrades to links on errors", async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify(SAMPLE), { status: 200 }));
    const env = { GOOGLE_PLACES_API_KEY: "secret-key", GOOGLE_PLACE_ID: "place-cache-test" };
    const first = await getGoogleReviews(env, true, "en", ok as unknown as typeof fetch);
    expect(first.status).toBe("ok");
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("secret-key");
    expect((init.headers as Record<string, string>)["X-Goog-Api-Key"]).toBe("secret-key");
    await getGoogleReviews(env, true, "en", ok as unknown as typeof fetch);
    expect(ok).toHaveBeenCalledTimes(1); // second call served from the short-lived cache

    const failing = vi.fn(async () => new Response("quota", { status: 429 }));
    const res = await getGoogleReviews({ ...env, GOOGLE_PLACE_ID: "place-error-test" }, true, "en", failing as unknown as typeof fetch);
    expect(res).toMatchObject({ status: "unavailable", links: { writeReviewUrl: "https://search.google.com/local/writereview?placeid=place-error-test" } });
  });
});
