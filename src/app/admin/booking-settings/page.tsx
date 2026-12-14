import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";
import { getDb, getEnv } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { paymentCreds } from "@/lib/server/payments";
import { ActionForm } from "@/components/admin/resource-form";
import { saveBookingSettingsAction, saveHospitalContactAction } from "../booking-actions";
import { toggleFlagAction } from "../actions";

export const metadata = { title: "Booking settings" };
const rs = (p: number | null | undefined) => (p == null ? "" : String(p / 100));

export default async function BookingSettings() {
  const user = await requireStaff("settings.manage");
  const db = await getDb(); const env = await getEnv();
  const s = await loadSettings(db);
  const a = s.appointment;
  const doctors = (await db.prepare("SELECT id, full_name, consultation_fee_paise, follow_up_fee_paise FROM doctors WHERE status = 'active' ORDER BY sort_order").all<{ id: string; full_name: string; consultation_fee_paise: number | null; follow_up_fee_paise: number | null }>()).results;
  const creds = Boolean(paymentCreds(env));
  const live = env.RAZORPAY_KEY_ID?.startsWith("rzp_live_");
  const card = "rounded-xl bg-white p-5 shadow-sm";
  const h = s.hospital;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div><h1 className="text-[26px] font-semibold text-navy">Settings</h1><p className="text-sm text-body">Fees, booking rules, payment options and what is printed on the appointment slip. Doctor days and hours are under <Link href="/admin/availability/" className="text-blue-1 underline">Doctor Availability</Link>.</p></div>

      <section className={card} aria-labelledby="op-h">
        <h2 id="op-h" className="font-semibold">Online payment (Razorpay)</h2>
        <p className="mt-1 text-sm">Status: {s.flags.online_payment && creds ? <strong className="text-[#0f6b38]">On{live ? " — LIVE payments" : " — test mode"}</strong> : <strong className="text-[#8a5300]">Off</strong>}. Credentials: {creds ? "configured" : "not configured"} (kept in secure server settings, never shown here).</p>
        {user.permissions.has("flags.manage") ? (
          <form action={toggleFlagAction.bind(null, "online_payment", !s.flags.online_payment)} className="mt-3"><button className="btn-pill outline !h-10" disabled={!creds && !s.flags.online_payment}>{s.flags.online_payment ? "Turn online payment off" : "Turn online payment on"}</button>{!creds && <span className="ml-3 text-[12.5px] text-muted">Needs Razorpay key id, secret and webhook secret.</span>}</form>
        ) : <p className="mt-2 text-[12.5px] text-muted">Only a Super Admin can switch online payment on or off.</p>}
        <p className="mt-2 text-[12.5px] text-muted">Online payment is never mandatory: Pay at Hospital stays available when it is switched on below.</p>
      </section>

      <ActionForm action={saveBookingSettingsAction} submit="Save booking settings" className="space-y-6">
        <section className={card} aria-labelledby="fee-h">
          <h2 id="fee-h" className="font-semibold">Consultation fees</h2>
          <p className="mt-1 text-sm text-body">In rupees. Leave empty if not decided: patients then see &quot;payable at the hospital&quot; and cannot pay online. A booking keeps the fee that applied when it was made.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="fee">Default fee — new patient (₹)</label><input id="fee" name="fee" type="number" min="0" step="1" defaultValue={rs(s.consultationFeePaise)} className="field !h-10" /></div>
            <div><label className="label" htmlFor="follow_up_fee">Default fee — follow-up visit (₹)</label><input id="follow_up_fee" name="follow_up_fee" type="number" min="0" step="1" defaultValue={rs(a.follow_up_fee_paise)} className="field !h-10" /><p className="mt-1 text-[12px] text-muted">Empty = the new-patient fee applies.</p></div>
          </div>
          <table className="mt-4 w-full text-sm"><thead className="text-left text-[12px] uppercase text-body"><tr><th className="py-2">Doctor-specific fee (optional)</th><th>New patient (₹)</th><th>Follow-up (₹)</th></tr></thead>
            <tbody>{doctors.map((d) => (
              <tr key={d.id} className="border-t border-page"><td className="py-2 pr-3">{d.full_name}</td>
                <td className="pr-3"><input aria-label={`${d.full_name} new patient fee`} name={`doctor_fee_${d.id}`} type="number" min="0" step="1" defaultValue={rs(d.consultation_fee_paise)} className="field !h-10" /></td>
                <td><input aria-label={`${d.full_name} follow-up fee`} name={`doctor_follow_${d.id}`} type="number" min="0" step="1" defaultValue={rs(d.follow_up_fee_paise)} className="field !h-10" /></td></tr>))}</tbody></table>
        </section>

        <section className={card} aria-labelledby="bk-h">
          <h2 id="bk-h" className="font-semibold">Booking rules and payment options</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="label" htmlFor="advance_days">Advance booking period (days)</label><input id="advance_days" name="advance_days" type="number" min={1} max={180} defaultValue={s.booking.advance_days} className="field !h-10" /></div>
            <div><label className="label" htmlFor="min_notice_minutes">Minimum booking notice (minutes)</label><input id="min_notice_minutes" name="min_notice_minutes" type="number" min={0} max={2880} defaultValue={s.booking.min_notice_minutes} className="field !h-10" /></div>
            <div><label className="label" htmlFor="cancel_cutoff_minutes">Online cancellation closes (minutes before)</label><input id="cancel_cutoff_minutes" name="cancel_cutoff_minutes" type="number" min={0} max={4320} defaultValue={s.booking.cancel_cutoff_minutes} className="field !h-10" /></div>
            <div><label className="label" htmlFor="max_per_phone">Bookings per mobile per day</label><input id="max_per_phone" name="max_per_phone" type="number" min={1} max={20} defaultValue={s.booking.max_requests_per_phone_per_day} className="field !h-10" /></div>
            <div><label className="label" htmlFor="hold_minutes">Time allowed to pay online (minutes)</label><input id="hold_minutes" name="hold_minutes" type="number" min={5} max={60} defaultValue={a.hold_minutes} className="field !h-10" /><p className="mt-1 text-[12px] text-muted">The slot is held this long, then released if unpaid.</p></div>
            <div><label className="label" htmlFor="reporting_minutes_before">Reporting time (minutes before)</label><input id="reporting_minutes_before" name="reporting_minutes_before" type="number" min={0} max={120} defaultValue={a.reporting_minutes_before ?? ""} className="field !h-10" /><p className="mt-1 text-[12px] text-muted">Empty = not printed.</p></div>
          </div>
          <div className="mt-4 space-y-2 text-sm">
            <label className="flex min-h-10 items-center gap-2"><input type="checkbox" name="pay_at_hospital" defaultChecked={a.pay_at_hospital} className="size-4 accent-[#192273]" />Allow Pay at Hospital (booking confirmed now, fee paid at the visit)</label>
            <label className="flex min-h-10 items-center gap-2"><input type="checkbox" name="collect_gender" defaultChecked={a.collect_gender} className="size-4 accent-[#192273]" />Ask patients for gender (optional field)</label>
          </div>
        </section>

        <section className={card} aria-labelledby="slip-h">
          <h2 id="slip-h" className="font-semibold">Appointment slip and receipt</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="lg:col-span-2"><label className="label" htmlFor="consultation_room">Consultation room (optional)</label><input id="consultation_room" name="consultation_room" maxLength={80} defaultValue={a.consultation_room} className="field !h-10" /></div>
            <div><label className="label" htmlFor="instructions_en">Patient instructions — English (one per line)</label><textarea id="instructions_en" name="instructions_en" rows={5} defaultValue={a.instructions.en.join("\n")} className="field" /></div>
            <div><label className="label" htmlFor="instructions_hi">Patient instructions — Hindi (one per line)</label><textarea id="instructions_hi" name="instructions_hi" rows={5} lang="hi" defaultValue={a.instructions.hi.join("\n")} className="field" /></div>
            <div><label className="label" htmlFor="cancellation_en">Cancellation instructions — English (optional)</label><textarea id="cancellation_en" name="cancellation_en" rows={2} defaultValue={a.cancellation_text.en} className="field" /></div>
            <div><label className="label" htmlFor="cancellation_hi">Cancellation instructions — Hindi (optional)</label><textarea id="cancellation_hi" name="cancellation_hi" rows={2} lang="hi" defaultValue={a.cancellation_text.hi} className="field" /></div>
            <div><label className="label" htmlFor="reschedule_en">Rescheduling instructions — English (optional)</label><textarea id="reschedule_en" name="reschedule_en" rows={2} defaultValue={a.reschedule_text.en} className="field" /></div>
            <div><label className="label" htmlFor="reschedule_hi">Rescheduling instructions — Hindi (optional)</label><textarea id="reschedule_hi" name="reschedule_hi" rows={2} lang="hi" defaultValue={a.reschedule_text.hi} className="field" /></div>
            <div><label className="label" htmlFor="footer_en">Footer note — English (optional)</label><input id="footer_en" name="footer_en" maxLength={200} defaultValue={a.receipt_footer.en} className="field !h-10" /></div>
            <div><label className="label" htmlFor="footer_hi">Footer note — Hindi (optional)</label><input id="footer_hi" name="footer_hi" maxLength={200} lang="hi" defaultValue={a.receipt_footer.hi} className="field !h-10" /></div>
          </div>
          <p className="mt-2 text-[12.5px] text-muted">When the cancellation/rescheduling boxes are empty, the slip prints one line based on the cancellation time above.</p>
        </section>
      </ActionForm>

      <ActionForm action={saveHospitalContactAction} submit="Save contact details" className={card}>
        <h2 className="font-semibold">Hospital contact details</h2>
        <p className="mt-1 text-sm text-body">Shown on the website, the appointment slip and receipts. Change only with the hospital&apos;s confirmation.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="hc-phone">Phone / appointment helpline</label><input id="hc-phone" name="phone" defaultValue={h.phone} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-wa">WhatsApp number</label><input id="hc-wa" name="whatsapp" defaultValue={`+${h.whatsapp}`} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-land">Landline</label><input id="hc-land" name="landline" defaultValue={h.landlineDisplay} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-land2">Landline 2</label><input id="hc-land2" name="landline2" defaultValue={h.landline2Display} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-email">Email</label><input id="hc-email" name="email" type="email" defaultValue={h.email} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-addr">Address (English)</label><input id="hc-addr" name="address" defaultValue={h.addressLine} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-addr-hi">Address (Hindi)</label><input id="hc-addr-hi" name="address_hi" lang="hi" defaultValue={h.addressLineHi} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-lm">Landmark (English)</label><input id="hc-lm" name="landmark" defaultValue={h.landmark} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-lm-hi">Landmark (Hindi)</label><input id="hc-lm-hi" name="landmark_hi" lang="hi" defaultValue={h.landmarkHi} className="field !h-10" /></div>
          <div><label className="label" htmlFor="hc-pin">PIN code</label><input id="hc-pin" name="pincode" defaultValue={h.pincode} inputMode="numeric" maxLength={6} className="field !h-10" /></div>
        </div>
      </ActionForm>
    </div>
  );
}
