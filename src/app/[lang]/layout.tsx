import { whatsappUrl } from "@/lib/appointments";
import type { Metadata, Viewport } from "next";
import { Figtree, Noto_Sans_Devanagari } from "next/font/google";
import Image from "@/components/ui/photo";
import { notFound } from "next/navigation";
import "../globals.css";
import { getDict, href, isLang, type Lang } from "@/i18n/dictionaries";
import { getDb, getEnv } from "@/lib/server/db";
import { getSettings } from "@/lib/server/context";
import { getAnnouncements, getDoctors, getPublishedTreatments, getSpecialities } from "@/lib/server/content";
import { buildNav } from "@/lib/nav";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { MobileBar } from "@/components/site/mobile-bar";
import { ClientEffects } from "@/components/site/client-effects";
import { Assistant } from "@/components/features/assistant";
import { siteUrl, robotsForEnv } from "@/lib/seo";
import { OPEN_24X7, UNCONFIRMED_PAGE_SLUGS, doctorOpdText } from "@/content/site";
import { CONDITIONS } from "@/content/conditions";

const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-brand", display: "swap" });
// Not preloaded: English pages never need it, and Hindi pages show the fallback font until it arrives (display: swap).
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-devanagari", display: "swap", preload: false });

export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#0a5c66", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const base = await siteUrl();
  return {
    metadataBase: new URL(base),
    title: { default: lang === "hi" ? "पंकज ईएनटी अस्पताल, लखनऊ | नाक, कान एवं गला अस्पताल" : "Pankaj ENT Hospital, Lucknow | Ear, Nose & Throat Hospital in Alambagh", template: lang === "hi" ? "%s | पंकज ईएनटी अस्पताल" : "%s | Pankaj ENT Hospital" },
    description: lang === "hi"
      ? "पंकज ईएनटी अस्पताल, सिंगार नगर, आलमबाग, लखनऊ: कान, नाक, गला और सिर-गर्दन की देखभाल, ऑडियोलॉजी, स्पीच थेरेपी और एंडोस्कोपी।"
      : "Pankaj ENT Hospital, Singar Nagar, Alambagh, Lucknow: ear, nose, throat and head & neck care with audiology, speech therapy, endoscopy and operation theatre facilities.",
    applicationName: "Pankaj ENT Hospital",
    manifest: "/manifest.webmanifest",
    icons: { icon: [{ url: "/favicon-48.png", sizes: "48x48" }], apple: "/icon-192.png" },
    openGraph: { siteName: "Pankaj ENT Hospital", locale: lang === "hi" ? "hi_IN" : "en_IN", type: "website", images: [{ url: "/media/w1200/hospital-exterior-wide.webp", width: 1200, height: 488, alt: "Pankaj ENT Hospital building, Alambagh, Lucknow" }] },
    robots: await robotsForEnv(),
    formatDetection: { telephone: true },
  };
}

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const t = getDict(lang);
  const db = await getDb();
  const env = await getEnv();
  // Published only when both keys exist, matching the server-side check in lib/server/api.ts.
  const turnstileSiteKey = env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY ? env.TURNSTILE_SITE_KEY : null;
  const [settings, specialities, allTreatments, announcements, doctors] = await Promise.all([getSettings(), getSpecialities(db), getPublishedTreatments(db), getAnnouncements(db), getDoctors(db)]);
  const treatments = allTreatments.filter((tr) => !UNCONFIRMED_PAGE_SLUGS.has(tr.slug));
  const hosp = settings.hospital;
  const nav = buildNav(lang, t, specialities, treatments);
  const ann = announcements[0];

  return (
    <html lang={lang} className={`no-js ${figtree.variable} ${devanagari.variable}`}>
      <body className="min-h-screen antialiased">
        {turnstileSiteKey && <meta name="turnstile-site-key" content={turnstileSiteKey} />}
        <div id="site-loader" className="site-loader" aria-hidden="true">
          <div className="flex flex-col items-center gap-5">
            <Image src={lang === "hi" ? "/media/brand/pankaj-ent-logo-hindi-sm.webp" : "/media/brand/pankaj-ent-logo-sm.webp"} alt="" width={lang === "hi" ? 600 : 889} height={240} unoptimized priority className={lang === "hi" ? "h-[72px] w-auto" : "h-14 w-auto"} />
            <div className="flex gap-2">{[0, 1, 2].map((i) => <span key={i} className="size-3 rounded-full bg-teal animate-bounce-dot" style={{ animationDelay: `${i * 0.16}s` }} />)}</div>
          </div>
        </div>
        <Header
          lang={lang}
          nav={nav}
          accountHref={href(lang, "/portal/")}
          labels={{ patientLogin: lang === "hi" ? "पेशेंट लॉगिन" : "Patient Login", myAccount: lang === "hi" ? "मेरा अकाउंट" : "My Account", book: t.cta.book, bookShort: t.mobileBar.book, whatsapp: t.mobileBar.whatsapp, callToBook: lang === "hi" ? "बुकिंग के लिए कॉल करें" : "Call to book", open24x7: settings.emergency.show_24x7 ? OPEN_24X7[lang] : null, call: t.top.call, menu: t.nav.menu, close: t.nav.close, skip: t.skip }}
          phone={hosp.phone}
          phoneDisplay={hosp.phoneDisplay}
          homeHref={href(lang, "/")}
          contactHref={href(lang, "/contact-us/")}
          opdHref={href(lang, "/opd-queue/")}
          searchHref={href(lang, "/search/")}
          location={lang === "hi" ? "सिंगार नगर, आलमबाग, लखनऊ" : "Singar Nagar, Alambagh, Lucknow"}
          bookHref={href(lang, "/book-appointment/")}
          whatsappHref={whatsappUrl(hosp.whatsapp, lang === "hi" ? "नमस्ते पंकज ईएनटी अस्पताल, मुझे अपॉइंटमेंट बुक करना है।" : "Hello Pankaj ENT Hospital, I would like to book an appointment.")}
          announcement={ann ? { message: lang === "hi" && ann.message_hi ? ann.message_hi : ann.message, link: ann.link } : null}
        />
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <Footer lang={lang} t={t} hospital={hosp} open24x7={settings.emergency.show_24x7} departments={specialities.map((sp) => ({ label: lang === "hi" && sp.name_hi ? sp.name_hi : sp.name, href: href(lang, `/specialities/${sp.slug}/`) }))} specialities={treatments.map((tr) => ({ label: lang === "hi" && tr.short_title_hi ? tr.short_title_hi : tr.short_title, href: href(lang, `/${tr.slug}/`) }))} />
        <MobileBar ariaLabel={lang === "hi" ? "झटपट विकल्प" : "Quick actions"} labels={{ home: t.mobileBar.home, call: settings.emergency.show_24x7 ? `${t.mobileBar.call} 24×7` : t.mobileBar.call, book: t.mobileBar.book, search: lang === "hi" ? "खोजें" : "Search", assistant: lang === "hi" ? "असिस्टेंट" : "Assistant", assistantLong: lang === "hi" ? "ENT असिस्टेंट खोलें" : "Open ENT Assistant" }} homeHref={href(lang, "/")} bookHref={href(lang, "/book-appointment/")} searchHref={href(lang, "/search/")} phone={hosp.phone} />
        <Assistant lang={lang} phone={hosp.phone} phoneDisplay={hosp.phoneDisplay} whatsapp={hosp.whatsapp} opd={settings.opdHours.verified ? (lang === "hi" ? settings.opdHours.hi : settings.opdHours.en) : ""}
          catalog={{ specialities: specialities.map((sp) => ({ id: sp.id, slug: sp.slug, name: lang === "hi" && sp.name_hi ? sp.name_hi : sp.name })), treatments: treatments.map((tr) => ({ id: tr.id, slug: tr.slug, title: lang === "hi" && tr.short_title_hi ? tr.short_title_hi : tr.short_title, kind: tr.kind, speciality: specialities.find((sp) => sp.id === tr.speciality_id)?.slug ?? null })), doctors: doctors.map((d) => ({ id: d.id, slug: d.slug, name: lang === "hi" && d.full_name_hi ? d.full_name_hi : d.full_name, role: (lang === "hi" && d.designation_hi) || d.designation, roleEn: d.designation, online: d.accepts_online_booking === 1, opd: doctorOpdText(d.slug, lang) })), conditions: CONDITIONS.map((c) => ({ slug: c.slug, name: lang === "hi" ? c.nameHi : c.name, speciality: c.speciality })) }}
          hrefs={{ book: href(lang, "/book-appointment/"), contact: href(lang, "/contact-us/"), doctors: href(lang, "/doctors/"), specialities: href(lang, "/specialities/"), callback: href(lang, "/contact-us/?topic=callback#enquiry"), dental: href(lang, "/dental-care/"), prefix: lang === "hi" ? "/hi" : "" }} />
        <ClientEffects />
      </body>
    </html>
  );
}
