import Link from "next/link";
import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getAppointmentById, getDayAvailability, isAwaitingPayment, TRANSITIONS, type AppointmentStatus } from "@/lib/server/booking";
import { audit } from "@/lib/server/audit";
import { ActionForm } from "@/components/admin/resource-form";
import { setAppointmentStatusAction, rescheduleAppointmentAction, addNoteAction, checkInAction, tokenAction } from "../../actions";
import { recordPaymentAction, refundAction } from "../../booking-actions";
import { todayIST } from "@/lib/time";
import { formatINR } from "@/lib/utils";
import { WINDOWS, WINDOW_LABEL, fmt12, timeText, whatsappUrl } from "@/lib/appointments";
import { apptStatusLabel, statusChip, statusName, paymentLabel, paymentChip, methodLabel } from "@/lib/appointment-status";
import { loadSettings } from "@/lib/server/settings";
import { staffRules } from "@/lib/server/booking-config";
import { buildReceiptDocs, buildSlipDoc } from "@/lib/server/documents";
import { hasPendingRefund, receiptsFor, refundsFor } from "@/lib/server/receipts";
import { sessionSecret } from "@/lib/server/context";
import { siteUrl } from "@/lib/seo";
import { ReceiptActions, SlipActions } from "@/components/documents/slip-view";
import { linkAppointmentToAccountAction, unlinkAppointmentAction } from "../../account-actions";
import { getAccount } from "@/lib/server/accounts";
import { prettyMobile } from "@/lib/portal";

export const metadata = { title: "Appointment" };
type P = { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string; rs?: string; rsdoc?: string }> };

const LABEL: Record<string, string> = { pending_confirmation: "Mark pending confirmation", confirmed: "Confirm", checked_in: "Check in", in_consultation: "Start consultation", completed: "Mark completed", cancelled: "Cancel appointment", rescheduled: "Reschedule", no_show: "Mark no show" };
const DONE: Record<string, string> = { linked: "Appointment linked to the patient account.", unlinked: "Appointment removed from the patient account.", created: "Appointment booked and confirmed.", paid: "Payment recorded and receipt issued.", refund: "Refund recorded.", "1": "Updated." };

export default async function AppointmentDetail({ params, searchParams }: P) {
  const user = await requireStaff("appointments.view_all", "appointments.view_own");
  const { id } = await params; const sp = await searchParams;
  const db = await getDb();
  const a = await getAppointmentById(db, id);
  if (!a) notFound();
  if (!user.permissions.has("appointments.view_all") && a.doctor_id !== user.doctorId) notFound(); // no cross-doctor access (IDOR guard)
  const s = await loadSettings(db);
  const extra = await db.prepare("SELECT internal_notes, source, created_at, updated_at, patient_message, consent_at, entry_point FROM appointments WHERE id = ?").bind(id).first<{ internal_notes: string | null; source: string; created_at: string; updated_at: string; patient_message: string | null; consent_at: string | null; entry_point: string | null }>();
  const doctors = (await db.prepare("SELECT id, full_name FROM doctors WHERE status = 'active' ORDER BY sort_order").all<{ id: string; full_name: string }>()).results;
  const history = (await db.prepare("SELECT from_status, to_status, actor, note, created_at FROM appointment_status_history WHERE appointment_id = ? ORDER BY created_at, rowid").bind(id).all<{ from_status: string | null; to_status: string; actor: string; note: string | null; created_at: string }>()).results;
  const token = await db.prepare("SELECT token_number, status FROM opd_tokens WHERE appointment_id = ?").bind(id).first<{ token_number: number; status: string }>();
  const [receipts, refunds, refundPending] = await Promise.all([receiptsFor(db, id), refundsFor(db, id), hasPendingRefund(db, id)]);
  const has = (p: Parameters<typeof user.permissions.has>[0]) => user.permissions.has(p);
  const manage = has("appointments.manage"); const opd = has("opd.manage"); const seePhone = has("appointments.view_all");
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "appointment.viewed", entityType: "appointments", entityId: id, summary: a.reference });

  // Documents (staff reprints never create new receipt numbers: receipts are read, not issued, here).
  const base = await siteUrl(); const secret = await sessionSecret();
  const [slipEn, slipHi, recEn] = seePhone ? await Promise.all([
    buildSlipDoc(db, a, s, { siteUrl: base, secret, lang: "en" }), buildSlipDoc(db, a, s, { siteUrl: base, secret, lang: "hi" }), buildReceiptDocs(db, a, s, { siteUrl: base, secret, lang: "en" }),
  ]) : [null, null, []];
  const recHi = seePhone ? await buildReceiptDocs(db, a, s, { siteUrl: base, secret, lang: "hi" }) : [];

  const account = a.account_id ? await getAccount(db, a.account_id) : null;
  const awaiting = isAwaitingPayment(a);
  const next = TRANSITIONS[a.status].filter((t) => t !== "rescheduled" && t !== "checked_in" && t !== "in_consultation" && t !== "pending_confirmation" && !(awaiting && t === "confirmed"));
  const canCheckIn = (manage || opd) && !token && TRANSITIONS[a.status].includes("checked_in") && a.appointment_date === todayIST();
  const recovering = a.status === "cancelled" && a.attention === "paid_after_expiry";
  const canMove = (TRANSITIONS[a.status].includes("rescheduled") && !awaiting) || recovering;
  const rsDoctor = sp.rsdoc && doctors.some((d) => d.id === sp.rsdoc) ? sp.rsdoc : a.doctor_id;
  const rsDate = sp.rs && /^\d{4}-\d{2}-\d{2}$/.test(sp.rs) ? sp.rs : "";
  const rsDay = canMove && rsDate ? await getDayAvailability(db, rsDoctor, rsDate, staffRules(s)) : null;
  const statusForm = (to: AppointmentStatus) => (
    <ActionForm key={to} action={setAppointmentStatusAction.bind(null, id, to)} submit={LABEL[to] ?? to} className="rounded-lg border border-lavender p-3">
      {(to === "cancelled" || to === "no_show") && <><label className="label" htmlFor={`n-${to}`}>Reason / note{to === "cancelled" ? " (shared with the patient on the status page)" : ""}</label><input id={`n-${to}`} name="note" className="field !h-10" maxLength={300} /></>}
      {to === "confirmed" && a.request_mode === "preference" && <><label className="label" htmlFor="confirmed-time">Time agreed with the patient (optional)</label><input id="confirmed-time" name="time" type="time" className="field !h-10" /></>}
    </ActionForm>
  );
  const fold = "cursor-pointer text-sm font-medium text-navy";
  const paidReceipt = receipts.find((r) => r.kind === "payment");
  const refundable = paidReceipt ? paidReceipt.amount_paise - refunds.filter((f) => f.status !== "failed").reduce((n, f) => n + f.amount_paise, 0) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/appointments/" className="text-sm text-blue-1 underline">← All appointments</Link>
      {sp.done && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">{DONE[sp.done] ?? "Updated."}</p>}
      {sp.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{sp.error}</p>}
      {a.attention && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-[#f1c7c2] bg-[#fff6f5] p-3 text-sm text-[#7d1d16]"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {a.attention === "paid_after_expiry" ? "The online payment arrived after the held slot was released and the time had been taken. Reschedule the patient below (this restores the booking) or issue a refund." : a.attention === "duplicate_payment" ? "A second online payment was received for this appointment. Refund one of them." : a.attention}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-6 shadow-sm">
        <div><p className="font-mono text-[24px] font-bold text-navy">{a.reference}</p><p className="text-sm text-body">Booked {extra?.created_at.slice(0, 16).replace("T", " ")} UTC · {extra?.source === "web" ? "online by patient" : extra?.source === "reception" ? "walk-in at reception" : extra?.source === "phone" ? "by telephone" : extra?.source}</p></div>
        <div className="flex flex-wrap gap-2">
          <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${statusChip(a)}`}>{apptStatusLabel(a)}</span>
          <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${paymentChip(a.payment_status)}`}>{methodLabel(a.payment_method)} · {paymentLabel(a.payment_status, refundPending)}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="d-h"><h2 id="d-h" className="font-semibold">Details</h2>
          <dl className="mt-4 grid grid-cols-[140px_1fr] gap-y-2 text-sm">
            <dt className="text-body">Patient</dt><dd className="font-medium">{a.patient_name}</dd>
            <dt className="text-body">Age / gender</dt><dd>{a.patient_age ?? "—"}{a.patient_gender ? ` / ${a.patient_gender}` : ""}</dd>
            <dt className="text-body">Mobile</dt><dd className="font-mono">{seePhone ? a.patient_phone : "Restricted"}</dd>
            {seePhone && a.patient_email && <><dt className="text-body">Email</dt><dd className="break-all">{a.patient_email}</dd></>}
            <dt className="text-body">Doctor</dt><dd>{a.doctor_name}{a.any_doctor === 1 && <span className="text-body"> (patient chose any available doctor)</span>}</dd>
            <dt className="text-body">Consultation</dt><dd>{a.treatment_name ?? a.speciality_name ?? "General ENT Consultation"} · {a.visit_type === "follow_up" ? "Follow-up" : "New patient"}</dd>
            <dt className="text-body">Date</dt><dd className="font-medium">{a.appointment_date}</dd>
            <dt className="text-body">Time</dt><dd className="font-medium">{a.request_mode === "slot" ? `${fmt12(a.start_time)}${a.end_time ? ` – ${fmt12(a.end_time)}` : ""}` : timeText(a)}</dd>
            <dt className="text-body">Fee</dt><dd>{formatINR(a.fee_paise) ?? "Not set"}</dd>
            <dt className="text-body">Payment</dt><dd>{methodLabel(a.payment_method)} · {paymentLabel(a.payment_status, refundPending)}{awaiting && a.hold_expires_at && <span className="block text-[12.5px] text-[#8a5300]">Slot held until {new Date(new Date(a.hold_expires_at).getTime() + 330 * 60000).toISOString().slice(11, 16)} IST</span>}</dd>
            {extra?.patient_message && <><dt className="text-body">Patient message</dt><dd className="whitespace-pre-wrap break-words">{extra.patient_message}</dd></>}
            {token && <><dt className="text-body">OPD token</dt><dd className="font-semibold text-teal-strong">#{token.token_number} ({token.status.replace("_", " ")})</dd></>}
            {a.cancel_reason && <><dt className="text-body">Cancel reason</dt><dd>{a.cancel_reason === "reservation_expired" ? "Online payment not completed in time" : a.cancel_reason}</dd></>}
          </dl>
          <details className="mt-4"><summary className={fold}>More details</summary>
            <dl className="mt-3 grid grid-cols-[140px_1fr] gap-y-2 text-sm">
              <dt className="text-body">Booked from</dt><dd className="break-all">{extra?.entry_point ?? "—"}</dd>
              <dt className="text-body">Consent given</dt><dd>{extra?.consent_at ? `${extra.consent_at.slice(0, 16).replace("T", " ")} UTC` : "—"}</dd>
              <dt className="text-body">Last updated</dt><dd>{extra?.updated_at.slice(0, 16).replace("T", " ")} UTC</dd>
            </dl>
          </details>
          {seePhone && (
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`tel:${a.patient_phone}`} className="btn-pill primary !h-11">Call patient</a>
              <a href={whatsappUrl(a.patient_phone, `Pankaj ENT Hospital: regarding your appointment ${a.reference} on ${a.appointment_date}.`)} target="_blank" rel="noopener noreferrer" className="btn-pill !h-11 bg-[#0f7a41] text-white">WhatsApp patient</a>
            </div>
          )}
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="a-h"><h2 id="a-h" className="font-semibold">Actions</h2>
          {manage ? (
            <div className="mt-4 space-y-4">
              {canCheckIn && <form action={checkInAction.bind(null, id)}><button className="btn-pill teal">Check in & issue OPD token</button></form>}
              {next.includes("completed") && statusForm("completed")}
              {next.includes("confirmed") && statusForm("confirmed")}
              {canMove && (
                <div className="rounded-lg border border-lavender p-3" id="reschedule">
                  <p className="mb-2 text-sm font-medium">{recovering ? "Restore with a new time" : "Reschedule"}</p>
                  <form method="get" action="#reschedule" className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <div><label className="label" htmlFor="rs">Date</label><input id="rs" name="rs" type="date" defaultValue={rsDate} min={todayIST()} className="field !h-10" required /></div>
                    <div><label className="label" htmlFor="rsdoc">Doctor</label><select id="rsdoc" name="rsdoc" defaultValue={rsDoctor} className="field !h-10">{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>
                    <button className="btn-pill outline !h-10">Show times</button>
                  </form>
                  {rsDay && (
                    <ActionForm action={rescheduleAppointmentAction.bind(null, id)} submit="Move appointment" className="mt-3">
                      <input type="hidden" name="date" value={rsDate} /><input type="hidden" name="doctor" value={rsDoctor} />
                      {rsDay.slots.length ? (
                        <fieldset><legend className="label">Available times on {rsDate}</legend>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{rsDay.slots.map((sl) => (
                            <label key={sl.start} className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-sm ${sl.remaining > 0 ? "border-lavender-2" : "border-dashed text-muted line-through"}`}>
                              <input type="radio" name="start" value={sl.start} disabled={sl.remaining <= 0} required={a.request_mode === "slot"} className="accent-[#192273]" />{fmt12(sl.start)}</label>))}</div>
                        </fieldset>
                      ) : <p className="text-sm text-body">No working hours on this date{rsDay.state === "holiday" ? " (hospital holiday)" : rsDay.state === "leave" ? " (doctor on leave)" : ""}. Choose another date, or add custom hours under Doctor Availability.</p>}
                      {a.request_mode === "preference" && <div className="mt-2"><label className="label" htmlFor="rs-w">…or a preferred time window</label><select id="rs-w" name="window" defaultValue="" className="field !h-10"><option value="">—</option>{WINDOWS.map((w) => <option key={w} value={w}>{WINDOW_LABEL[w].en}</option>)}</select></div>}
                    </ActionForm>
                  )}
                </div>
              )}
              {(next.includes("cancelled") || next.includes("no_show")) && (
                <details><summary className={fold}>Cancel or mark no show</summary>
                  <div className="mt-3 space-y-3">{next.includes("no_show") && statusForm("no_show")}{next.includes("cancelled") && statusForm("cancelled")}</div>
                </details>
              )}
              {next.length === 0 && !canCheckIn && !canMove && <p className="text-sm text-body">No further actions for this status.</p>}
            </div>
          ) : <p className="mt-4 text-sm text-body">You can view this appointment but not change it.</p>}
          {opd && token && token.status !== "completed" && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-lavender pt-4">
              {token.status === "waiting" && <form action={tokenAction.bind(null, id, "in_consultation")}><button className="btn-pill primary !h-10">Call in (start consultation)</button></form>}
              {["waiting", "in_consultation"].includes(token.status) && <form action={tokenAction.bind(null, id, "completed")}><button className="btn-pill teal !h-10">Complete consultation</button></form>}
            </div>
          )}
        </section>
      </div>

      {has("patients.account_support") && (
        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="pa-h">
          <h2 id="pa-h" className="font-semibold">Patient account</h2>
          {account ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p><strong>{account.full_name}</strong> · {account.phone ? `${prettyMobile(account.phone)} (${account.phone_verified_at ? "verified" : "not verified"})` : "no mobile"}{account.email ? ` · ${account.email} (${account.email_verified_at ? "verified" : "not verified"})` : ""}{account.pending_phone ? " · mobile verification requested" : ""}</p>
              <span className="flex flex-wrap gap-2">
                <Link href={`/admin/patient-accounts/${account.id}/`} className="btn-pill primary !h-10 !text-[13px]">Account, history & recovery</Link>
                <form action={unlinkAppointmentAction.bind(null, id, account.id)}><button className="btn-pill outline !h-10 !text-[13px]">Remove from account</button></form>
              </span>
            </div>
          ) : (
            <details className="mt-2"><summary className={fold}>This booking is not linked to an online account — link it</summary>
              <ActionForm action={linkAppointmentToAccountAction.bind(null, id)} submit="Link to account" className="mt-3">
                <label className="label" htmlFor="la">Mobile number or email of the patient&apos;s account</label><input id="la" name="identifier" className="field !h-10 max-w-sm" required />
                <label className="mt-2 flex items-start gap-2 text-sm"><input type="checkbox" name="verified" className="mt-0.5 size-4 accent-[#192273]" />I have verified that this booking belongs to this patient.</label>
              </ActionForm>
            </details>
          )}
        </section>
      )}

      {seePhone && (
        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="p-h">
          <h2 id="p-h" className="font-semibold">Payment</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div className="space-y-3 text-sm">
              <p>Consultation fee: <strong>{formatINR(a.fee_paise) ?? "not set"}</strong> · Status: <span className={`rounded-full px-2 py-0.5 font-semibold ${paymentChip(a.payment_status)}`}>{paymentLabel(a.payment_status, refundPending)}</span></p>
              {receipts.length === 0 ? <p className="text-body">No receipt yet.</p> : (
                <ul className="space-y-3">{receipts.map((r, i) => (
                  <li key={r.id} className="rounded-lg border border-lavender p-3">
                    <p><span className="font-mono font-semibold text-navy">{r.receipt_number}</span> · {r.kind === "refund" ? "Refund" : "Payment"} · <strong>{formatINR(r.amount_paise)}</strong> · {r.method === "online" ? `Online${r.provider_method ? ` (${r.provider_method})` : ""}` : r.method.toUpperCase()}</p>
                    <p className="text-[12.5px] text-body">{r.issued_at.slice(0, 16).replace("T", " ")} UTC{r.provider_payment_id ? ` · Razorpay ${r.provider_payment_id}` : ""}{r.transaction_ref && r.transaction_ref !== r.provider_payment_id ? ` · Ref ${r.transaction_ref}` : ""}{r.recorded_by_name ? ` · by ${r.recorded_by_name}` : ""}</p>
                    <div className="mt-2 flex flex-wrap gap-3">{recEn[i] && <ReceiptActions doc={recEn[i]!} />}{recHi[i] && <ReceiptActions doc={recHi[i]!} />}</div>
                  </li>))}</ul>
              )}
              {refunds.some((f) => f.status === "pending") && <p className="rounded-lg bg-[#fff4e0] p-2 text-[13px] text-[#7a4a00]">A refund is pending with Razorpay. The refund receipt is issued automatically when Razorpay confirms it.</p>}
            </div>
            <div className="space-y-4">
              {has("payments.record") && a.payment_status !== "paid" && !["refunded", "partially_refunded"].includes(a.payment_status) && !["cancelled", "no_show"].includes(a.status) && (
                <ActionForm action={recordPaymentAction.bind(null, id)} submit="Mark payment received" className="rounded-lg border border-lavender p-3">
                  <p className="mb-2 text-sm font-medium">Fee received at the hospital</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className="label" htmlFor="pm">Paid by</label><select id="pm" name="method" className="field !h-10" required defaultValue=""><option value="" disabled>Choose</option><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option></select></div>
                    <div><label className="label" htmlFor="pt">Transaction / UPI reference (optional)</label><input id="pt" name="txn" maxLength={60} className="field !h-10" /></div>
                    {!a.fee_paise && <div><label className="label" htmlFor="pa">Amount received (₹)</label><input id="pa" name="amount" type="number" min="1" step="1" required className="field !h-10" /></div>}
                  </div>
                  <p className="mt-2 text-[12.5px] text-muted">{a.fee_paise ? `Amount: ${formatINR(a.fee_paise)} (the fee recorded at booking).` : "No fee was recorded at booking; enter the amount received."} A receipt with the next receipt number is issued.</p>
                </ActionForm>
              )}
              {has("payments.refund") && paidReceipt && refundable > 0 && (
                <details className="rounded-lg border border-lavender p-3"><summary className={fold}>Issue a refund</summary>
                  <ActionForm action={refundAction.bind(null, id)} submit="Issue refund" className="mt-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className="label" htmlFor="ra">Amount (₹)</label><input id="ra" name="amount" type="number" min="1" step="0.01" max={refundable / 100} defaultValue={refundable / 100} required className="field !h-10" /></div>
                      {paidReceipt.method !== "online" && <div><label className="label" htmlFor="rm">Refunded by</label><select id="rm" name="method" className="field !h-10" defaultValue={paidReceipt.method}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option></select></div>}
                      <div className="sm:col-span-2"><label className="label" htmlFor="rr">Reason (as per the hospital&apos;s refund policy)</label><input id="rr" name="reason" maxLength={200} required className="field !h-10" /></div>
                    </div>
                    <p className="mt-2 text-[12.5px] text-muted">{paidReceipt.method === "online" ? "Sent to Razorpay; the original receipt is kept and a refund receipt is added when Razorpay confirms." : "Refunded at the counter now; a refund receipt is added. The original receipt is kept."}</p>
                  </ActionForm>
                </details>
              )}
            </div>
          </div>
        </section>
      )}

      {slipEn && slipHi && (
        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="s-h">
          <h2 id="s-h" className="font-semibold">Appointment slip</h2>
          <p className="mt-1 text-sm text-body">Download or print the official slip. Reprints show the current status and payment; they never create new receipt numbers.</p>
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <div><p className="mb-2 text-sm font-medium">English</p><SlipActions doc={slipEn} whatsappNumber={a.patient_phone} /></div>
            <div><p className="mb-2 text-sm font-medium">हिन्दी</p><SlipActions doc={slipHi} whatsappNumber={a.patient_phone} /></div>
          </div>
        </section>
      )}

      <details className="rounded-xl bg-white p-6 shadow-sm" open={Boolean(extra?.internal_notes)}>
        <summary className="cursor-pointer font-semibold">Notes and history</summary>
        {has("appointments.notes") && (
          <section className="mt-5" aria-labelledby="n-h"><h2 id="n-h" className="text-sm font-semibold">Internal notes</h2>
            {extra?.internal_notes ? <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-page p-3 text-sm">{extra.internal_notes}</pre> : <p className="mt-3 text-sm text-body">No notes yet.</p>}
            <ActionForm action={addNoteAction.bind(null, id)} submit="Add note" className="mt-4" resetOnSuccess><label className="label" htmlFor="note">New note (do not record clinical details)</label><textarea id="note" name="note" rows={2} maxLength={500} className="field" /></ActionForm>
          </section>
        )}
        <section className="mt-6" aria-labelledby="h-h"><h2 id="h-h" className="text-sm font-semibold">Appointment history</h2>
          <ol className="mt-3 space-y-3 border-l-2 border-lavender pl-4 text-sm">{history.map((h, i) => <li key={i}><p><strong>{statusName(h.to_status)}</strong> <span className="text-body">by {h.actor}</span></p><p className="text-[12px] text-muted">{h.created_at.slice(0, 16).replace("T", " ")} UTC{h.note ? ` · ${h.note}` : ""}</p></li>)}</ol>
        </section>
      </details>
    </div>
  );
}
