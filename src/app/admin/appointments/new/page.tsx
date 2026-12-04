import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getDayAvailability } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { consultationFee, staffRules } from "@/lib/server/booking-config";
import { ActionForm } from "@/components/admin/resource-form";
import { createWalkInAction } from "../../booking-actions";
import { fmt12 } from "@/lib/appointments";
import { addDays, todayIST } from "@/lib/time";
import { formatINR } from "@/lib/utils";

export const metadata = { title: "Add appointment" };

// Walk-in, telephone and offline bookings use the same slots and capacity checks as online booking, so they reduce online availability.
export default async function NewAppointment({ searchParams }: { searchParams: Promise<{ doctor?: string; date?: string }> }) {
  const user = await requireStaff("appointments.manage");
  const sp = await searchParams;
  const db = await getDb();
  const s = await loadSettings(db);
  const doctors = (await db.prepare("SELECT id, full_name FROM doctors WHERE status = 'active' ORDER BY sort_order").all<{ id: string; full_name: string }>()).results;
  const doctorId = doctors.some((d) => d.id === sp.doctor) ? sp.doctor! : doctors[0]?.id ?? "";
  const today = todayIST();
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const day = doctorId ? await getDayAvailability(db, doctorId, date, staffRules(s)) : { state: "unavailable", slots: [] };
  const [feeNew, feeFollow] = doctorId ? await Promise.all([consultationFee(db, s, doctorId, "new"), consultationFee(db, s, doctorId, "follow_up")]) : [null, null];
  const free = day.slots.filter((x) => x.remaining > 0);
  const quick = [0, 1, 2].map((i) => addDays(today, i));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/admin/appointments/" className="text-sm text-blue-1 underline">← All appointments</Link>
      <div><h1 className="text-[26px] font-semibold text-navy">Add appointment</h1><p className="text-sm text-body">For walk-in, telephone and offline bookings. The appointment is confirmed at once and uses the same capacity as online booking.</p></div>

      <form method="get" className="grid gap-3 rounded-xl bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label className="label" htmlFor="doctor">Doctor</label><select id="doctor" name="doctor" defaultValue={doctorId} className="field !h-11">{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>
        <div><label className="label" htmlFor="date">Date</label><input id="date" name="date" type="date" min={today} defaultValue={date} className="field !h-11" /></div>
        <button className="btn-pill outline !h-11">Show available times</button>
        <div className="flex flex-wrap gap-2 sm:col-span-3">{quick.map((d, i) => <Link key={d} href={`?doctor=${doctorId}&date=${d}`} className={`rounded-full border px-3 py-1.5 text-sm ${d === date ? "border-navy bg-navy text-white" : "border-lavender-2 text-navy"}`}>{i === 0 ? "Today" : i === 1 ? "Tomorrow" : d}</Link>)}</div>
      </form>

      <ActionForm action={createWalkInAction} submit="Book and confirm appointment" className="space-y-5 rounded-xl bg-white p-5 shadow-sm">
        <input type="hidden" name="doctor_id" value={doctorId} /><input type="hidden" name="date" value={date} /><input type="hidden" name="idem" value={crypto.randomUUID()} />
        <fieldset>
          <legend className="label">Time on {date}</legend>
          {day.slots.length === 0 ? <p className="rounded-lg bg-page p-3 text-sm">No working hours on this date{day.state === "holiday" ? " (hospital holiday)" : day.state === "leave" ? " (doctor on leave)" : ""}. Choose another date, or add hours under <Link href={`/admin/availability/?doctor=${doctorId}`} className="text-blue-1 underline">Doctor Availability</Link>.</p>
            : free.length === 0 ? <p className="rounded-lg bg-[#fff8e8] p-3 text-sm">All times on this date are fully booked.</p>
            : <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{day.slots.map((x) => (
              <label key={x.start} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border text-sm ${x.remaining > 0 ? "cursor-pointer border-lavender-2 has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white" : "border-dashed text-muted line-through"}`}>
                <input type="radio" name="start" value={x.start} disabled={x.remaining <= 0} required className="sr-only" />{fmt12(x.start)}{x.capacity > 1 && x.remaining > 0 && <span className="text-[11px] opacity-70">({x.remaining})</span>}
              </label>))}</div>}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="name">Patient&apos;s full name *</label><input id="name" name="name" required maxLength={80} className="field" autoComplete="off" /></div>
          <div><label className="label" htmlFor="phone">Mobile number *</label><input id="phone" name="phone" type="tel" required maxLength={16} className="field" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="age">Age *</label><input id="age" name="age" inputMode="numeric" required maxLength={3} className="field" /></div>
            <div><label className="label" htmlFor="gender">Gender</label><select id="gender" name="gender" className="field" defaultValue=""><option value="">—</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></div>
          </div>
          <div><label className="label" htmlFor="visit_type">Visit type</label><select id="visit_type" name="visit_type" className="field" defaultValue="new"><option value="new">New patient{feeNew ? ` (${formatINR(feeNew)})` : ""}</option><option value="follow_up">Follow-up{feeFollow ? ` (${formatINR(feeFollow)})` : ""}</option></select></div>
          <div><label className="label" htmlFor="source">Booked by</label><select id="source" name="source" className="field" defaultValue="reception"><option value="reception">Walk-in at reception</option><option value="phone">Telephone</option></select></div>
          <div><label className="label" htmlFor="email">Email (optional)</label><input id="email" name="email" type="email" maxLength={120} className="field" /></div>
          <div><label className="label" htmlFor="locale">Slip language</label><select id="locale" name="locale" className="field" defaultValue="en"><option value="en">English</option><option value="hi">हिन्दी</option></select></div>
        </div>
        {user.permissions.has("payments.record") && (
          <fieldset className="rounded-lg border border-lavender p-3">
            <legend className="px-1 text-sm font-medium">Payment</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label" htmlFor="payment">Fee</label><select id="payment" name="payment" className="field" defaultValue="later"><option value="later">Not paid yet (pay at visit)</option><option value="cash">Paid now — cash</option><option value="upi">Paid now — UPI</option><option value="card">Paid now — card</option></select></div>
              <div><label className="label" htmlFor="txn">Reference (UPI/card, optional)</label><input id="txn" name="txn" maxLength={60} className="field" /></div>
              {!feeNew && <div><label className="label" htmlFor="amount">Amount received (₹)</label><input id="amount" name="amount" type="number" min="1" className="field" /></div>}
            </div>
          </fieldset>
        )}
        <p className="text-[12.5px] text-muted">Tell the patient that the hospital will use their mobile number for this appointment. The booking is recorded as made by staff.</p>
      </ActionForm>
    </div>
  );
}
