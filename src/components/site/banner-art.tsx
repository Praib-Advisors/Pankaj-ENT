import Link from "next/link";
import { AudioLines, BookOpen, Building2, CalendarCheck, Ear, HeartPulse, MapPin, MicVocal, PhoneCall, Stethoscope, Wind } from "lucide-react";
import { ToothIcon } from "@/components/ui/brand-icons";
import { Icon } from "@/components/ui/icon";
import { href, type Lang } from "@/i18n/dictionaries";

/** Health Education banner artwork: an open book linked to the topics patients read about. Each topic is a real link. */
export function EducationArt({ lang }: { lang: Lang }) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const topics = [
    { label: L("Ear", "कान"), path: "/specialities/ear-hearing-balance/", icon: Ear, tint: "from-[#17b3a6] to-[#0b756c]", place: "left-0 top-0", delay: "0s" },
    { label: L("Nose & Sinus", "नाक और साइनस"), path: "/specialities/nose-sinus/", icon: Wind, tint: "from-[#4aa8ec] to-[#13609f]", place: "right-0 top-[6%]", delay: "0.8s" },
    { label: L("Throat & Voice", "गला और आवाज़"), path: "/specialities/throat-voice-speech/", icon: MicVocal, tint: "from-[#8b80e8] to-[#4c43ad]", place: "bottom-[6%] left-0", delay: "1.6s" },
    { label: L("Hearing Check", "सुनने की जाँच"), path: "/hearing-check/", icon: AudioLines, tint: "from-[#f7ad4a] to-[#d97706]", place: "bottom-0 right-0", delay: "2.4s" },
  ];
  return (
    <div className="relative mx-auto aspect-[10/9] w-full max-w-[400px]">
      <svg viewBox="0 0 100 90" preserveAspectRatio="none" className="absolute inset-0 size-full text-[#17b3a6]" aria-hidden>
        <path d="M50 45 L17 14 M50 45 L83 19 M50 45 L17 71 M50 45 L83 76" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.55" />
      </svg>
      <div className="absolute left-1/2 top-1/2 grid aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 place-items-center" aria-hidden>
        <span className="absolute inset-[-12%] rounded-full bg-[#17b3a6]/10" />
        <span className="absolute inset-0 rounded-full bg-white shadow-[0_24px_50px_-22px_rgb(11_117_108/0.65)]" />
        <BookOpen className="relative size-[48%] text-[#0b756c]" strokeWidth={1.5} />
      </div>
      <ul>
        {topics.map((x) => (
          <li key={x.path} className={`absolute w-[34%] animate-ai-float ${x.place}`} style={{ animationDelay: x.delay }}>
            <Link href={href(lang, x.path)} className="flex flex-col items-center gap-2 rounded-[18px] bg-white px-2 py-3 text-center shadow-[var(--shadow-card)] transition-transform hover:scale-105">
              <span className={`grid size-11 place-items-center rounded-full bg-gradient-to-br text-white ${x.tint}`}><x.icon className="size-6" aria-hidden /></span>
              <span className="text-[13px] font-semibold leading-tight text-ink">{x.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Treatment banner artwork, used instead of an old stock picture: the treatment's own icon in the centre and the
    patient's path around it (consultation, the hospital facilities this treatment uses, recovery). Facility cards link to
    the Facilities page. */
export function TreatmentArt({ lang, icon, facilities }: { lang: Lang; icon: string; facilities: { name: string; slug: string }[] }) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const facs = facilities.slice(0, 2);
  const cards = [
    { label: L("Consultation", "कंसल्टेशन"), icon: Stethoscope, tint: "from-[#4aa8ec] to-[#13609f]", path: null as string | null },
    ...facs.map((f, i) => ({ label: f.name, icon: Building2, tint: i ? "from-[#8b80e8] to-[#4c43ad]" : "from-[#17b3a6] to-[#0b756c]", path: `/facilities-diagnostics/#${f.slug}` })),
    ...(facs.length < 2 ? [{ label: L("Clear treatment plan", "साफ़ इलाज योजना"), icon: CalendarCheck, tint: "from-[#8b80e8] to-[#4c43ad]", path: null as string | null }] : []),
    ...(facs.length < 1 ? [{ label: L("Procedure at the hospital", "अस्पताल में प्रक्रिया"), icon: Building2, tint: "from-[#17b3a6] to-[#0b756c]", path: null as string | null }] : []),
    { label: L("Recovery & follow-up", "रिकवरी और फॉलो-अप"), icon: HeartPulse, tint: "from-[#f7ad4a] to-[#d97706]", path: null as string | null },
  ];
  const places = ["left-0 top-0", "right-0 top-[6%]", "bottom-[6%] left-0", "bottom-0 right-0"];
  return (
    <div className="relative mx-auto aspect-[10/9] w-full max-w-[400px]">
      <svg viewBox="0 0 100 90" preserveAspectRatio="none" className="absolute inset-0 size-full text-[#4aa8ec]" aria-hidden>
        <path d="M50 45 L17 14 M50 45 L83 19 M50 45 L17 71 M50 45 L83 76" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.55" />
      </svg>
      <div className="absolute left-1/2 top-1/2 grid aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 place-items-center" aria-hidden>
        <span className="absolute inset-[-12%] animate-pulse rounded-full bg-[#4aa8ec]/10" />
        <span className="absolute inset-0 rounded-full bg-white shadow-[0_24px_50px_-22px_rgb(19_96_159/0.6)]" />
        <span className="absolute inset-[14%] rounded-full bg-gradient-to-br from-[#e8f4ff] to-[#d9fbf6]" />
        <Icon name={icon} className="relative size-[44%] text-[#13609f]" strokeWidth={1.5} />
      </div>
      <ol aria-label={L("Your treatment path", "आपके इलाज के चरण")}>
        {cards.slice(0, 4).map((x, i) => {
          const body = (
            <>
              <span className={`grid size-11 place-items-center rounded-full bg-gradient-to-br text-white ${x.tint}`}><x.icon className="size-6" aria-hidden /></span>
              <span className="text-[13px] font-semibold leading-tight text-ink">{x.label}</span>
            </>
          );
          const box = "flex flex-col items-center gap-1.5 rounded-[16px] bg-white px-1.5 py-2.5 text-center shadow-[var(--shadow-card)] sm:gap-2 sm:rounded-[18px] sm:px-2 sm:py-3";
          return (
            <li key={x.label} className={`absolute w-[38%] animate-ai-float sm:w-[34%] ${places[i]}`} style={{ animationDelay: `${i * 0.8}s` }}>
              {x.path ? <Link href={href(lang, x.path)} className={`${box} transition-transform hover:scale-105`}>{body}</Link> : <div className={box}>{body}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Dental Care banner artwork (no dental photographs exist yet): a tooth in the centre and the visitor's next steps
    around it. Only actions are shown, never treatments, until the hospital confirms its dental services. */
export function DentalArt({ lang }: { lang: Lang }) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const cards = [
    { label: L("Dental consultation", "दाँतों की जाँच"), icon: Stethoscope, tint: "from-[#17b3a6] to-[#0b756c]", path: null as string | null },
    { label: L("Ask what is available", "उपलब्ध सेवाएँ पूछें"), icon: PhoneCall, tint: "from-[#4aa8ec] to-[#13609f]", path: "/contact-us/?topic=callback" },
    { label: L("Request an appointment", "अपॉइंटमेंट की रिक्वेस्ट"), icon: CalendarCheck, tint: "from-[#8b80e8] to-[#4c43ad]", path: "/contact-us/?topic=callback" },
    { label: L("Singar Nagar, Alambagh", "सिंगार नगर, आलमबाग"), icon: MapPin, tint: "from-[#f7ad4a] to-[#d97706]", path: "/contact-us/" },
  ];
  const places = ["left-0 top-0", "right-0 top-[6%]", "bottom-[6%] left-0", "bottom-0 right-0"];
  return (
    <div className="relative mx-auto aspect-[10/9] w-full max-w-[400px]">
      <svg viewBox="0 0 100 90" preserveAspectRatio="none" className="absolute inset-0 size-full text-[#17b3a6]" aria-hidden>
        <path d="M50 45 L17 14 M50 45 L83 19 M50 45 L17 71 M50 45 L83 76" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.55" />
      </svg>
      <div className="absolute left-1/2 top-1/2 grid aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 place-items-center" aria-hidden>
        <span className="absolute inset-[-12%] rounded-full bg-[#17b3a6]/10" />
        <span className="absolute inset-0 rounded-full bg-white shadow-[0_24px_50px_-22px_rgb(11_117_108/0.65)]" />
        <span className="absolute inset-[14%] rounded-full bg-gradient-to-br from-[#e6fbf8] to-[#eef3ff]" />
        <ToothIcon className="relative size-[46%] text-[#0b756c]" strokeWidth={1.5} />
      </div>
      <ul>
        {cards.map((x, i) => {
          const body = (
            <>
              <span className={`grid size-11 place-items-center rounded-full bg-gradient-to-br text-white ${x.tint}`}><x.icon className="size-6" aria-hidden /></span>
              <span className="text-[13px] font-semibold leading-tight text-ink">{x.label}</span>
            </>
          );
          const box = "flex flex-col items-center gap-1.5 rounded-[16px] bg-white px-1.5 py-2.5 text-center shadow-[var(--shadow-card)] sm:gap-2 sm:rounded-[18px] sm:px-2 sm:py-3";
          return (
            <li key={x.label} className={`absolute w-[38%] animate-ai-float sm:w-[34%] ${places[i]}`} style={{ animationDelay: `${i * 0.8}s` }}>
              {x.path ? <Link href={href(lang, x.path)} className={`${box} transition-transform hover:scale-105`}>{body}</Link> : <div className={box}>{body}</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
