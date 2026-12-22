import Image from "@/components/ui/photo";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CircleCheck, IdCard, Phone, Wallet } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { href, type Lang } from "@/i18n/dictionaries";

type PanelItem = { id: string; name: string; logo: string | null };

/** "Insurance & TPA Panel" logo wall, as on the hospital's earlier website. Entries are managed in the admin area. */
export function InsurancePanel({ lang, items, headingId, body, children }: { lang: Lang; items: PanelItem[]; headingId: string; body?: string; children?: React.ReactNode }) {
  const hi = lang === "hi";
  return (
    <div className="panel border-2 border-amber/50 bg-amber-soft px-3 py-8 md:px-10 md:py-16">
      <div className="reveal mx-auto max-w-3xl text-center">
        <h2 id={headingId} className="h-section text-balance !font-bold">{hi ? "बीमा और टीपीए पैनल" : "Insurance & TPA Panel"}</h2>
        {body && <p className="lead mt-4">{body}</p>}
      </div>
      {items.length > 0 && (
        <ul className="reveal mx-auto mt-6 grid max-w-[1130px] grid-cols-4 gap-2 md:mt-10 md:gap-5 lg:grid-cols-6">
          {items.map((p) => (
            <li key={p.id} className="grid aspect-[204/172] place-items-center overflow-hidden rounded-[12px] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card)]">
              {p.logo
                ? <Image src={p.logo} alt={p.name} title={p.name} width={204} height={172} unoptimized className="size-full object-contain" />
                : <span className="px-2 text-center text-[13px] font-medium text-ink">{p.name}</span>}
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}

/**
 * Highlighted strip just above the Insurance & TPA panel on the home page: the Ayushman logo with "Ayushman Card
 * Accepted" and the scheme line, beside emergency, cashless insurance and ambulance. Yellow, the site's highlight colour.
 */
export function AyushmanCashlessStrip({ lang, ayushmanHref, insuranceHref }: { lang: Lang; ayushmanHref: string; insuranceHref: string }) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const chips = [
    { icon: CircleCheck, text: L("Emergency Services Available 24×7", "इमरजेंसी सेवा 24×7 उपलब्ध"), href: null },
    { icon: Wallet, text: L("Cashless Treatment & Insurance Available", "कैशलेस इलाज और बीमा सुविधा उपलब्ध"), href: insuranceHref },
    { icon: BadgeCheck, text: L("Ambulance Services Available", "एम्बुलेंस सेवा उपलब्ध"), href: null },
  ];
  return (
    <section aria-labelledby="ayushman-strip-h" className="border-y-2 border-amber/60 bg-amber-soft">
      <div className="container-x grid items-center gap-5 py-6 md:py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
        <Link href={ayushmanHref} className="group flex items-center gap-4 md:gap-6">
          <span className="grid size-24 shrink-0 place-items-center rounded-full bg-white p-2 shadow-[0_14px_30px_-16px_rgb(160_110_0/0.8)] ring-4 ring-amber/40 md:size-28">
            <Image src="/media/brand/ayushman-pmjay.webp" alt={L("Ayushman Bharat PM-JAY logo", "आयुष्मान भारत PM-JAY लोगो")} width={474} height={470} unoptimized className="h-auto w-full rounded-full" />
          </span>
          <span className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3.5 py-1 text-[14px] font-bold text-navy"><CircleCheck className="size-4" aria-hidden />{L("Ayushman Card Accepted", "आयुष्मान कार्ड स्वीकार किया जाता है")}</span>
            <span id="ayushman-strip-h" className="mt-2 block text-balance text-[clamp(1.1rem,0.95rem+0.7vw,1.45rem)] font-bold leading-snug text-navy">{L("Ear, nose and throat conditions are treated here under the Ayushman Bharat (PM-JAY) scheme.", "हमारे यहाँ आयुष्मान योजना के अंतर्गत कान, नाक और गले की बीमारियों का इलाज किया जाता है।")}</span>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[14px] font-semibold text-amber-text group-hover:underline">{L("Ayushman details", "आयुष्मान की जानकारी")}<ArrowRight className="size-4" aria-hidden /></span>
          </span>
        </Link>
        <ul className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
          {chips.map((c) => {
            const inner = <><span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber text-navy"><c.icon className="size-5" aria-hidden /></span><span className="text-[15px] font-bold leading-snug text-navy">{c.text}</span></>;
            return <li key={c.text}>{c.href ? <Link href={c.href} className="flex items-center gap-3 rounded-[12px] border border-amber/50 bg-white px-3.5 py-2.5 hover:border-amber">{inner}<ArrowRight className="ml-auto size-4 shrink-0 text-amber-text" aria-hidden /></Link> : <span className="flex items-center gap-3 rounded-[12px] border border-amber/50 bg-white px-3.5 py-2.5">{inner}</span>}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}

/** Ayushman Bharat (PM-JAY) highlight in the scheme's colours. The hospital accepts Ayushman cards (confirmed by the client, Dec 2026). */
export function AyushmanBanner({ lang, phone, phoneDisplay, whatsapp, headingId }: { lang: Lang; phone: string; phoneDisplay: string; whatsapp: string; headingId: string }) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const points = [
    { icon: Wallet, title: L("Cashless treatment", "कैशलेस इलाज"), text: L("ENT procedures covered under the scheme, for eligible card holders.", "पात्र कार्ड धारकों के लिए योजना में शामिल ईएनटी प्रक्रियाएँ।") },
    { icon: BadgeCheck, title: L("Up to ₹5 lakh cover", "₹5 लाख तक का कवर"), text: L("Per family per year, as set by the scheme.", "प्रति परिवार प्रति साल, योजना के हिसाब से।") },
    { icon: IdCard, title: L("Bring your cards", "अपने कार्ड साथ लाएँ"), text: L("Ayushman card, Aadhaar card and ration card or family ID.", "आयुष्मान कार्ड, आधार कार्ड और राशन कार्ड या परिवार पहचान पत्र।") },
  ];

  return (
    <div className="reveal relative overflow-hidden rounded-[var(--radius-panel)] border-2 border-[#f2c48d] bg-gradient-to-br from-[#fff1df] via-white to-[#e4f5ea] shadow-[var(--shadow-card)]">
      <div className="h-2 bg-gradient-to-r from-[#f7941d] via-white to-[#1f7a3a]" aria-hidden />
      <span className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-[#f7941d]/10" aria-hidden />
      <span className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-[#2e9e4f]/10" aria-hidden />
      <div className="relative grid items-center gap-5 px-5 py-6 md:gap-8 md:px-10 md:py-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
        <div className="mx-auto grid size-32 place-items-center md:size-52 rounded-full bg-white p-3 shadow-[0_24px_50px_-22px_rgb(247_148_29/0.75)] ring-8 ring-[#f7941d]/15 lg:size-[270px]">
          <Image src="/media/brand/ayushman-pmjay.webp" alt={L("Ayushman Bharat, Pradhan Mantri Jan Arogya Yojana (PM-JAY) logo", "आयुष्मान भारत, प्रधानमंत्री जन आरोग्य योजना (PM-JAY) लोगो")} width={474} height={470} unoptimized className="h-auto w-full rounded-full" />
        </div>
        <div className="min-w-0 text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full bg-amber px-4 py-1.5 text-[15px] font-bold text-navy"><CircleCheck className="size-5" aria-hidden />{L("Ayushman Card Accepted", "आयुष्मान कार्ड स्वीकार किया जाता है")}</p>
          <h2 id={headingId} className="mt-4 text-balance text-[clamp(1.6rem,1.15rem+1.8vw,2.5rem)] font-bold leading-tight text-ink">{L("Ayushman Bharat Yojana (PM-JAY)", "आयुष्मान भारत योजना (PM-JAY)")}</h2>
          <p className="mt-4 text-balance text-[clamp(1.2rem,1rem+0.9vw,1.65rem)] font-semibold leading-snug text-[#1f6f5c]">{L("Ear, nose and throat conditions are treated at our hospital under the Ayushman scheme.", "हमारे यहाँ आयुष्मान योजना के अंतर्गत कान, नाक और गले की बीमारियों का इलाज किया जाता है।")}</p>
        </div>
      </div>
      <ul className="m-slide relative grid gap-3 px-5 max-md:scroll-px-5 md:grid-cols-3 md:gap-4 md:px-10">
        {points.map((x) => (
          <li key={x.title} className="flex gap-4 rounded-[14px] border border-[#f2dcc0] bg-white p-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#f7941d] to-[#2e9e4f] text-white"><x.icon className="size-6" aria-hidden /></span>
            <span><span className="block text-[17px] font-semibold text-ink">{x.title}</span><span className="mt-1 block text-[14.5px] leading-6">{x.text}</span></span>
          </li>
        ))}
      </ul>
      <div className="relative flex flex-wrap items-center justify-center gap-2.5 px-5 pb-6 pt-3 md:gap-3 md:px-10 md:py-8">
        <a href={`tel:${phone}`} className="btn-pill primary h-[52px] px-6 text-[16px]"><Phone className="size-5" aria-hidden />{L("Call", "कॉल करें")} {phoneDisplay}</a>
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(L("Hello, I have an Ayushman Bharat card and would like ENT treatment at Pankaj ENT Hospital.", "नमस्ते, मेरे पास आयुष्मान भारत कार्ड है और मैं पंकज ईएनटी अस्पताल में ईएनटी इलाज कराना चाहता/चाहती हूँ।"))}`} target="_blank" rel="noopener noreferrer" className="btn-pill h-[52px] bg-whatsapp px-6 text-[16px] text-ink"><WhatsAppIcon className="size-5" />WhatsApp</a>
        <Link href={href(lang, "/ayushman-bharat/")} className="btn-pill outline h-[52px] px-6 text-[16px]">{L("Full details", "पूरी जानकारी")}<ArrowRight className="size-4" aria-hidden /></Link>
      </div>
    </div>
  );
}
