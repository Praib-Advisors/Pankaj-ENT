import { getDb } from "@/lib/server/db";
import { getAvailability, bookingMode, windowOptions, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { json, fail } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";
import { clientIp, sessionSecret } from "@/lib/server/context";
import { hashIdentifier } from "@/lib/server/crypto";

// GET /api/public/availability?doctor=<id>&date=YYYY-MM-DD
// Returns session/slot availability counts only. Never returns patient information.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const doctor = url.searchParams.get("doctor") ?? "";
  const date = url.searchParams.get("date") ?? "";
  if (!doctor || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, "invalid_input", "doctor and date are required");
  const db = await getDb();
  const ip = await hashIdentifier(clientIp(req.headers), await sessionSecret());
  if (!(await rateLimit(db, `avail:${ip}`, 120, 300))) return fail(429, "rate_limited", "Too many requests");
  const s = await loadSettings(db);
  if (!s.flags.online_booking) return json({ slots: [], bookingOpen: false });
  const rules = { advanceDays: s.booking.advance_days, minNoticeMinutes: s.booking.min_notice_minutes };
  try {
    // The booking form asks which kind of time choice applies: real slots, or preferred windows.
    if (url.searchParams.get("for") === "booking") {
      const doctorId = doctor === "any" ? null : doctor;
      if ((await bookingMode(db, s.flags, doctorId)) === "preference") return json({ bookingOpen: true, mode: "preference", windows: await windowOptions(db, doctorId, date, rules) });
      const live = await getAvailability(db, doctor, date, { ...rules, strict: true });
      return json({ bookingOpen: true, mode: "slot", slots: live.map(({ session, start, end, remaining }) => ({ session, start, end, remaining, available: remaining > 0 })) });
    }
    const slots = await getAvailability(db, doctor, date, rules);
    return json({ bookingOpen: true, mode: s.booking.mode, slots: slots.map(({ session, start, end, remaining }) => ({ session, start, end, remaining, available: remaining > 0 })) });
  } catch (e) {
    if (e instanceof BookingError) return fail(400, e.code, e.message);
    throw e;
  }
}
