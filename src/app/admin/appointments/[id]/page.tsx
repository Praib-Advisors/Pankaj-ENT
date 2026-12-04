import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getAppointmentById, TRANSITIONS, type AppointmentStatus } from "@/lib/server/booking";
import { audit } from "@/lib/server/audit";
import { ActionForm } from "@/components/admin/resource-form";
import { setAppointmentStatusAction, rescheduleAppointmentAction, addNoteAction, checkInAction, tokenAction } from "../../actions";
import { todayIST } from "@/lib/time";
import { formatINR } from "@/lib/utils";
import { WINDOWS, WINDOW_LABEL, timeText, whatsappUrl } from "@/lib/appointments";
import { statusName } from "@/lib/appointment-status";

export const metadata = { title: "Appointment" };
type P = { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> };

const LABEL: Record<string, string> = { pending_confirmation: "Mark pending confirmation", confirmed: "Confirm", checked_in: "Check in", in_consultation: "Start consultation", completed: "Mark completed", cancelled: "Cancel", rescheduled: "Reschedule", no_show: "Mark no-show" };

export default async function AppointmentDetail({ params, searchParams }: P) {
  const user = await requireStaff("appointments.view_all", "appointments.view_own");
  const { id } = await params; const sp = await searchParams;
  const db = await getDb();
  const a = await getAppointmentById(db, id);
  if (!a) notFound();
  if (!user.permissions.has("appointments.view_all") && a.doctor_id !== user.doctorId) notFound(); // no cross-doctor access (IDOR guard)
  const extra = await db.prepare("SELECT internal_notes, cancel_reason, source, visit_type, created_at, updated_at, patient_message, consent_at, entry_point FROM appointments WHERE id = ?").bind(id).first<{ internal_notes: string | null; cancel_reason: string | null; source: string; created_at: string; updated_at: string; patient_message: string | null; consent_at: string | null; entry_point: string | null }>();
  const doctors = (await db.prepare("SELECT id, full_name FROM doctors WHERE status = 'active' ORDER BY sort_order").all<{ id: string; full_name: string }>()).results;
  const history = (await db.prepare("SELECT from_status, to_status, actor, note, created_at FROM appointment_status_history WHERE appointment_id = ? ORDER BY created_at, rowid").bind(id).all<{ from_status: string | null; to_status: string; actor: string; note: string | null; created_at: string }>()).results;
  const token = await db.prepare("SELECT token_number, status FROM opd_tokens WHERE appointment_id = ?").bind(id).first<{ token_number: number; status: string }>();
  const manage = user.permissions.has("appointments.manage");
  const opd = user.permissions.has("opd.manage");
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "appointment.viewed", entityType: "appointments", entityId: id, summary: a.reference });
  const next = TRANSITIONS[a.status].filter((s) => s !== "rescheduled" && s !== "checked_in" && s !== "in_consultation");
  const canCheckIn = (manage || opd) && !token && TRANSITIONS[a.status].includes("checked_in") && a.appointment_date === todayIST();

  const main = next.filter((s) => s === "confirmed" || s === "cancelled");
  const extraActions = next.filter((s) => s !== "confirmed" && s !== "cancelled");
  const canMove = TRANSITIONS[a.status].includes("rescheduled");
  const statusForm = (to: AppointmentStatus) => (
    <ActionForm key={to} action={setAppointmentStatusAction.bind(null, id, to)} submit={LABEL[to] ?? to} className="rounded-lg border border-lavender p-3">
      {(to === "cancelled" || to === "no_show") && <><label className="label" htmlFor={`n-${to}`}>Reason / note</label><input id={`n-${to}`} name="note" className="field !h-10" maxLength={300} /></>}
      {to === "confirmed" && <><label className="label" htmlFor="confirmed-time">Confirmed time agreed with the patient (optional)</label><input id="confirmed-time" name="time" type="time" className="field !h-10" /></>}
    </ActionForm>
  );
  const fold = "cursor-pointer text-sm font-medium text-navy";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/admin/appointments/" className="text-sm text-blue-1 underline">← All appointments</Link>
      {sp.done && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Updated.</p>}
      {sp.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{sp.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-6 shadow-sm">
        <div><p className="font-mono text-[24px] font-bold text-navy">{a.reference}</p><p className="text-sm text-body">Requested {extra?.created_at.slice(0, 16).replace("T", " ")} UTC via {extra?.source}</p></div>
        <span className="rounded-full bg-navy px-4 py-1.5 text-sm font-semibold text-white">{statusName(a.status)}</span>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="d-h"><h2 id="d-h" className="font-semibold">Details</h2>
          <dl className="mt-4 grid grid-cols-[130px_1fr] gap-y-2 text-sm">
            <dt className="text-body">Patient</dt><dd className="font-medium">{a.patient_name}</dd>
            <dt className="text-body">Age</dt><dd>{a.patient_age ?? "—"}</dd>
            <dt className="text-body">Mobile</dt><dd className="font-mono">{user.permissions.has("appointments.view_all") ? a.patient_phone : "Restricted"}</dd>
            <dt className="text-body">Speciality</dt><dd>{a.treatment_name ?? a.speciality_name ?? "General ENT Consultation"}</dd>
            <dt className="text-body">Doctor</dt><dd>{a.doctor_name}{a.any_doctor === 1 && <span className="text-body"> (patient chose any available doctor)</span>}</dd>
            <dt className="text-body">Date</dt><dd>{a.appointment_date}</dd>
            <dt className="text-body">Time</dt><dd>{timeText(a)}</dd>
            <dt className="text-body">Visit type</dt><dd className="capitalize">{a.visit_type.replace("_", " ")}</dd>
            {extra?.patient_message && <><dt className="text-body">Patient message</dt><dd className="whitespace-pre-wrap break-words">{extra.patient_message}</dd></>}
            {token && <><dt className="text-body">OPD token</dt><dd className="font-semibold text-teal-strong">#{token.token_number} ({token.status.replace("_", " ")})</dd></>}
            {extra?.cancel_reason && <><dt className="text-body">Cancel reason</dt><dd>{extra.cancel_reason}</dd></>}
          </dl>
          <details className="mt-4"><summary className={fold}>More details</summary>
            <dl className="mt-3 grid grid-cols-[130px_1fr] gap-y-2 text-sm">
              <dt className="text-body">Department</dt><dd>{a.speciality_name ?? "—"}</dd>
              <dt className="text-body">Fee</dt><dd>{formatINR(a.fee_paise) ?? "Not set"} <span className="text-body">({a.payment_status.replace(/_/g, " ")})</span></dd>
              <dt className="text-body">Booked from</dt><dd className="break-all">{extra?.entry_point ?? "—"}</dd>
              <dt className="text-body">Consent given</dt><dd>{extra?.consent_at ? `${extra.consent_at.slice(0, 16).replace("T", " ")} UTC` : "—"}</dd>
              <dt className="text-body">Last updated</dt><dd>{extra?.updated_at.slice(0, 16).replace("T", " ")} UTC</dd>
            </dl>
          </details>
          {user.permissions.has("appointments.view_all") && (
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`tel:${a.patient_phone}`} className="btn-pill primary !h-11">Call patient</a>
              <a href={whatsappUrl(a.patient_phone, `Pankaj ENT Hospital: regarding your appointment request ${a.reference}.`)} target="_blank" rel="noopener noreferrer" className="btn-pill !h-11 bg-[#0f7a41] text-white">Open WhatsApp</a>
            </div>
          )}
        </section>
        <section className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby="a-h"><h2 id="a-h" className="font-semibold">Actions</h2>
          {manage ? (
            <div className="mt-4 space-y-4">
              {main.map((to) => statusForm(to))}
              {canCheckIn && <form action={checkInAction.bind(null, id)}><button className="btn-pill teal">Check in & issue OPD token</button></form>}
              {(extraActions.length > 0 || canMove) && (
                <details><summary className={fold}>Reschedule and other actions</summary>
                  <div className="mt-3 space-y-4">
                    {canMove && (
                      <ActionForm action={rescheduleAppointmentAction.bind(null, id)} submit="Reschedule" className="rounded-lg border border-lavender p-3">
                        <p className="mb-2 text-sm font-medium">Move to another date, time or doctor</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div><label className="label" htmlFor="rs-d">Date</label><input id="rs-d" name="date" type="date" className="field !h-10" min={todayIST()} required /></div>
                          <div><label className="label" htmlFor="rs-doc">Doctor</label><select id="rs-doc" name="doctor" defaultValue={a.doctor_id} className="field !h-10">{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></div>
                          <div><label className="label" htmlFor="rs-w">Time window</label><select id="rs-w" name="window" defaultValue={a.preferred_window ?? ""} className="field !h-10"><option value="">Use a schedule slot instead</option>{WINDOWS.map((w) => <option key={w} value={w}>{WINDOW_LABEL[w].en}</option>)}</select></div>
                          <div><label className="label" htmlFor="rs-s">Slot start time</label><input id="rs-s" name="start" type="time" className="field !h-10" /></div>
                        </div>
                        <p className="mt-2 text-[12.5px] text-muted">Pick a time window, or choose &quot;Use a schedule slot instead&quot; and enter the slot start time.</p>
                      </ActionForm>
                    )}
                    {extraActions.map((to) => statusForm(to))}
                  </div>
                </details>
              )}
              {next.length === 0 && !canCheckIn && <p className="text-sm text-body">No further actions for this status.</p>}
            </div>
          ) : <p className="mt-4 text-sm text-body">You can view this appointment but not change its status.</p>}
          {opd && token && token.status !== "completed" && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-lavender pt-4">
              {token.status === "waiting" && <form action={tokenAction.bind(null, id, "in_consultation")}><button className="btn-pill primary !h-10">Call in (start consultation)</button></form>}
              {["waiting", "in_consultation"].includes(token.status) && <form action={tokenAction.bind(null, id, "completed")}><button className="btn-pill teal !h-10">Complete consultation</button></form>}
            </div>
          )}
        </section>
      </div>
      <details className="rounded-xl bg-white p-6 shadow-sm" open={Boolean(extra?.internal_notes)}>
        <summary className="cursor-pointer font-semibold">Notes and history</summary>
        {user.permissions.has("appointments.notes") && (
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
