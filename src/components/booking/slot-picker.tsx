"use client";
// Time slots for one date, fetched from the server (generated from the hospital's schedule). Grouped into morning /
// afternoon / evening only when a group has slots. Full slots are shown disabled.
import { useEffect, useState } from "react";
import { Loader2, Sun, Sunrise, Sunset } from "lucide-react";
import { apiFetch } from "@/lib/http";
import { cn } from "@/lib/utils";
import { WINDOW_LABEL, fmt12, type TimeWindow } from "@/lib/appointments";

export interface DayData {
  bookingOpen: boolean; mode: "slot" | "preference"; state?: string;
  slots?: { session: string; start: string; end: string; remaining: number; available: boolean }[];
  windows?: { key: TimeWindow; available: boolean }[];
}
const ICON = { morning: Sunrise, afternoon: Sun, evening: Sunset } as const;

export function SlotPicker({ lang, doctorId, date, value, onChange, onData, reloadKey = 0 }: {
  lang: "en" | "hi"; doctorId: string; date: string; value: string; onChange: (v: string, label: string) => void; onData?: (d: DayData) => void; reloadKey?: number;
}) {
  const hi = lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [data, setData] = useState<DayData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let off = false;
    queueMicrotask(() => { if (!off) { setState("loading"); setData(null); } });
    apiFetch<DayData>(`/api/public/availability?doctor=${encodeURIComponent(doctorId)}&date=${date}`).then((r) => {
      if (off) return;
      if (r.ok) { setData(r.data); setState("ready"); onData?.(r.data); } else setState("error");
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onData is a notification callback
  }, [doctorId, date, reloadKey, retry]);

  if (state === "loading") return <p className="flex items-center gap-2 py-3 text-[14.5px]"><Loader2 className="size-4 animate-spin" aria-hidden />{L("Loading available times…", "उपलब्ध समय लोड हो रहे हैं…")}</p>;
  if (state === "error" || !data) return <p role="alert" className="py-3 text-[14.5px] text-alert">{L("Could not load times.", "समय लोड नहीं हो सके।")} <button type="button" className="underline" onClick={() => setRetry((n) => n + 1)}>{L("Retry", "दोबारा कोशिश करें")}</button></p>;

  if (data.mode === "preference") {
    const open = (data.windows ?? []).filter((w) => w.available);
    if (!open.length) return <p className="rounded-[10px] bg-page p-3 text-[14.5px]">{L("Nothing is open on this date. Please choose another date.", "इस तारीख पर समय उपलब्ध नहीं है। दूसरी तारीख चुनें।")}</p>;
    return (
      <div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={L("Preferred time", "पसंदीदा समय")}>
          {(data.windows ?? []).map((w) => (
            <button key={w.key} type="button" role="radio" aria-checked={value === w.key} disabled={!w.available} onClick={() => onChange(w.key, WINDOW_LABEL[w.key][lang])}
              className={cn("min-h-12 rounded-full border text-[14.5px] font-medium", value === w.key ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink hover:border-navy", !w.available && "opacity-40")}>
              {WINDOW_LABEL[w.key][lang]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-body">{L("Online slots are not set up for this doctor yet. Choose a preferred time; the hospital will confirm the exact time.", "इस डॉक्टर के ऑनलाइन स्लॉट अभी तय नहीं हैं। पसंदीदा समय चुनें; सही समय अस्पताल बताएगा।")}</p>
      </div>
    );
  }

  const slots = data.slots ?? [];
  if (!slots.length) return <p className="rounded-[10px] bg-page p-3 text-[14.5px]">{L("No appointments are available on this date. Please choose another date.", "इस तारीख पर कोई अपॉइंटमेंट उपलब्ध नहीं है। दूसरी तारीख चुनें।")}</p>;
  if (!slots.some((s) => s.available)) return <p className="rounded-[10px] bg-[#fff8e8] p-3 text-[14.5px] text-[#7a5600]">{L("This date is fully booked. Please choose another date.", "यह तारीख पूरी तरह बुक है। दूसरी तारीख चुनें।")}</p>;
  const groups = (["morning", "afternoon", "evening"] as const).map((g) => ({ g, items: slots.filter((s) => s.session === g) })).filter((x) => x.items.length);
  return (
    <div className="space-y-4" data-testid="slot-picker">
      {groups.map(({ g, items }) => {
        const Icon = ICON[g];
        return (
          <fieldset key={g}>
            <legend className="mb-2 flex items-center gap-2 text-[14px] font-semibold text-ink"><Icon className="size-4 text-teal-strong" aria-hidden />{WINDOW_LABEL[g][lang]} <span className="font-normal text-muted">({items.filter((s) => s.available).length} {L("open", "खाली")})</span></legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((s) => {
                return (
                  <button key={s.start} type="button" disabled={!s.available} aria-pressed={value === s.start} onClick={() => onChange(s.start, `${fmt12(s.start)} ${L("to", "से")} ${fmt12(s.end)}`)} data-slot={s.start}
                    aria-label={`${fmt12(s.start)} ${L("to", "से")} ${fmt12(s.end)}${s.available ? "" : `, ${L("fully booked", "पूरी तरह बुक")}`}`}
                    className={cn("flex min-h-12 flex-col items-center justify-center rounded-[10px] border px-1 text-[14px] font-semibold transition-colors",
                      value === s.start ? "border-navy bg-navy text-white" : s.available ? "border-lavender-2 bg-white text-ink hover:border-navy" : "cursor-not-allowed border-dashed border-[#e3e5ee] bg-[#f7f7fa] text-[#a7abb8] line-through")}>
                    {fmt12(s.start)}
                    {!s.available && <span className="text-[10.5px] font-medium no-underline">{L("Full", "भरा")}</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <p className="text-[12.5px] text-muted">{L("Times are in IST (Asia/Kolkata).", "समय IST (एशिया/कोलकाता) में हैं।")}</p>
    </div>
  );
}
