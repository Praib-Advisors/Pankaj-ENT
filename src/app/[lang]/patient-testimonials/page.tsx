import type { Metadata } from "next";
import { Quote, MessageSquareHeart, ShieldCheck } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getTestimonials } from "@/lib/server/content";
import { PageBanner, SectionHeading, SplitButton } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { getEnv } from "@/lib/server/db";
import { GoogleReviews } from "@/components/features/google-reviews";
import { googleReviewLinks, manualGoogleReviews, manualReviewSummary } from "@/content/google-reviews";
import { publishedWebsiteTestimonials } from "@/content/testimonials-website";
import { googleReviewsActive } from "@/lib/server/google-reviews";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/patient-testimonials/", title: lang === "hi" ? "मरीज़ों के रिव्यू" : "Patient Reviews", description: "Patient reviews of Pankaj ENT Hospital, Lucknow, from Google and shared by patients with their written consent." });
}

/**
 * Testimonials are shown only when the "testimonials_public" flag is enabled AND each entry has a recorded consent
 * (getTestimonials). Until then the page says so honestly — no placeholder or invented reviews.
 */
export default async function Testimonials({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { db, s, t, h, L } = await pageCtx(lang);
  const items = s.flags.testimonials_public ? await getTestimonials(db) : [];
  const env = await getEnv();
  const reviewLinks = googleReviewLinks(env.GOOGLE_PLACE_ID);
  return (
    <>
      <PageBanner {...pageBanner("testimonials", lang, s.hospital)} image="/media/photo-waiting-hall.webp" imageAlt={L("Patients sitting in the hospital waiting hall", "अस्पताल के वेटिंग हॉल में बैठे मरीज़")} title={L("Patient Reviews", "मरीज़ों के रिव्यू")} subtitle={L("Experiences shared by our patients, with their consent.", "हमारे मरीज़ों द्वारा सहमति के साथ साझा किए गए अनुभव।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.patientCare }, { label: L("Patient Reviews", "मरीज़ों के रिव्यू") }]} />

      <section className="container-x mt-12" aria-labelledby="google-reviews-h">
        <SectionHeading id="google-reviews-h" eyebrow={L("Patient Reviews & Experiences", "मरीज़ों के रिव्यू और अनुभव")} title={L("What Our Patients Say", "हमारे मरीज़ क्या कहते हैं")} />
        {lang === "hi" && <p className="mt-6 rounded-[var(--radius-card)] border border-lavender-2 bg-lavender px-4 py-3 text-[14.5px]">मरीज़ों के रिव्यू उसी भाषा में दिखाए गए हैं जिसमें उन्होंने लिखे थे, ताकि उनके शब्द न बदलें।</p>}
        <div className="mt-6"><GoogleReviews lang={lang} fallbackLinks={reviewLinks} active={googleReviewsActive(env, Boolean(s.flags.google_reviews))} manual={manualGoogleReviews()} manualSummary={manualReviewSummary()} testimonials={publishedWebsiteTestimonials().map(({ name, photo, title, text }) => ({ name, photo, title, text }))} /></div>
      </section>

      {items.length > 0 ? (
        <section className="container-x mt-12">
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((x) => (
              <li key={x.id} className="reveal card flex flex-col p-6">
                <Quote className="size-8 text-teal" aria-hidden />
                <p className="mt-3 flex-1 text-[15.5px] leading-7">{x.body}</p>
                <p className="mt-4 font-semibold text-ink">{x.display_name}</p>
                {x.video_url && <video src={x.video_url} controls preload="none" className="mt-4 w-full rounded-[10px] bg-black" />}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="container-x mt-12">
          <div className="card flex flex-col items-center gap-3 p-8 text-center md:p-12">
            <span className="grid size-16 place-items-center rounded-full bg-teal/15 text-teal-strong"><MessageSquareHeart className="size-8" aria-hidden /></span>
            <h2 className="text-[24px] font-semibold text-ink">{L("Share Your Experience", "अपना अनुभव शेयर करें")}</h2>
            <p className="max-w-2xl text-[16px] leading-7">{L("Tell us about your visit to Pankaj ENT Hospital. Testimonials are published here only with the patient's written consent.", "पंकज ईएनटी अस्पताल में अपने अनुभव के बारे में बताएँ। अनुभव यहाँ सिर्फ़ मरीज़ की लिखित सहमति से प्रकाशित होते हैं।")}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <SplitButton href={h("/contact-us/")}>{L("Share your experience", "अपना अनुभव शेयर करें")}</SplitButton>
            </div>
          </div>
        </section>
      )}

      <section className="container-x mt-12" aria-labelledby="policy-h">
        <SectionHeading id="policy-h" align="left" eyebrow={L("Our policy", "हमारी नीति")} title={L("How We Handle Testimonials", "हम अनुभवों को कैसे प्रकाशित करते हैं")} />
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            L("Published only with the patient's written consent, which can be withdrawn at any time.", "सिर्फ़ मरीज़ की लिखित सहमति से प्रकाशित, जिसे कभी भी वापस लिया जा सकता है।"),
            L("No medical records, reports or identifiable images of other patients are shown.", "किसी अन्य मरीज़ के मेडिकल रिकॉर्ड, रिपोर्ट या पहचान योग्य चित्र नहीं दिखाए जाते।"),
            L("Experiences are individual; outcomes differ from patient to patient.", "अनुभव व्यक्तिगत होते हैं; नतीजे हर मरीज़ में अलग होते हैं।"),
          ].map((x) => <li key={x} className="flex gap-3 rounded-[12px] bg-white p-5 text-[15px] leading-6 shadow-sm"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal-strong" aria-hidden />{x}</li>)}
        </ul>
      </section>
    </>
  );
}
