import type { Metadata } from "next";
import { pick, type Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { getGallery } from "@/lib/server/content";
import { PageBanner, SectionHeading } from "@/components/site/blocks";
import { Gallery } from "@/components/features/gallery";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/gallery/", title: lang === "hi" ? "गैलरी" : "Hospital Gallery", description: "Photographs and videos of Pankaj ENT Hospital, Lucknow: building, facilities, diagnostic equipment and operation theatre.", image: "/media/hospital-exterior-dusk.webp" });
}

export default async function GalleryPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { s, db, t, h, L } = await pageCtx(lang);
  const items = await getGallery(db);
  return (
    <>
      <PageBanner {...pageBanner("gallery", lang, s.hospital)} title={t.nav.gallery} subtitle={L("Our building, facilities, equipment, operation theatre and videos.", "हमारा भवन, सुविधाएँ, उपकरण, ऑपरेशन थिएटर और वीडियो।")} crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.gallery }]} />
      {/* Same presentation as the former home-page gallery section: heading, category tabs, 8 items, then "Load more". */}
      <section className="container-x mt-16 md:mt-20" aria-labelledby="gal-title">
        <SectionHeading id="gal-title" eyebrow={t.home.galleryEyebrow} title={t.home.galleryTitle} body={L("The hospital building, facilities, equipment, operation theatre and videos.", "अस्पताल भवन, सुविधाएँ, उपकरण, ऑपरेशन थिएटर और वीडियो।")} />
        <div className="mt-10">
        <Gallery limit={8}
          items={items.map((g) => ({ id: g.id, url: g.url, alt: pick(g, "alt", lang), category: g.category, video: g.video_url, title: lang === "hi" ? null : g.title, representative: g.is_representative === 1 }))}
          categories={[{ id: "hospital", label: L("Hospital", "अस्पताल") }, { id: "facilities", label: L("Facilities", "सुविधाएँ") }, { id: "equipment", label: L("Equipment", "उपकरण") }, { id: "operation_theatre", label: L("Operation theatre", "ऑपरेशन थिएटर") }, { id: "doctors", label: L("Doctors", "डॉक्टर") }, { id: "events", label: L("Team & events", "टीम और कार्यक्रम") }, { id: "video", label: L("Videos", "वीडियो") }]}
          labels={{ all: L("All", "सभी"), close: t.nav.close, prev: L("Previous", "पिछला"), next: L("Next", "अगला"), loadMore: L("Load more", "और देखें"), representative: t.common.representative, categories: L("Gallery categories", "गैलरी के हिस्से") }}
        />
        </div>
      </section>
    </>
  );
}
