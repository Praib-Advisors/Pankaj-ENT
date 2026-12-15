import type { Metadata } from "next";
import type { Lang } from "@/i18n/dictionaries";
import { pageCtx } from "@/lib/server/page";
import { PageBanner } from "@/components/site/blocks";
import { StatusLookup } from "@/components/features/status-lookup";
import { pageMetadata } from "@/lib/seo";
import { pageBanner } from "@/components/site/banner-presets";
import { REFERENCE_RE } from "@/lib/validation";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  // Patient pages are never indexed and never cached.
  return { ...(await pageMetadata({ lang, path: "/appointment-status/", title: lang === "hi" ? "अपॉइंटमेंट स्थिति" : "Appointment Status", description: "Check, pay, download the slip, reschedule or cancel your Pankaj ENT Hospital appointment.", noindex: true })), referrer: "no-referrer" };
}
export const dynamic = "force-dynamic";

export default async function Status({ params, searchParams }: { params: Promise<{ lang: Lang }>; searchParams: Promise<{ ref?: string; reference?: string; t?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const raw = (sp.ref ?? sp.reference ?? "").trim().toUpperCase();
  const initialRef = REFERENCE_RE.test(raw) ? raw : "";
  const initialToken = /^[a-f0-9]{32}$/.test(sp.t ?? "") ? sp.t! : "";
  const { t, h, L, s: st } = await pageCtx(lang);
  const hosp = st.hospital;
  return (
    <>
      <PageBanner {...pageBanner("status", lang, hosp)} title={t.nav.appointmentStatus} subtitle={L("Your appointment slip, payment and changes — all in one place.", "आपकी अपॉइंटमेंट पर्ची, पेमेंट और बदलाव — एक ही जगह।")} image="/media/hospital-entrance-close.webp" imageAlt={L("Main entrance of Pankaj ENT Hospital", "पंकज ईएनटी अस्पताल का मुख्य द्वार")} imagePosition="50% 45%" crumbs={[{ label: t.common.breadcrumbHome, href: h("/") }, { label: t.nav.appointmentStatus }]} />
      <div className="container-x mt-12">
        <StatusLookup lang={lang} initialRef={initialRef} initialToken={initialToken} bookHref={h("/book-appointment/")} payAtHospital={st.appointment.pay_at_hospital}
          contact={{ name: lang === "hi" ? hosp.nameHi || hosp.name : hosp.name, phone: hosp.phone, phoneDisplay: hosp.phoneDisplay, whatsapp: hosp.whatsapp, mapUrl: hosp.mapUrl }} />
      </div>
    </>
  );
}
