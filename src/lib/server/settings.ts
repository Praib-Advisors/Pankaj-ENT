import type { Db } from "./mongo";
import { findMany } from "./mongo";
import { safeJsonParse } from "../utils";

export interface HospitalInfo {
  name: string; nameHi: string; phone: string; phoneDisplay: string; landline: string; landlineDisplay: string; whatsapp: string; email: string;
  addressLine: string; addressLineHi: string; landmark: string; landmarkHi: string; city: string; state: string; pincode: string;
  mapUrl: string; geo: { lat: number; lng: number }; social: { facebook?: string; instagram?: string };
}
export interface SiteSettings {
  hospital: HospitalInfo;
  opdHours: { verified: boolean; en: string; hi: string };
  emergency: { show_24x7: boolean; en: string; hi: string };
  consultationFeePaise: number | null;
  booking: { mode: "session" | "timed"; advance_days: number; min_notice_minutes: number; cancel_cutoff_minutes: number; max_requests_per_phone_per_day: number };
  accreditation: { display: boolean; body: string; programme: string; entity: string; certificate: string; valid_from: string; valid_to: string; scope: string[]; note: string };
  retention: { appointment_days: number; enquiry_days: number; notification_log_days: number; audit_log_days: number };
  privacyNoticeVersion: string;
  directorMessage: { verified: boolean; en: string; hi: string };
  flags: Record<string, boolean>;
}

export async function loadSettings(db: Db): Promise<SiteSettings> {
  const [rows, flags] = await Promise.all([
    findMany<{ key: string; value_json: string }>(db, "website_settings", {}, { fields: ["key", "value_json"] }),
    findMany<{ key: string; enabled: number }>(db, "feature_flags", {}, { fields: ["key", "enabled"] }),
  ]);
  const m = new Map(rows.map((r) => [r.key, safeJsonParse<unknown>(r.value_json, null)]));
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
  };
}

/** Accreditation may be displayed only when enabled AND the recorded certificate is still valid. */
export function accreditationIsDisplayable(s: SiteSettings, today: string): boolean {
  return Boolean(s.accreditation?.display && s.accreditation.valid_to >= today);
}
