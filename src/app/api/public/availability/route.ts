import { getDb, getEnv } from "@/lib/server/db";
import { getDayAvailability, getMonthAvailability, bookingMode, windowOptions, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { json, fail } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";
import { clientIp, sessionSecret } from "@/lib/server/context";
import { hashIdentifier } from "@/lib/server/crypto";
import { consultationFee, paymentChoices, publicRules } from "@/lib/server/booking-config";
import { addDays, todayIST } from "@/lib/time";

// GET /api/public/availability?doctor=<id|any>&month=YYYY-MM   → per-date states for the booking calendar
// GET /api/public/availability?doctor=<id|any>&date=YYYY-MM-DD → slots (or preferred-time windows) for one date
// Aggregate availability only. Never returns patient information.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const doctor = url.searchParams.get("doctor") ?? "";
  const date = url.searchParams.get("date") ?? "";
  const month = url.searchParams.get("month") ?? "";
  if (!doctor || !(/^\d{4}-\d{2}-\d{2}$/.test(date) || /^\d{4}-\d{2}$/.test(month))) return fail(400, "invalid_input", "doctor and date (or month) are required");
  const db = await getDb();
  const ip = await hashIdentifier(clientIp(req.headers), await sessionSecret());
  if (!(await rateLimit(db, `avail:${ip}`, 240, 300))) return fail(429, "rate_limited", "Too many requests");
  const s = await loadSettings(db);
  if (!s.flags.online_booking) return json({ bookingOpen: false });
  const rules = publicRules(s);
  const doctorId = doctor === "any" ? null : doctor;
  const mode = await bookingMode(db, s.flags, doctorId);
  const today = todayIST();
  const range = { min: today, max: addDays(today, rules.advanceDays) };
  // Fees and payment choices for this doctor (shown before the patient chooses a time). Computed on the server from settings.
  const feeInfo = async () => {
    const [fresh, follow] = await Promise.all([consultationFee(db, s, doctorId!, "new"), consultationFee(db, s, doctorId!, "follow_up")]);
    const env = await getEnv();
    return { fees: { new: fresh, follow_up: follow }, payment: { new: paymentChoices(s, env, fresh), follow_up: paymentChoices(s, env, follow) } };
  };
  try {
    if (month) {
      if (mode === "preference") {
        // Request mode: no availability is claimed; open dates are those inside the booking window without a closure.
        const days: { date: string; state: string; remaining: number }[] = [];
        for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) {
          const state = d < range.min ? "past" : d > range.max ? "beyond" : (await windowOptions(db, doctorId, d, rules)).some((w) => w.available) ? "open" : "unavailable";
          days.push({ date: d, state, remaining: 0 });
        }
        return json({ bookingOpen: true, mode, range, days });
      }
      return json({ bookingOpen: true, mode, range, days: await getMonthAvailability(db, doctorId!, month, rules), ...(await feeInfo()) });
    }
    if (mode === "preference") return json({ bookingOpen: true, mode, windows: await windowOptions(db, doctorId, date, rules) });
    const day = await getDayAvailability(db, doctorId!, date, rules);
    return json({
      bookingOpen: true, mode, state: day.state,
      slots: day.slots.map(({ session, start, end, remaining }) => ({ session, start, end, remaining, available: remaining > 0 })),
      ...(await feeInfo()),
    });
  } catch (e) {
    if (e instanceof BookingError) return fail(400, e.code, e.message);
    throw e;
  }
}
