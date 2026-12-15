"use client";
// Booking calendar driven entirely by the server's availability (never hard-coded). Month navigation stays inside the
// hospital's advance-booking window.
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/http";
import { cn } from "@/lib/utils";

export type DayState = "available" | "full" | "unavailable" | "holiday" | "leave" | "past" | "beyond" | "open";
export interface MonthData {
  bookingOpen: boolean; mode: "slot" | "preference"; range: { min: string; max: string }; days: { date: string; state: DayState; remaining: number }[];
  fees?: { new: number | null; follow_up: number | null }; payment?: { new: { online: boolean; hospital: boolean }; follow_up: { online: boolean; hospital: boolean } };
}

const MONTHS = { en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"] };
const WEEK = { en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], hi: ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"] };
const STATE_TEXT: Record<DayState, { en: string; hi: string }> = {
  available: { en: "available", hi: "उपलब्ध" }, open: { en: "open for requests", hi: "रिक्वेस्ट के लिए खुला" }, full: { en: "fully booked", hi: "पूरी तरह बुक" },
  unavailable: { en: "doctor not available", hi: "डॉक्टर उपलब्ध नहीं" }, leave: { en: "doctor on leave", hi: "डॉक्टर छुट्टी पर" }, holiday: { en: "hospital holiday", hi: "अस्पताल छुट्टी" },
  past: { en: "past date", hi: "बीती तारीख" }, beyond: { en: "not yet open for booking", hi: "अभी बुकिंग के लिए नहीं खुला" },
};
const shiftMonth = (m: string, by: number) => { const [y, mo] = m.split("-").map(Number); const d = new Date(Date.UTC(y!, mo! - 1 + by, 1)); return d.toISOString().slice(0, 7); };
const istToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

export function AvailabilityCalendar({ lang, doctorId, value, onChange, onData, reloadKey = 0 }: {
  lang: "en" | "hi"; doctorId: string; value: string; onChange: (date: string) => void; onData?: (d: MonthData) => void; reloadKey?: number;
}) {
  const hi = lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [month, setMonth] = useState(() => (value || istToday()).slice(0, 7));
  const [data, setData] = useState<MonthData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let off = false;
    queueMicrotask(() => { if (!off) { setState("loading"); setData((d) => (d && d.days[0]?.date.startsWith(month) ? d : null)); } });
    apiFetch<MonthData>(`/api/public/availability?doctor=${encodeURIComponent(doctorId)}&month=${month}`).then((r) => {
      if (off) return;
      if (r.ok && r.data.days) { setData(r.data); setState("ready"); onData?.(r.data); } else setState("error");
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onData is a notification callback
  }, [doctorId, month, reloadKey, retry]);

  const minMonth = data?.range.min.slice(0, 7) ?? istToday().slice(0, 7);
  const maxMonth = data?.range.max.slice(0, 7) ?? month;
  const first = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const days = data?.days ?? [];
  const anyBookable = days.some((d) => d.state === "available" || d.state === "open");
  const today = istToday();

  return (
    <div className="rounded-[14px] border border-lavender bg-white p-3 sm:p-4" data-testid="booking-calendar">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} disabled={month <= minMonth} className="grid size-11 place-items-center rounded-full text-navy hover:bg-page disabled:opacity-30" aria-label={L("Previous month", "पिछला महीना")}><ChevronLeft className="size-5" aria-hidden /></button>
        <p className="text-[16.5px] font-semibold text-ink" aria-live="polite">{MONTHS[lang][Number(month.slice(5, 7)) - 1]} {month.slice(0, 4)}</p>
        <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= maxMonth} className="grid size-11 place-items-center rounded-full text-navy hover:bg-page disabled:opacity-30" aria-label={L("Next month", "अगला महीना")}><ChevronRight className="size-5" aria-hidden /></button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[12.5px] font-medium text-muted" aria-hidden>{WEEK[lang].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="relative mt-1 grid grid-cols-7 gap-1" role="group" aria-label={L("Choose a date", "तारीख चुनें")}>
        {state === "loading" && <div className="absolute inset-0 z-10 grid place-items-center bg-white/70"><Loader2 className="size-6 animate-spin text-navy" aria-label={L("Loading dates", "तारीखें लोड हो रही हैं")} /></div>}
        {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
        {days.map((d) => {
          const day = Number(d.date.slice(8));
          const selectable = d.state === "available" || d.state === "open";
          const selected = value === d.date;
          const text = STATE_TEXT[d.state][lang];
          return (
            <button key={d.date} type="button" disabled={!selectable} onClick={() => onChange(d.date)} aria-pressed={selected}
              aria-label={`${day} ${MONTHS[lang][Number(d.date.slice(5, 7)) - 1]}, ${text}${d.state === "available" ? `, ${d.remaining} ${L("slots", "स्लॉट")}` : ""}`}
              data-state={d.state} data-date={d.date}
              className={cn(
                "relative flex aspect-square min-h-11 flex-col items-center justify-center rounded-[10px] border text-[15px] font-semibold transition-colors",
                selected ? "border-navy bg-navy text-white shadow-[0_6px_16px_-8px_rgb(25_34_115/0.7)]"
                  : d.state === "available" ? "border-[#9ad3ae] bg-[#ebf8f0] text-[#0f6b38] hover:border-[#0f7a41]"
                  : d.state === "open" ? "border-lavender-2 bg-white text-navy hover:border-navy"
                  : d.state === "full" ? "cursor-not-allowed border-[#f0d9a8] bg-[#fff8e8] text-[#8a6100]/70"
                  : d.state === "holiday" || d.state === "leave" || d.state === "unavailable" ? "cursor-not-allowed border-[#f3dada] bg-[#fdf3f3] text-[#a24a4a]/55"
                  : "cursor-not-allowed border-transparent text-[#b4b8c5]",
                d.date === today && !selected && "ring-1 ring-inset ring-navy/40",
              )}>
              {day}
              {d.state === "full" && <span className="absolute bottom-0.5 text-[9px] font-medium leading-none">{L("Full", "भरा")}</span>}
              {d.state === "holiday" && <span className="absolute bottom-0.5 text-[9px] font-medium leading-none">{L("Holiday", "छुट्टी")}</span>}
            </button>
          );
        })}
      </div>
      {state === "error" && <p role="alert" className="mt-3 text-[14px] text-alert">{L("Could not load available dates.", "उपलब्ध तारीखें लोड नहीं हो सकीं।")} <button type="button" className="underline" onClick={() => setRetry((n) => n + 1)}>{L("Retry", "दोबारा कोशिश करें")}</button></p>}
      {state === "ready" && !anyBookable && (
        <p className="mt-3 rounded-[10px] bg-page p-3 text-[14px]">{month < maxMonth ? L("No appointments are available this month. Please check the next month.", "इस महीने कोई अपॉइंटमेंट उपलब्ध नहीं है। कृपया अगला महीना देखें।") : L("No appointments are available in this period. Please call the hospital.", "इस अवधि में कोई अपॉइंटमेंट उपलब्ध नहीं है। कृपया अस्पताल को कॉल करें।")}</p>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-body" aria-label={L("Calendar key", "कैलेंडर संकेत")}>
        {data?.mode === "preference"
          ? <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-lavender-2 bg-white" aria-hidden />{L("Open for requests", "रिक्वेस्ट के लिए खुला")}</li>
          : <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-[#9ad3ae] bg-[#ebf8f0]" aria-hidden />{L("Available", "उपलब्ध")}</li>}
        <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-navy" aria-hidden />{L("Selected", "चुनी गई")}</li>
        {data?.mode !== "preference" && <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-[#f0d9a8] bg-[#fff8e8]" aria-hidden />{L("Fully booked", "पूरी तरह बुक")}</li>}
        <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-[#f3dada] bg-[#fdf3f3]" aria-hidden />{L("Unavailable / holiday", "उपलब्ध नहीं / छुट्टी")}</li>
      </ul>
    </div>
  );
}
