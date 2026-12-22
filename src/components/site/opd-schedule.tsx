import { Clock } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";

const DAYS = { en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], hi: ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"] };
const fmt = (t: string) => { const [h, m] = t.split(":").map(Number); return `${((h ?? 0) % 12) || 12}:${String(m).padStart(2, "0")} ${(h ?? 0) >= 12 ? "PM" : "AM"}`; };

/** OPD timetable built from doctor_schedules (single source of truth; PDF-B p.4). */
export function OpdSchedule({ lang, schedules, rows, note }: { lang: Lang; schedules: { weekday: number; session: string; start_time: string; end_time: string }[]; /** The doctor's own confirmed timing (days and hours), shown when the weekly timetable has no rows. */ rows?: { days: string; time: string }[] | null; /** Hospital-confirmed OPD text, the last fallback. */ note?: string }) {
  const hi = lang === "hi";
  const title = hi ? "ओपीडी समय" : "OPD schedule";
  // The doctor's confirmed timing, as plain rows, always wins: the weekly grid matched sessions by start time only and showed
  // every doctor's Sunday session (11 AM to 2 PM) on every day.
  if (rows?.length) {
    return (
      <div>
        <p className="mb-2 flex items-center gap-2 text-[14.5px] font-semibold text-ink"><Clock className="size-4 text-teal-strong" aria-hidden />{title}</p>
        <dl className="grid gap-1.5 text-[14.5px]">
          {rows.map((r) => <div key={r.days} className="flex flex-wrap gap-x-3"><dt className="min-w-[150px] text-muted">{r.days}</dt><dd className="font-semibold text-navy">{r.time}</dd></div>)}
          <div className="flex flex-wrap gap-x-3"><dt className="min-w-[150px] text-muted">{hi ? "इमरजेंसी" : "Emergency"}</dt><dd className="font-semibold text-navy">{hi ? "24×7, सभी दिन" : "24×7, all days"}</dd></div>
        </dl>
      </div>
    );
  }
  if (schedules.length === 0 && note) {
    return <p className="flex items-start gap-2 text-[14.5px]"><Clock className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden /><span><strong className="text-ink">{title}:</strong> {note}</span></p>;
  }
  if (schedules.length === 0) {
    return <p className="flex items-start gap-2 text-[14.5px]"><Clock className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden /><span><strong className="text-ink">{title}:</strong> {hi ? "ओपीडी समय के लिए कृपया अस्पताल को कॉल करें।" : "Please call the hospital for current OPD timings."}</span></p>;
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
                  <th scope="row" className="border-b border-page py-1 pr-1 text-left font-medium text-ink sm:whitespace-nowrap sm:px-1.5"><span className="whitespace-nowrap">{fmt(st)} {hi ? "से" : "to"}</span> <span className="whitespace-nowrap">{fmt(en)}</span></th>
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => <td key={d} className="border-b border-page px-0.5 py-1 text-center sm:px-1.5">{schedules.some((s) => s.weekday === d && s.start_time === st && s.end_time === en) ? <span role="img" className="inline-block size-2 rounded-full bg-teal sm:size-2.5" aria-label={lang === "hi" ? "उपलब्ध" : "Available"} /> : <span role="img" className="inline-block size-2 rounded-full border border-muted/50 sm:size-2.5" aria-label={lang === "hi" ? "उपलब्ध नहीं" : "Not available"} />}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
