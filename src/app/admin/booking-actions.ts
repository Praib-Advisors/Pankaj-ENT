"use server";
// Admin actions for the booking system: doctor availability, walk-in bookings, fees received, refunds and booking settings.
// Every action re-checks the staff member's permission on the server and writes an audit entry.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb, getEnv } from "@/lib/server/db";
import { requireStaff, type StaffUser } from "@/lib/server/auth";
import { audit } from "@/lib/server/audit";
import { requestMeta } from "@/lib/server/context";
import { loadSettings, DEFAULT_APPOINTMENT_SETTINGS, type AppointmentSettings } from "@/lib/server/settings";
import { createAppointment, getAppointmentById, sessionOf, BookingError, normalizeIndianMobile } from "@/lib/server/booking";
import { consultationFee, staffRules } from "@/lib/server/booking-config";
import { recordOfflinePayment, startRefund } from "@/lib/server/receipts";
import { paymentCreds, providerRefund, PaymentError } from "@/lib/server/payments";
import { addDays, isValidDate, nowISO, timeToMinutes, todayIST, weekdayOf } from "@/lib/time";
import { emailAppointment, emailPayment, quietly } from "@/lib/server/appointment-emails";
import type { FormState } from "./actions";

async function ctx(user: StaffUser) {
  const db = await getDb(); const meta = await requestMeta();
  const log = (action: string, entityType: string, entityId: string, summary: string, metadata?: unknown) =>
    audit(db, { actorUserId: user.id, actorLabel: user.email, action, entityType, entityId, summary, metadata, ipHash: meta.ipHash });
  return { db, log };
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const rupeesToPaise = (v: string): number | null | "bad" => { if (!v) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) : "bad"; };
const fail = (e: unknown): FormState => (e instanceof BookingError || e instanceof PaymentError ? { error: e.message } : (console.error("booking_admin_failed", (e as Error).message), { error: "Could not complete the action. Please try again." }));

/** Splits working hours around an optional break into one or two blocks. */
function blocks(start: string, end: string, breakStart: string, breakEnd: string): { start: string; end: string }[] | string {
  if (!isTime(start) || !isTime(end) || end <= start) return "End time must be after start time.";
  if (!breakStart && !breakEnd) return [{ start, end }];
  if (!isTime(breakStart) || !isTime(breakEnd) || breakEnd <= breakStart) return "Enter both break times, with the break end after the break start.";
  if (breakStart <= start || breakEnd >= end) return "The break must be inside the working hours.";
  return [{ start, end: breakStart }, { start: breakEnd, end }];
}
async function doctorExists(db: Awaited<ReturnType<typeof getDb>>, id: string) {
  return Boolean(await db.prepare("SELECT 1 AS x FROM doctors WHERE id = ?").bind(id).first());
}

// ───────── weekly availability ─────────
export async function saveWeeklyAvailabilityAction(doctorId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("schedules.manage");
  const { db, log } = await ctx(user);
  if (!(await doctorExists(db, doctorId))) return { error: "Doctor not found." };
  const slot = Number(str(fd, "slot_minutes")); const cap = Number(str(fd, "capacity"));
  if (!Number.isInteger(slot) || slot < 5 || slot > 120) return { error: "Appointment duration must be between 5 and 120 minutes." };
  if (!Number.isInteger(cap) || cap < 1 || cap > 50) return { error: "Patients per slot must be between 1 and 50." };
  const rows: { weekday: number; start: string; end: string }[] = [];
  for (let wd = 0; wd < 7; wd++) {
    if (fd.get(`day_${wd}`) !== "on") continue;
    const own = fd.get(`own_${wd}`) === "on";
    const b = blocks(own ? str(fd, `start_${wd}`) : str(fd, "start"), own ? str(fd, `end_${wd}`) : str(fd, "end"), own ? str(fd, `break_start_${wd}`) : str(fd, "break_start"), own ? str(fd, `break_end_${wd}`) : str(fd, "break_end"));
    if (typeof b === "string") return { error: `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][wd]}: ${b}` };
    for (const x of b) {
      if (timeToMinutes(x.end) - timeToMinutes(x.start) < slot) return { error: `A working block (${x.start}–${x.end}) is shorter than one appointment.` };
      rows.push({ weekday: wd, ...x });
    }
  }
  const ts = nowISO();
  await db.batch([
    db.prepare("DELETE FROM doctor_schedules WHERE doctor_id = ?").bind(doctorId),
    ...rows.map((r) => db.prepare("INSERT INTO doctor_schedules (id, doctor_id, weekday, session, start_time, end_time, slot_minutes, capacity, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)")
      .bind(crypto.randomUUID(), doctorId, r.weekday, sessionOf(r.start), r.start, r.end, slot, cap, ts, ts)),
  ]);
  await log("availability.weekly_saved", "doctors", doctorId, `${new Set(rows.map((r) => r.weekday)).size} working days, ${slot} min, ${cap}/slot`, { rows });
  revalidatePath("/admin/availability");
  return { ok: rows.length ? "Weekly availability saved. The booking calendar now shows it." : "Saved: no working days, so online booking shows no times for this doctor." };
}

// ───────── date-specific availability ─────────
export async function addDateRuleAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("schedules.manage");
  const { db, log } = await ctx(user);
  const kind = str(fd, "kind"); const doctorId = str(fd, "doctor_id"); const from = str(fd, "date"); const to = str(fd, "to") || from; const reason = str(fd, "reason").slice(0, 200) || null;
  if (!isValidDate(from) || !isValidDate(to) || to < from) return { error: "Choose a valid date (and end date)." };
  if (addDays(from, 62) < to) return { error: "Enter at most two months at a time." };
  if (kind !== "holiday" && !(await doctorExists(db, doctorId))) return { error: "Choose the doctor." };
  const dates: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  const ts = nowISO();
  const ins = (date: string, k: "closed" | "leave" | "override", doc: string | null, extra: { session?: string | null; start?: string; end?: string; capacity?: number; slot?: number | null; why?: string | null } = {}) =>
    db.prepare("INSERT INTO availability_exceptions (id, doctor_id, date, kind, session, start_time, end_time, capacity, slot_minutes, reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), doc, date, k, extra.session ?? null, extra.start ?? null, extra.end ?? null, extra.capacity ?? null, extra.slot ?? null, extra.why ?? reason, ts, ts);
  let stmts;
  if (kind === "holiday") stmts = dates.map((d) => ins(d, "closed", null, { why: reason ?? "Hospital holiday" }));
  else if (kind === "leave" || kind === "emergency") {
    const session = ["morning", "afternoon", "evening"].includes(str(fd, "session")) ? str(fd, "session") : null;
    stmts = dates.map((d) => ins(d, "leave", doctorId, { session, why: kind === "emergency" ? `Emergency leave${reason ? `: ${reason}` : ""}` : reason ?? "Doctor leave" }));
  } else if (kind === "hours") {
    const b = blocks(str(fd, "start"), str(fd, "end"), str(fd, "break_start"), str(fd, "break_end"));
    if (typeof b === "string") return { error: b };
    const slot = Number(str(fd, "slot_minutes")) || null; const cap = Number(str(fd, "capacity")) || 1;
    if (slot !== null && (slot < 5 || slot > 120)) return { error: "Appointment duration must be between 5 and 120 minutes." };
    if (cap < 1 || cap > 50) return { error: "Patients per slot must be between 1 and 50." };
    // Custom hours replace that date's weekly hours (and open a day that is normally off).
    stmts = dates.flatMap((d) => [db.prepare("DELETE FROM availability_exceptions WHERE doctor_id = ? AND date = ? AND kind IN ('override','leave')").bind(doctorId, d),
      ...b.map((x) => ins(d, "override", doctorId, { session: sessionOf(x.start), start: x.start, end: x.end, capacity: cap, slot, why: reason ?? "Custom hours" }))]);
  } else return { error: "Choose what to change." };
  await db.batch(stmts);
  await log("availability.date_rule_added", "availability_exceptions", doctorId || "hospital", `${kind} ${from}${to !== from ? `–${to}` : ""}${reason ? ` (${reason})` : ""}`);
  revalidatePath("/admin/availability");
  return { ok: kind === "hours" ? "Custom hours saved for the chosen date(s)." : "Saved. Online booking is closed for the chosen date(s). Check the affected appointments list below." };
}

export async function removeDateRuleAction(id: string, back: string) {
  const user = await requireStaff("schedules.manage");
  const { db, log } = await ctx(user);
  const row = await db.prepare("SELECT date, kind, doctor_id FROM availability_exceptions WHERE id = ?").bind(id).first<{ date: string; kind: string; doctor_id: string | null }>();
  if (row) { await db.prepare("DELETE FROM availability_exceptions WHERE id = ?").bind(id).run(); await log("availability.date_rule_removed", "availability_exceptions", id, `${row.kind} ${row.date}`); }
  redirect(back.startsWith("/admin/") ? back : "/admin/availability/");
}

/** "Today: available / unavailable" switch for one doctor. */
export async function setTodayAction(doctorId: string, available: boolean) {
  const user = await requireStaff("schedules.manage");
  const { db, log } = await ctx(user);
  const today = todayIST(); const ts = nowISO();
  if (!available) {
    await db.prepare("INSERT INTO availability_exceptions (id, doctor_id, date, kind, reason, created_at, updated_at) VALUES (?, ?, ?, 'leave', 'Not available today', ?, ?)").bind(crypto.randomUUID(), doctorId, today, ts, ts).run();
  } else {
    await db.prepare("DELETE FROM availability_exceptions WHERE doctor_id = ? AND date = ? AND kind = 'leave'").bind(doctorId, today).run();
    const weekly = await db.prepare("SELECT 1 AS x FROM doctor_schedules WHERE doctor_id = ? AND weekday = ? AND active = 1").bind(doctorId, weekdayOf(today)).first();
    const custom = await db.prepare("SELECT 1 AS x FROM availability_exceptions WHERE doctor_id = ? AND date = ? AND kind = 'override'").bind(doctorId, today).first();
    if (!weekly && !custom) {
      // A normally-off day: open it with the doctor's usual hours.
      const usual = (await db.prepare("SELECT weekday, session, start_time, end_time, slot_minutes, capacity FROM doctor_schedules WHERE doctor_id = ? AND active = 1 ORDER BY weekday, start_time").bind(doctorId).all<{ weekday: number; session: string; start_time: string; end_time: string; slot_minutes: number | null; capacity: number }>()).results;
      const first = usual.filter((u) => u.weekday === usual[0]?.weekday); // the hours of the doctor's first working weekday
      if (!first.length) redirect(`/admin/availability/?doctor=${doctorId}&error=${encodeURIComponent("Enter weekly availability first.")}`);
      await db.batch(first.map((u) => db.prepare("INSERT INTO availability_exceptions (id, doctor_id, date, kind, session, start_time, end_time, capacity, slot_minutes, reason, created_at, updated_at) VALUES (?, ?, ?, 'override', ?, ?, ?, ?, ?, 'Available today', ?, ?)")
        .bind(crypto.randomUUID(), doctorId, today, u.session, u.start_time, u.end_time, u.capacity, u.slot_minutes, ts, ts)));
    }
  }
  await log("availability.today", "doctors", doctorId, available ? "Available today" : "Not available today");
  redirect(`/admin/availability/?doctor=${doctorId}&saved=today`);
}

// ───────── walk-in / telephone booking ─────────
export async function createWalkInAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("appointments.manage");
  const { db, log } = await ctx(user);
  const s = await loadSettings(db);
  const doctorId = str(fd, "doctor_id"); const date = str(fd, "date"); const start = str(fd, "start");
  const name = str(fd, "name"); const phone = normalizeIndianMobile(str(fd, "phone")); const age = Number(str(fd, "age"));
  const visit = str(fd, "visit_type") === "follow_up" ? "follow_up" : "new";
  const source = str(fd, "source") === "phone" ? "phone" : "reception";
  const pay = str(fd, "payment");
  const errors: string[] = [];
  if (!isValidDate(date) || !isTime(start)) errors.push("Choose a date and an available time.");
  if (name.length < 2 || !/^[\p{L}\p{M} .'-]+$/u.test(name)) errors.push("Enter the patient's full name (letters only).");
  if (!phone) errors.push("Enter a valid 10-digit mobile number.");
  if (!Number.isInteger(age) || age < 0 || age > 120) errors.push("Enter the age in years.");
  if (errors.length) return { errors };
  const gender = ["female", "male", "other"].includes(str(fd, "gender")) ? (str(fd, "gender") as "female" | "male" | "other") : null;
  let id: string;
  try {
    const fee = await consultationFee(db, s, doctorId, visit);
    const { appointment } = await createAppointment(db, {
      idempotencyKey: str(fd, "idem") || crypto.randomUUID(), doctorId, date, startTime: start, name, phone: phone!, age, gender, visitType: visit, locale: str(fd, "locale") === "hi" ? "hi" : "en",
      source, consent: { noticeVersion: `${s.privacyNoticeVersion} (recorded by staff)` }, feePaise: fee, entryPoint: `admin:${source}`, confirm: { paymentMethod: "hospital" },
      email: str(fd, "email") || null,
    }, staffRules(s));
    id = appointment.id;
    await log("appointment.created_by_staff", "appointments", id, `${appointment.reference} (${source})`);
    await quietly(emailAppointment(db, await getEnv(), s, id, "confirmed"));
    if (pay && pay !== "later" && user.permissions.has("payments.record")) {
      const amount = rupeesToPaise(str(fd, "amount"));
      const r = await recordOfflinePayment(db, id, { method: pay as "cash" | "upi" | "card" | "other", amountPaise: amount === "bad" ? null : amount, transactionRef: str(fd, "txn") || null, userId: user.id, userName: user.name });
      await log("payment.recorded", "appointments", id, `${appointment.reference} ${r.receipt_number}`);
      await quietly(emailPayment(db, await getEnv(), s, id));
    }
  } catch (e) { return fail(e); }
  redirect(`/admin/appointments/${id}/?done=created`);
}

// ───────── payments ─────────
export async function recordPaymentAction(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("payments.record");
  const { db, log } = await ctx(user);
  const a = await getAppointmentById(db, id);
  if (!a) return { error: "Appointment not found." };
  const method = str(fd, "method");
  if (!["cash", "upi", "card", "other"].includes(method)) return { error: "Choose how the fee was paid." };
  const amount = rupeesToPaise(str(fd, "amount"));
  if (amount === "bad") return { error: "Enter a valid amount." };
  try {
    const r = await recordOfflinePayment(db, id, { method: method as "cash", amountPaise: amount, transactionRef: str(fd, "txn").slice(0, 60) || null, note: str(fd, "note").slice(0, 200) || null, userId: user.id, userName: user.name });
    await log("payment.recorded", "appointments", id, `${a.reference} ${r.receipt_number} ${method}`);
    await quietly(emailPayment(db, await getEnv(), await loadSettings(db), id));
  } catch (e) { return fail(e); }
  redirect(`/admin/appointments/${id}/?done=paid`);
}

export async function refundAction(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("payments.refund");
  const { db, log } = await ctx(user);
  const a = await getAppointmentById(db, id);
  if (!a) return { error: "Appointment not found." };
  const amount = rupeesToPaise(str(fd, "amount")); const reason = str(fd, "reason").slice(0, 200);
  if (!amount || amount === "bad") return { error: "Enter the refund amount." };
  if (reason.length < 3) return { error: "Enter the reason for the refund (as per the hospital's refund policy)." };
  const method = ["cash", "upi", "card", "other"].includes(str(fd, "method")) ? (str(fd, "method") as "cash") : undefined;
  try {
    const creds = paymentCreds(await getEnv());
    await startRefund(db, id, { amountPaise: amount, reason, userId: user.id, userName: user.name, method }, creds ? (pid, amt) => providerRefund(creds, pid, amt, a.reference) : undefined);
    await log("payment.refund_started", "appointments", id, `${a.reference} ₹${amount / 100}: ${reason}`);
  } catch (e) { return fail(e); }
  redirect(`/admin/appointments/${id}/?done=refund`);
}

// ───────── booking settings ─────────
export async function saveBookingSettingsAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("settings.manage");
  const { db, log } = await ctx(user);
  const s = await loadSettings(db);
  const errors: string[] = [];
  const num = (k: string, min: number, max: number, label: string) => { const v = Number(str(fd, k)); if (!Number.isInteger(v) || v < min || v > max) errors.push(`${label} must be between ${min} and ${max}.`); return v; };
  const fee = rupeesToPaise(str(fd, "fee")); const follow = rupeesToPaise(str(fd, "follow_up_fee"));
  if (fee === "bad" || follow === "bad") errors.push("Fees must be amounts in rupees (for example 500).");
  const booking = {
    ...s.booking,
    advance_days: num("advance_days", 1, 180, "Advance booking period"),
    min_notice_minutes: num("min_notice_minutes", 0, 2880, "Minimum booking notice"),
    cancel_cutoff_minutes: num("cancel_cutoff_minutes", 0, 4320, "Cancellation cut-off"),
    max_requests_per_phone_per_day: num("max_per_phone", 1, 20, "Bookings per mobile per day"),
  };
  const reporting = str(fd, "reporting_minutes_before");
  const lines = (k: string) => str(fd, k).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 12);
  const appt: AppointmentSettings = {
    ...DEFAULT_APPOINTMENT_SETTINGS, ...s.appointment,
    pay_at_hospital: fd.get("pay_at_hospital") === "on",
    hold_minutes: num("hold_minutes", 5, 60, "Payment time limit"),
    collect_gender: fd.get("collect_gender") === "on",
    follow_up_fee_paise: follow === "bad" ? null : follow,
    reporting_minutes_before: reporting ? num("reporting_minutes_before", 0, 120, "Reporting time") : null,
    consultation_room: str(fd, "consultation_room").slice(0, 80),
    instructions: { en: lines("instructions_en"), hi: lines("instructions_hi") },
    cancellation_text: { en: str(fd, "cancellation_en").slice(0, 400), hi: str(fd, "cancellation_hi").slice(0, 400) },
    reschedule_text: { en: str(fd, "reschedule_en").slice(0, 400), hi: str(fd, "reschedule_hi").slice(0, 400) },
    receipt_footer: { en: str(fd, "footer_en").slice(0, 200), hi: str(fd, "footer_hi").slice(0, 200) },
  };
  if (!appt.pay_at_hospital && !s.flags.online_payment) errors.push("Keep Pay at Hospital on while online payment is off; otherwise patients could not book.");
  const doctorFees: { id: string; fee: number | null; follow: number | null }[] = [];
  for (const [k, v] of fd.entries()) {
    const m = /^doctor_fee_(.+)$/.exec(k); if (!m) continue;
    const f = rupeesToPaise(String(v).trim()); const fu = rupeesToPaise(str(fd, `doctor_follow_${m[1]}`));
    if (f === "bad" || fu === "bad") { errors.push("Doctor fees must be amounts in rupees."); continue; }
    doctorFees.push({ id: m[1]!, fee: f, follow: fu });
  }
  if (errors.length) return { errors: [...new Set(errors)] };
  const ts = nowISO();
  await db.batch([
    db.prepare("UPDATE website_settings SET value_json = ?, updated_by = ?, updated_at = ? WHERE key = 'booking'").bind(JSON.stringify(booking), user.id, ts),
    db.prepare("UPDATE website_settings SET value_json = ?, updated_by = ?, updated_at = ? WHERE key = 'consultation_fee_paise'").bind(JSON.stringify(fee), user.id, ts),
    db.prepare("UPDATE website_settings SET value_json = ?, updated_by = ?, updated_at = ? WHERE key = 'appointment_settings'").bind(JSON.stringify(appt), user.id, ts),
    ...doctorFees.map((d) => db.prepare("UPDATE doctors SET consultation_fee_paise = ?, follow_up_fee_paise = ?, updated_at = ? WHERE id = ?").bind(d.fee, d.follow, ts, d.id)),
  ]);
  await log("settings.booking_saved", "website_settings", "appointment_settings", "Booking settings saved", { fee, follow, booking, pay_at_hospital: appt.pay_at_hospital, hold: appt.hold_minutes, doctorFees });
  revalidatePath("/admin/booking-settings");
  return { ok: "Booking settings saved. New bookings use them at once; existing bookings keep the fee recorded when they were made." };
}

export async function saveHospitalContactAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireStaff("settings.manage");
  const { db, log } = await ctx(user);
  const s = await loadSettings(db);
  const phone = normalizeIndianMobile(str(fd, "phone")); const whatsapp = normalizeIndianMobile(str(fd, "whatsapp"));
  const email = str(fd, "email");
  if (!phone || !whatsapp) return { error: "Enter valid 10-digit mobile numbers for the phone and WhatsApp." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address." };
  const fmt = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
  const land = str(fd, "landline").replace(/[^\d-]/g, "");
  const land2 = str(fd, "landline2").replace(/[^\d-]/g, "");
  const hospital = { ...s.hospital, phone, phoneDisplay: fmt(phone), whatsapp: whatsapp.replace(/^\+/, ""), email,
    landlineDisplay: land || s.hospital.landlineDisplay, landline: land ? `+91${land.replace(/\D/g, "").replace(/^0/, "")}` : s.hospital.landline,
    landline2Display: land2 || s.hospital.landline2Display, landline2: land2 ? `+91${land2.replace(/\D/g, "").replace(/^0/, "")}` : s.hospital.landline2,
    addressLine: str(fd, "address") || s.hospital.addressLine, addressLineHi: str(fd, "address_hi") || s.hospital.addressLineHi, landmark: str(fd, "landmark"), landmarkHi: str(fd, "landmark_hi"), pincode: str(fd, "pincode") || s.hospital.pincode };
  await db.prepare("UPDATE website_settings SET value_json = ?, updated_by = ?, updated_at = ? WHERE key = 'hospital'").bind(JSON.stringify(hospital), user.id, nowISO()).run();
  await log("settings.hospital_contact_saved", "website_settings", "hospital", "Hospital contact details changed", { phone: hospital.phoneDisplay, email });
  revalidatePath("/admin/booking-settings");
  return { ok: "Contact details saved. They appear on the website, slips and receipts." };
}
