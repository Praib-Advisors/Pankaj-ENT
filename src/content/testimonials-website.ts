// Patient testimonials published on the hospital's previous website (https://pankajent.com/, homepage section
// "Why Our Patients Consider us as the…"), migrated on 11 Dec 2026 at the client's instruction.
//  * Text, titles and names are copied word for word from that page (site crawl of 25 Nov 2026, re-checked on the
//    live page on 11 Dec 2026), including the original spelling. Do not edit them.
//  * Photos are the 36×36 px images that page showed next to each name (saved under /media/testimonials/).
//  * The old page showed no rating and no date for these, so none are shown (a decorative 5-star graphic appeared
//    next to two of them only; it is not a rating and is not reproduced).
//  * Their origin beyond the old website is not confirmed, so they are NOT labelled as Google reviews.
//  * The hospital confirms it holds each patient's consent to publish (see the policy on /patient-testimonials/).
//    To remove one, delete it here; to add consented testimonials later, use Admin → Testimonials.

export interface WebsiteTestimonial {
  name: string;
  photo: string | null;
  title: string | null;
  text: string;
  approval: { approvedBy: string; approvedOn: string } | null;
}

const APPROVAL = { approvedBy: "Client instruction to migrate the previous website's testimonials", approvedOn: "2026-12-11" };

export const WEBSITE_TESTIMONIALS_SOURCE = "https://pankajent.com/";

export const WEBSITE_TESTIMONIALS: WebsiteTestimonial[] = [
  { name: "Saumya Maurya", photo: "/media/testimonials/saumya-maurya.webp", title: null, text: "This hospital has very experienced doctors that’s why they give their better performance to save the life of people .", approval: APPROVAL },
  { name: "Shyam K Pandey", photo: "/media/testimonials/shyam-k-pandey.webp", title: null, text: "For ENT related problems, Pankaj ENT hospital Lucknow is the best place. Excellent facility for ENT treatment.", approval: APPROVAL },
  { name: "Medicus Conventus", photo: "/media/testimonials/medicus-conventus.webp", title: "Great ENT Doctor", text: "Timely management and treatment of my problem was done. I and grateful to this hospital for taking proper care me. Staff was very helpful.", approval: APPROVAL },
  { name: "Arbaz Khan", photo: "/media/testimonials/arbaz-khan.webp", title: "Caring ENT Doctor in Lucknow", text: "Dr. Pankaj Shrivastava is a very knowledgeable and caring doctor. He listens patiently and explains everything clearly. The staff is also very polite, supportive, and well-mannered. Overall, a great experience. Highly recommended.", approval: APPROVAL },
  { name: "Jeet Lal", photo: "/media/testimonials/jeet-lal.webp", title: null, text: "Very very good hospital doctor all staff thanku sir mera bahut achha operation ho gya", approval: APPROVAL },
  { name: "Kavita Sahi", photo: "/media/testimonials/kavita-sahi.webp", title: null, text: "Well equipped hospital, clean environment, skilled doctors and supportive staff. Best ENT hospital in lucknow.", approval: APPROVAL },
];

/** Testimonials that may be shown: approved, with a name and text. */
export function publishedWebsiteTestimonials(list = WEBSITE_TESTIMONIALS) {
  return list.filter((t) => t.approval?.approvedBy && t.approval.approvedOn && t.name.trim() && t.text.trim());
}
