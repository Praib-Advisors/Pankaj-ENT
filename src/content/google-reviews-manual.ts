// Manually selected Google reviews, shown until the Google Places API is switched on (then the live reviews replace
// them in the same section and the same card design; the two lists are never shown together).
//
// HOW TO ADD A REVIEW (copy everything exactly from the hospital's Google Maps listing; never edit, shorten or translate):
//  1. author     — reviewer name exactly as Google shows it.
//  2. photo      — the reviewer's Google profile photo URL (https://lh3.googleusercontent.com/…) or a saved copy under
//                  /media/reviews/, only if the reviewer has a photo and its use is permitted; otherwise null
//                  (a coloured initials avatar is shown).
//  3. rating     — the star rating shown on Google (1–5).
//  4. date       — the date the review was posted, as YYYY-MM-DD (Google shows "2 months ago": open the review's
//                  menu → Share, or note the date from the hospital's Business Profile, which shows the exact date).
//  5. text       — the original review text, word for word, including the reviewer's own spelling.
//  6. reviewUrl  — the review's own Google Maps link (review menu → Share), or null.
//  7. approval   — who at the hospital approved publishing it, and when. Reviews without approval are not shown.
// Do not add reviews that mention a patient's diagnosis, treatment details or other sensitive health information
// unless the reviewer and the hospital have agreed to it (NMC advertising guidance; DPDP Act).
//
// Status (11 Dec 2026): no individual Google review has been supplied yet (Google Maps shows automated browsers only a
// "limited view" without reviews), so this list is empty. The section shows the dated rating snapshot, the Google
// buttons and the previous website's testimonials (src/content/testimonials-website.ts, labelled as such).

export interface ManualGoogleReview {
  author: string;
  photo: string | null;
  rating: number;
  /** YYYY-MM-DD, the date the review was posted on Google. */
  date: string;
  text: string;
  /** Language of the review text, e.g. "en" or "hi". */
  lang?: string;
  reviewUrl: string | null;
  approval: { approvedBy: string; approvedOn: string } | null;
}

/** The listing's overall rating and total review count as shown on Google, and the date they were read (YYYY-MM-DD). */
// Snapshot supplied on 11 Dec 2026 (also visible on the listing that day: 4.2). Update the date whenever it is re-read.
export const MANUAL_REVIEW_SUMMARY: { rating: number; count: number; checkedOn: string } | null = { rating: 4.2, count: 545, checkedOn: "2026-12-11" };

export const MANUAL_GOOGLE_REVIEWS: ManualGoogleReview[] = [];
