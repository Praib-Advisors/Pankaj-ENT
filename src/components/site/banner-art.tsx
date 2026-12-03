import Link from "next/link";
import { AudioLines, BookOpen, Ear, MicVocal, Wind } from "lucide-react";
import { href, type Lang } from "@/i18n/dictionaries";

/** Health Education banner artwork: an open book linked to the topics patients read about. Each topic is a real link. */
export function EducationArt({ lang }: { lang: Lang }) {
  const L = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const topics = [
    { label: L("Ear", "कान"), path: "/specialities/ear-hearing-balance/", icon: Ear, tint: "from-[#17b3a6] to-[#0b756c]", place: "left-0 top-0", delay: "0s" },
    { label: L("Nose & Sinus", "नाक व साइनस"), path: "/specialities/nose-sinus/", icon: Wind, tint: "from-[#4aa8ec] to-[#13609f]", place: "right-0 top-[6%]", delay: "0.8s" },
    { label: L("Throat & Voice", "गला व आवाज़"), path: "/specialities/throat-voice-speech/", icon: MicVocal, tint: "from-[#8b80e8] to-[#4c43ad]", place: "bottom-[6%] left-0", delay: "1.6s" },
    { label: L("Hearing Check", "श्रवण जाँच"), path: "/hearing-check/", icon: AudioLines, tint: "from-[#f7ad4a] to-[#d97706]", place: "bottom-0 right-0", delay: "2.4s" },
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
