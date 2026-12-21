import type { Db } from "./db";
import { safeJsonParse } from "../utils";

export interface HospitalInfo {
  name: string; nameHi: string; phone: string; phoneDisplay: string; landline: string; landlineDisplay: string; landline2?: string; landline2Display?: string; whatsapp: string; email: string;
  addressLine: string; addressLineHi: string; landmark: string; landmarkHi: string; city: string; state: string; pincode: string;
  mapUrl: string; geo: { lat: number; lng: number }; social: { facebook?: string; instagram?: string };
}
export interface SiteSettings {
  hospital: HospitalInfo;
  opdHours: { verified: boolean; en: string; hi: string };
  emergency: { show_24x7: boolean; en: string; hi: string };
  consultationFeePaise: number | null;
  booking: { mode: "session" | "timed"; advance_days: number; min_notice_minutes: number; cancel_cutoff_minutes: number; max_requests_per_phone_per_day: number };
  accreditation: { display: boolean; body: string; programme: string; entity: string; certificate: string; valid_from: string; valid_to: string; scope: string[]; note: string; show_as_current?: boolean };
  retention: { appointment_days: number; enquiry_days: number; notification_log_days: number; audit_log_days: number };
  privacyNoticeVersion: string;
  directorMessage: { verified: boolean; en: string; hi: string };
  flags: Record<string, boolean>;
  appointment: AppointmentSettings;
}

/** Hospital-editable booking settings (Admin > Booking settings). Missing values stay unset; nothing is invented. */
export interface AppointmentSettings {
  pay_at_hospital: boolean;
  /** Minutes a slot stays reserved while the patient pays online. */
  hold_minutes: number;
  collect_gender: boolean;
  follow_up_fee_paise: number | null;
  reporting_minutes_before: number | null;
  consultation_room: string;
  instructions: { en: string[]; hi: string[] };
  cancellation_text: { en: string; hi: string };
  reschedule_text: { en: string; hi: string };
  receipt_footer: { en: string; hi: string };
}
export const DEFAULT_APPOINTMENT_SETTINGS: AppointmentSettings = {
  pay_at_hospital: true, hold_minutes: 15, collect_gender: false, follow_up_fee_paise: null, reporting_minutes_before: null, consultation_room: "",
  instructions: { en: [], hi: [] }, cancellation_text: { en: "", hi: "" }, reschedule_text: { en: "", hi: "" }, receipt_footer: { en: "", hi: "" },
};

export async function loadSettings(db: Db): Promise<SiteSettings> {
  const rows = (await db.prepare("SELECT key, value_json FROM website_settings").all<{ key: string; value_json: string }>()).results;
  const m = new Map(rows.map((r) => [r.key, safeJsonParse<unknown>(r.value_json, null)]));
  const flags = (await db.prepare("SELECT key, enabled FROM feature_flags").all<{ key: string; enabled: number }>()).results;
  return {
    hospital: m.get("hospital") as HospitalInfo,
    opdHours: (m.get("opd_hours") as SiteSettings["opdHours"]) ?? { verified: false, en: "", hi: "" },
    emergency: (m.get("emergency") as SiteSettings["emergency"]) ?? { show_24x7: false, en: "", hi: "" },
    consultationFeePaise: (m.get("consultation_fee_paise") as number | null) ?? null,
    booking: (m.get("booking") as SiteSettings["booking"]) ?? { mode: "session", advance_days: 30, min_notice_minutes: 120, cancel_cutoff_minutes: 120, max_requests_per_phone_per_day: 3 },
    accreditation: m.get("accreditation") as SiteSettings["accreditation"],
    retention: m.get("retention") as SiteSettings["retention"],
    privacyNoticeVersion: (m.get("privacy_notice_version") as string) ?? "unversioned",
    directorMessage: (m.get("director_message") as SiteSettings["directorMessage"]) ?? { verified: false, en: "", hi: "" },
    flags: Object.fromEntries(flags.map((f) => [f.key, f.enabled === 1])),
    appointment: { ...DEFAULT_APPOINTMENT_SETTINGS, ...((m.get("appointment_settings") as Partial<AppointmentSettings> | null) ?? {}) },
  };
}

/** Accreditation may be displayed only when enabled AND the recorded certificate is still valid. */
/** NABH is highlighted whenever staff switch it on; after the listed validity the label states the certificate years. */
export function accreditationIsShown(s: SiteSettings): boolean {
  return Boolean(s.accreditation?.display);
}
export function accreditationLabel(s: SiteSettings, today: string, lang: "en" | "hi"): string {
  const a = s.accreditation;
  // show_as_current: set on the client's instruction (Dec 2026) — the hospital states its accreditation is current.
  const years = a.show_as_current ? (lang === "hi" ? ` · ${a.valid_from.slice(0, 4)} से` : ` · since ${a.valid_from.slice(0, 4)}`) : a.valid_to >= today ? "" : (lang === "hi" ? ` · ${a.valid_from.slice(0, 4)} से ${a.valid_to.slice(0, 4)}` : ` · ${a.valid_from.slice(0, 4)} to ${a.valid_to.slice(0, 4)}`);
  return lang === "hi" ? `${a.body} (${a.programme}) मान्यता प्राप्त${years}` : `${a.body} (${a.programme}) accredited${years}`;
}

export function accreditationIsDisplayable(s: SiteSettings, today: string): boolean {
  return Boolean(s.accreditation?.display && s.accreditation.valid_to >= today);
}
