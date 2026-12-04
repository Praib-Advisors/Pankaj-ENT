import Link from "next/link";
import { ChevronLeft, ChevronRight, Phone, TriangleAlert } from "lucide-react";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { affectedAppointments, getDayAvailability, getMonthAvailability, outOfScheduleAppointments } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { ActionForm } from "@/components/admin/resource-form";
import { saveWeeklyAvailabilityAction, addDateRuleAction, removeDateRuleAction, setTodayAction } from "../booking-actions";
import { fmt12 } from "@/lib/appointments";
import { addDays, todayIST, weekdayOf } from "@/lib/time";

export const metadata = { title: "Doctor Availability" };
type SP = Promise<{ doctor?: string; month?: string; date?: string; saved?: string; error?: string }>;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const shift = (m: string, by: number) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y!, mo! - 1 + by, 1)).toISOString().slice(0, 7); };
const TONE: Record<string, string> = {
  available: "border-[#9ad3ae] bg-[#ebf8f0] text-[#0f6b38]", full: "border-[#f0d9a8] bg-[#fff8e8] text-[#8a6100]",
  holiday: "border-[#f1c7c2] bg-[#fdeeee] text-[#a3261c]", leave: "border-[#f1c7c2] bg-[#fdeeee] text-[#a3261c]",
  unavailable: "border-lavender bg-page text-muted", past: "border-transparent text-[#b4b8c5]", beyond: "border-lavender bg-white text-muted",
};

interface Sched { weekday: number; start_time: string; end_time: string; slot_minutes: number | null; capacity: number }
/** Turns stored rows back into the simple form: working days, hours, optional break, per-day differences. */
function toForm(rows: Sched[]) {
  const byDay = new Map<number, Sched[]>();
  for (const r of rows) { if (!byDay.has(r.weekday)) byDay.set(r.weekday, []); byDay.get(r.weekday)!.push(r); }
  const dayHours = (list: Sched[]) => {
    const l = [...list].sort((a, b) => a.start_time.localeCompare(b.start_time));
    return { start: l[0]!.start_time, end: l[l.length - 1]!.end_time, breakStart: l.length > 1 ? l[0]!.end_time : "", breakEnd: l.length > 1 ? l[1]!.start_time : "" };
  };
  const counts = new Map<string, number>();
  for (const list of byDay.values()) { const k = JSON.stringify(dayHours(list)); counts.set(k, (counts.get(k) ?? 0) + 1); }
  const common = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const def = common ? (JSON.parse(common) as ReturnType<typeof dayHours>) : { start: "10:00", end: "14:00", breakStart: "", breakEnd: "" };
  return { def, days: new Map([...byDay.entries()].map(([wd, list]) => [wd, dayHours(list)])), slot: rows.find((r) => r.slot_minutes)?.slot_minutes ?? 15, capacity: rows[0]?.capacity ?? 1 };
}

export default async function Availability({ searchParams }: { searchParams: SP }) {
  await requireStaff("schedules.manage");
  const sp = await searchParams;
  const db = await getDb();
  const s = await loadSettings(db);
  const doctors = (await db.prepare("SELECT id, full_name, status FROM doctors WHERE status = 'active' ORDER BY sort_order").all<{ id: string; full_name: string; status: string }>()).results;
  const doctorId = doctors.some((d) => d.id === sp.doctor) ? sp.doctor! : doctors[0]?.id ?? "";
  const doctor = doctors.find((d) => d.id === doctorId);
  const today = todayIST();
  const month = sp.month && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : today.slice(0, 7);
  const sel = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : "";
  const rules = { advanceDays: Math.max(s.booking.advance_days, 120), minNoticeMinutes: -24 * 60 };
  const rows = (await db.prepare("SELECT weekday, start_time, end_time, slot_minutes, capacity FROM doctor_schedules WHERE doctor_id = ? AND active = 1 ORDER BY weekday, start_time").bind(doctorId).all<Sched>()).results;
  const f = toForm(rows);
  const days = doctorId ? await getMonthAvailability(db, doctorId, month, rules) : [];
  const todayDay = doctorId ? await getDayAvailability(db, doctorId, today, rules) : { state: "unavailable", slots: [] };
  const exceptions = (await db.prepare("SELECT id, doctor_id, date, kind, session, start_time, end_time, capacity, slot_minutes, reason FROM availability_exceptions WHERE date >= ? AND (doctor_id IS NULL OR doctor_id = ?) ORDER BY date, start_time LIMIT 200").bind(addDays(today, -1), doctorId)
    .all<{ id: string; doctor_id: string | null; date: string; kind: string; session: string | null; start_time: string | null; end_time: string | null; capacity: number | null; slot_minutes: number | null; reason: string | null }>()).results;
  const selDay = sel ? await getDayAvailability(db, doctorId, sel, rules) : null;
  const affected = [...(await affectedAppointments(db, today, doctorId)).map((a) => ({ ...a, why: a.kind === "closed" ? "Hospital holiday" : "Doctor leave" })), ...(await outOfScheduleAppointments(db, today, doctorId)).map((a) => ({ ...a, why: "Outside the doctor's hours", reason: null as string | null, request_mode: "slot" }))];
  const base = `/admin/availability/?doctor=${doctorId}&month=${month}`;
  const first = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const todayOff = todayDay.state === "leave" || todayDay.state === "holiday" || todayDay.state === "unavailable";
  const time = (name: string, label: string, value: string, required = false, pfx = "w-") => <div><label className="label" htmlFor={`${pfx}${name}`}>{label}</label><input id={`${pfx}${name}`} name={name} type="time" defaultValue={value} required={required} className="field !h-10" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-semibold text-navy">Doctor Availability</h1><p className="text-sm text-body">What you save here is what patients can book online. Times are in IST.</p></div>
        {doctors.length > 1 && (
          <form method="get" className="flex items-end gap-2"><div><label className="label" htmlFor="doctor">Doctor</label><select id="doctor" name="doctor" defaultValue={doctorId} className="field !h-10">{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div><button className="btn-pill outline !h-10">Show</button></form>
        )}
      </div>
      {sp.saved === "today" && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Today&apos;s availability updated.</p>}
      {sp.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{sp.error}</p>}
      {!doctor ? <p className="rounded-xl bg-white p-5 shadow-sm">No active doctor profile.</p> : (<>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm" aria-labelledby="t-h">
          <div><h2 id="t-h" className="font-semibold">Today — {doctor.full_name}</h2>
            <p className="mt-1 text-sm">{todayOff ? <span className="rounded-full bg-[#fdeeee] px-2.5 py-0.5 font-semibold text-[#a3261c]">Unavailable</span> : <span className="rounded-full bg-[#e6f6ec] px-2.5 py-0.5 font-semibold text-[#0f6b38]">Available</span>}
              {!todayOff && todayDay.slots.length > 0 && <span className="ml-2 text-body">{fmt12(todayDay.slots[0]!.start)} – {fmt12(todayDay.slots[todayDay.slots.length - 1]!.end)}</span>}</p>
          </div>
          <form action={setTodayAction.bind(null, doctorId, todayOff)}><button className={todayOff ? "btn-pill teal !h-11" : "btn-pill border border-alert bg-white text-alert hover:bg-alert hover:text-white !h-11"} data-testid="today-toggle">{todayOff ? "Mark available today" : "Mark unavailable today"}</button></form>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="w-h">
          <h2 id="w-h" className="font-semibold">Weekly availability</h2>
          <p className="mt-1 text-sm text-body">Tick the days the doctor sees patients. This repeats every week. Dates below can override it.</p>
          {rows.length === 0 && <p className="mt-3 rounded-lg bg-[#fff8e8] p-3 text-sm text-[#7a5600]">No weekly availability yet: patients can only send preferred-time requests for this doctor. Enter the hospital-confirmed OPD days and hours to turn on automatic booking.</p>}
          <ActionForm action={saveWeeklyAvailabilityAction.bind(null, doctorId)} submit="Save weekly availability" className="mt-4 space-y-5">
            <fieldset><legend className="label">Working days</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">{ORDER.map((wd) => (
                <label key={wd} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-lavender-2 px-3 text-sm has-[:checked]:border-[#0f7a41] has-[:checked]:bg-[#ebf8f0]"><input type="checkbox" name={`day_${wd}`} defaultChecked={f.days.has(wd)} className="size-4 accent-[#0f7a41]" data-testid={`day-${wd}`} />{DAYS[wd]}</label>))}</div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {time("start", "Start time", f.def.start, true)}{time("end", "End time", f.def.end, true)}
              {time("break_start", "Break start (optional)", f.def.breakStart)}{time("break_end", "Break end (optional)", f.def.breakEnd)}
              <div><label className="label" htmlFor="slot_minutes">Appointment duration</label><select id="slot_minutes" name="slot_minutes" defaultValue={String(f.slot)} className="field !h-10">{[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></div>
              <div><label className="label" htmlFor="capacity">Patients per slot</label><input id="capacity" name="capacity" type="number" min={1} max={50} defaultValue={f.capacity} className="field !h-10" /></div>
            </div>
            <details open={[...f.days.entries()].some(([, h]) => JSON.stringify(h) !== JSON.stringify(f.def))}>
              <summary className="cursor-pointer text-sm font-medium text-navy">Different hours on some days</summary>
              <div className="mt-3 space-y-2">{ORDER.map((wd) => { const h = f.days.get(wd); const own = Boolean(h && JSON.stringify(h) !== JSON.stringify(f.def)); return (
                <div key={wd} className="grid items-end gap-2 rounded-lg bg-page/60 p-2 sm:grid-cols-[150px_repeat(4,1fr)]">
                  <label className="flex min-h-10 items-center gap-2 text-sm font-medium"><input type="checkbox" name={`own_${wd}`} defaultChecked={own} className="size-4 accent-[#192273]" />{DAYS[wd]}</label>
                  {time(`start_${wd}`, "Start", h?.start ?? f.def.start)}{time(`end_${wd}`, "End", h?.end ?? f.def.end)}{time(`break_start_${wd}`, "Break start", h?.breakStart ?? "")}{time(`break_end_${wd}`, "Break end", h?.breakEnd ?? "")}
                </div>); })}</div>
              <p className="mt-2 text-[12.5px] text-muted">Tick a day here to give it its own hours; the day must also be ticked as a working day above.</p>
            </details>
          </ActionForm>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="c-h">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/admin/availability/?doctor=${doctorId}&month=${shift(month, -1)}`} className="grid size-10 place-items-center rounded-full hover:bg-page" aria-label="Previous month"><ChevronLeft className="size-5" aria-hidden /></Link>
              <h2 id="c-h" className="font-semibold">{MONTHS[Number(month.slice(5)) - 1]} {month.slice(0, 4)}</h2>
              <Link href={`/admin/availability/?doctor=${doctorId}&month=${shift(month, 1)}`} className="grid size-10 place-items-center rounded-full hover:bg-page" aria-label="Next month"><ChevronRight className="size-5" aria-hidden /></Link>
            </div>
            <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[12px] text-muted">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d}>{d}</span>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: first }, (_, i) => <span key={i} />)}
              {days.map((d) => (
                <Link key={d.date} href={`${base}&date=${d.date}#day`} className={`flex aspect-square min-h-10 flex-col items-center justify-center rounded-lg border text-sm font-semibold ${sel === d.date ? "border-navy bg-navy text-white" : TONE[d.state] ?? ""}`} aria-label={`${d.date}: ${d.state}`}>
                  {Number(d.date.slice(8))}{exceptions.some((e) => e.date === d.date) && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
                </Link>))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-body">
              <li className="flex items-center gap-1.5"><span className="size-3 rounded border border-[#9ad3ae] bg-[#ebf8f0]" />Available</li><li className="flex items-center gap-1.5"><span className="size-3 rounded border border-[#f0d9a8] bg-[#fff8e8]" />Fully booked</li>
              <li className="flex items-center gap-1.5"><span className="size-3 rounded border border-[#f1c7c2] bg-[#fdeeee]" />Holiday / leave</li><li className="flex items-center gap-1.5"><span className="size-3 rounded border border-lavender bg-page" />Not working</li><li className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-navy" />Has a date rule</li>
            </ul>
            <p className="mt-2 text-[12px] text-muted">Click a date to change it. Online booking opens {s.booking.advance_days} days ahead.</p>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-sm" aria-labelledby="day" id="day">
            <h2 id="day-h" className="font-semibold">{sel ? `${DAYS[weekdayOf(sel)]}, ${sel}` : "Holidays, leave and special dates"}</h2>
            {sel && selDay && (
              <p className="mt-1 text-sm">{selDay.state === "available" || selDay.state === "full" ? <>Working {fmt12(selDay.slots[0]!.start)} – {fmt12(selDay.slots[selDay.slots.length - 1]!.end)} · {selDay.slots.reduce((n, x) => n + x.booked, 0)} booked · {selDay.slots.reduce((n, x) => n + x.remaining, 0)} free</> : selDay.state === "holiday" ? "Hospital holiday" : selDay.state === "leave" ? "Doctor on leave" : selDay.state === "past" ? "Past date" : "Not a working day"}</p>
            )}
            <ActionForm action={addDateRuleAction} submit="Save for this date" className="mt-4 space-y-3" resetOnSuccess>
              <input type="hidden" name="doctor_id" value={doctorId} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label" htmlFor="kind">Change</label><select id="kind" name="kind" className="field !h-10" defaultValue="leave">
                  <option value="leave">Doctor unavailable (leave)</option><option value="emergency">Emergency leave</option><option value="holiday">Hospital holiday (all doctors)</option><option value="hours">Available with these hours (custom / extra day)</option></select></div>
                <div><label className="label" htmlFor="session">Only part of the day? (leave)</label><select id="session" name="session" className="field !h-10" defaultValue=""><option value="">Whole day</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></div>
                <div><label className="label" htmlFor="rd">Date</label><input id="rd" name="date" type="date" required defaultValue={sel || today} className="field !h-10" /></div>
                <div><label className="label" htmlFor="rt">Until (optional, for several days)</label><input id="rt" name="to" type="date" className="field !h-10" /></div>
              </div>
              <details><summary className="cursor-pointer text-sm font-medium text-navy">Hours (only for &quot;available with these hours&quot;)</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {time("start", "Start", f.def.start, false, "d-")}{time("end", "End", f.def.end, false, "d-")}
                  <div><label className="label" htmlFor="rslot">Duration</label><select id="rslot" name="slot_minutes" defaultValue={String(f.slot)} className="field !h-10">{[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}</select></div>
                  {time("break_start", "Break start", "", false, "d-")}{time("break_end", "Break end", "", false, "d-")}
                  <div><label className="label" htmlFor="rcap">Patients per slot</label><input id="rcap" name="capacity" type="number" min={1} max={50} defaultValue={f.capacity} className="field !h-10" /></div>
                </div>
              </details>
              <div><label className="label" htmlFor="reason">Note (optional, e.g. &quot;Diwali&quot;, &quot;Conference&quot;)</label><input id="reason" name="reason" maxLength={200} className="field !h-10" /></div>
            </ActionForm>
            <h3 className="mt-6 text-sm font-semibold">Upcoming date rules</h3>
            {exceptions.length === 0 ? <p className="mt-2 text-sm text-body">None. The weekly availability applies to every date.</p> : (
              <ul className="mt-2 divide-y divide-page text-sm">{exceptions.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2 py-2">
                  <span><strong>{e.date}</strong> · {e.kind === "closed" ? "Hospital holiday" : e.kind === "leave" ? `Leave${e.session ? ` (${e.session})` : ""}` : `Hours ${e.start_time}–${e.end_time}${e.slot_minutes ? `, ${e.slot_minutes} min` : ""}${e.capacity ? `, ${e.capacity}/slot` : ""}`}{e.reason ? <span className="text-body"> — {e.reason}</span> : null}</span>
                  <form action={removeDateRuleAction.bind(null, e.id, `${base}${sel ? `&date=${sel}` : ""}`)}><button className="text-[13px] text-alert underline">Remove</button></form>
                </li>))}</ul>
            )}
          </section>
        </div>

        <section className={`rounded-xl p-5 shadow-sm ${affected.length ? "border border-[#f1c7c2] bg-[#fff6f5]" : "bg-white"}`} aria-labelledby="af-h">
          <h2 id="af-h" className="flex items-center gap-2 font-semibold">{affected.length > 0 && <TriangleAlert className="size-5 text-[#a3261c]" aria-hidden />}Appointments affected by availability changes ({affected.length})</h2>
          <p className="mt-1 text-sm text-body">Confirmed appointments are never cancelled automatically. Contact these patients, then reschedule or cancel each one.</p>
          {affected.length > 0 && <ul className="mt-3 divide-y divide-[#f3d9d6] text-sm">{affected.map((a) => (
            <li key={`${a.id}${a.why}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <Link href={`/admin/appointments/${a.id}/#reschedule`} className="min-w-0"><span className="font-medium">{a.patient_name}</span> <span className="font-mono text-[12.5px] text-blue-1">{a.reference}</span><span className="block text-[12.5px] text-body">{a.appointment_date} {a.request_mode === "slot" ? fmt12(a.start_time) : a.session} · {a.why}{a.reason ? ` (${a.reason})` : ""}</span></Link>
              <span className="flex gap-2"><a href={`tel:${a.patient_phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] text-navy ring-1 ring-lavender-2"><Phone className="size-3.5" aria-hidden />Call</a><Link href={`/admin/appointments/${a.id}/#reschedule`} className="inline-flex min-h-10 items-center rounded-full bg-navy px-3 text-[13px] text-white">Reschedule</Link></span>
            </li>))}</ul>}
        </section>
      </>)}
    </div>
  );
}
