// Client-safe appointment helpers shared by the public form, status page and admin panel.
export const WINDOWS = ["morning", "afternoon", "evening"] as const;
export type TimeWindow = (typeof WINDOWS)[number];

export const WINDOW_LABEL: Record<TimeWindow, { en: string; hi: string }> = {
  morning: { en: "Morning", hi: "सुबह" },
  afternoon: { en: "Afternoon", hi: "दोपहर" },
  evening: { en: "Evening", hi: "शाम" },
};

/** Internal sort keys stored in start_time for preference requests. They are not clock times and are never displayed. */
export const WINDOW_KEY: Record<TimeWindow, string> = { morning: "00:01", afternoon: "00:02", evening: "00:03" };
/** After this IST hour a window can no longer be requested for the same day. */
export const WINDOW_CLOSES_HOUR: Record<TimeWindow, number> = { morning: 12, afternoon: 16, evening: 19 };

export function fmt12(t: string): string {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function formatDate(date: string, lang: "en" | "hi" = "en"): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Human text for the requested time. A confirmed time set by staff takes precedence. */
export function timeText(a: { request_mode?: string | null; session: string; start_time: string; confirmed_time?: string | null }, lang: "en" | "hi" = "en"): string {
  const label = WINDOW_LABEL[a.session as TimeWindow]?.[lang] ?? a.session;
  if (a.confirmed_time) return `${label} · ${fmt12(a.confirmed_time)}`;
  if (a.request_mode === "preference") return lang === "hi" ? `${label} (पसंदीदा)` : `${label} (preferred)`;
  return `${label} · ${fmt12(a.start_time)}`;
}

/**
 * WhatsApp text the patient reviews and sends themselves. Deliberately minimal: no age, phone number, message
 * or service name, so nothing medical travels in the URL.
 */
export function whatsappRequestText(v: { reference: string; name: string; doctor: string; date: string; time: string }, lang: "en" | "hi"): string {
  return lang === "hi"
    ? [`नमस्ते पंकज ईएनटी अस्पताल,`, `मैंने वेबसाइट पर अपॉइंटमेंट की रिक्वेस्ट भेजी है। कृपया कन्फ़र्म करें।`, `रेफरेंस: ${v.reference}`, `नाम: ${v.name}`, `डॉक्टर: ${v.doctor}`, `तारीख: ${v.date}`, `समय: ${v.time}`].join("\n")
    : [`Hello Pankaj ENT Hospital,`, `I have requested an appointment on your website. Please confirm.`, `Reference: ${v.reference}`, `Name: ${v.name}`, `Doctor: ${v.doctor}`, `Date: ${v.date}`, `Time: ${v.time}`].join("\n");
}

export const whatsappUrl = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
