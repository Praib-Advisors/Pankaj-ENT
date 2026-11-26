import { Clock } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";

const DAYS = { en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], hi: ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"] };
const fmt = (t: string) => { const [h, m] = t.split(":").map(Number); return `${((h ?? 0) % 12) || 12}:${String(m).padStart(2, "0")} ${(h ?? 0) >= 12 ? "PM" : "AM"}`; };

/** OPD timetable built from doctor_schedules (single source of truth; PDF-B p.4). Shows an honest notice when unverified. */
export function OpdSchedule({ lang, schedules, note }: { lang: Lang; schedules: { weekday: number; session: string; start_time: string; end_time: string }[]; note: { verified: boolean; en: string; hi: string } }) {
  const hi = lang === "hi";
  const title = hi ? "ओपीडी समय" : "OPD schedule";
  if (schedules.length === 0) {
    return <p className="flex items-start gap-2 text-[14.5px]"><Clock className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden /><span><strong className="text-ink">{title}:</strong> {hi ? note.hi || "पुष्टि होनी है — कृपया कॉल करें।" : note.en || "To be confirmed — please call the hospital."}</span></p>;
  }
  const sessions = [...new Set(schedules.map((s) => `${s.start_time}-${s.end_time}`))];
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-[14.5px] font-semibold text-ink"><Clock className="size-4 text-teal-strong" aria-hidden />{title}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[12px] sm:text-[13.5px]">
          <caption className="sr-only">{title}</caption>
          <thead><tr>{["", ...DAYS[lang].slice(1), DAYS[lang][0]].map((d, i) => <th key={i} scope="col" className={`border-b border-lavender px-0.5 py-1 font-semibold text-navy sm:px-1.5 ${i === 0 ? "text-left" : "text-center"}`}>{d}</th>)}</tr></thead>
          <tbody>
            {sessions.map((sess) => {
              const [st, en] = sess.split("-") as [string, string];
              return (
                <tr key={sess}>
                  <th scope="row" className="border-b border-page py-1 pr-1 text-left font-medium text-ink sm:whitespace-nowrap sm:px-1.5"><span className="whitespace-nowrap">{fmt(st)} –</span> <span className="whitespace-nowrap">{fmt(en)}</span></th>
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => <td key={d} className="border-b border-page px-0.5 py-1 text-center sm:px-1.5">{schedules.some((s) => s.weekday === d && s.start_time === st) ? <span className="inline-block size-2 rounded-full bg-teal sm:size-2.5" aria-label="Available" /> : <span className="text-muted" aria-label="Not available">–</span>}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!note.verified && <p className="mt-2 text-[12.5px] text-[#8a5a00]">{hi ? note.hi : note.en}</p>}
    </div>
  );
}
