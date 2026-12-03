import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner } from "@/components/site/blocks";
import { StatusLookup } from "@/components/features/status-lookup";
import { pageMetadata } from "@/lib/seo";
import { getEnv } from "@/lib/server/db";
import { paymentCreds } from "@/lib/server/payments";
import { pageBanner } from "@/components/site/banner-presets";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: "/appointment-status/", title: lang === "hi" ? "अपॉइंटमेंट स्थिति" : "Appointment Status", description: "Check, cancel or reschedule your Pankaj ENT Hospital appointment request using your reference and mobile number.", noindex: true });
}

export default async function Status({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ reference?: string }> }) {
  const { lang } = await params;
  const { reference } = await searchParams;
  const initialRef = /^PEH-\d{6}-[A-Z2-9]{5}$/i.test(reference ?? "") ? reference!.toUpperCase() : "";
  const { t, h, L, s: st } = await pageCtx(lang);
  const creds = paymentCreds(await getEnv());
  return (
    <>
      <PageBanner {...pageBanner("status", lang, st.hospital)} title={t.nav.appointmentStatus} subtitle={L("Check, cancel or reschedule using your reference number.", "रेफरेंस नंबर से स्थिति देखें, रद्द करें या समय बदलें।")} image="/media/hospital-entrance-close.webp" imageAlt={L("Main entrance of Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का मुख्य द्वार")} imagePosition="50% 45%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.appointmentStatus }]} />
      <div className="container-x mt-12"><StatusLookup lang={lang} statusLabels={t.status} initialRef={initialRef} paymentsEnabled={Boolean(st.flags.online_payment) && Boolean(creds)} phoneNumber={st.hospital.phone} phoneDisplay={st.hospital.phoneDisplay} bookHref={h("/book-appointment/")} /></div>
    </>
  );
}
