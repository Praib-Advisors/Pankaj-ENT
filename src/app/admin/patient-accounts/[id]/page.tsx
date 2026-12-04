import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getAccount } from "@/lib/server/accounts";
import { appointmentsForAccount } from "@/lib/server/booking";
import { audit } from "@/lib/server/audit";
import { ActionForm } from "@/components/admin/resource-form";
import { accountSessionsAction, correctContactAction, recoveryLinkAction, verifyMobileAction } from "../../account-actions";
import { apptStatusLabel, paymentLabel, statusChip } from "@/lib/appointment-status";
import { fmt12, timeText } from "@/lib/appointments";
import { prettyMobile } from "@/lib/portal";
import { formatINR } from "@/lib/utils";

export const metadata = { title: "Patient account" };

export default async function PatientAccount({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const user = await requireStaff("patients.account_support");
  const { id } = await params; const sp = await searchParams;
  const db = await getDb();
  const a = await getAccount(db, id);
  if (!a) notFound();
  const appts = await appointmentsForAccount(db, id);
  const receipts = (await db.prepare("SELECT r.receipt_number, r.kind, r.amount_paise, r.method, r.issued_at, r.appointment_id, p.reference FROM payment_receipts r JOIN appointments p ON p.id = r.appointment_id WHERE p.account_id = ? ORDER BY r.issued_at DESC LIMIT 50").bind(id).all<{ receipt_number: string; kind: string; amount_paise: number; method: string; issued_at: string; appointment_id: string; reference: string }>()).results;
  await audit(db, { actorUserId: user.id, actorLabel: user.email, action: "account.viewed", entityType: "patient_account", entityId: id, summary: "Viewed by staff" });
  const card = "rounded-xl bg-white p-5 shadow-sm";
  const check = <label className="mt-2 flex items-start gap-2 text-sm"><input type="checkbox" name="verified" className="mt-0.5 size-4 accent-[#192273]" />I have verified this patient&apos;s identity (in person, with ID, or by calling the registered number).</label>;
  const flag = (ok: string | null) => <span className={`ml-2 rounded-full px-2 py-0.5 text-[12px] font-semibold ${ok ? "bg-[#e6f6ec] text-[#0f6b38]" : "bg-[#fff4e0] text-[#8a5300]"}`}>{ok ? "Verified" : "Not verified"}</span>;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/admin/appointments/" className="text-sm text-blue-1 underline">← Appointments</Link>
      {sp.done && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Done.</p>}
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[22px] font-semibold text-navy">{a.full_name}</h1><span className={`rounded-full px-3 py-1 text-sm font-semibold ${a.status === "active" ? "bg-[#e6f6ec] text-[#0f6b38]" : "bg-[#fdeeee] text-[#a3261c]"}`}>{a.status === "active" ? "Active account" : "Disabled"}</span></div>
        <dl className="mt-4 grid grid-cols-[150px_1fr] gap-y-2 text-sm">
          <dt className="text-body">Mobile</dt><dd>{a.phone ? <><span className="font-mono">{prettyMobile(a.phone)}</span>{flag(a.phone_verified_at)}</> : "—"}{a.pending_phone && <span className="mt-1 block text-[#8a5300]">Patient asked to use {prettyMobile(a.pending_phone)} (waiting for verification)</span>}</dd>
          <dt className="text-body">Email</dt><dd className="break-all">{a.email ? <>{a.email}{flag(a.email_verified_at)}</> : "—"}{a.pending_email && <span className="mt-1 block text-[#8a5300]">Waiting for the link: {a.pending_email}</span>}</dd>
          <dt className="text-body">Age / gender</dt><dd>{a.age ?? "—"}{a.gender ? ` / ${a.gender}` : ""}</dd>
          <dt className="text-body">Created</dt><dd>{a.created_at.slice(0, 10)}</dd>
          <dt className="text-body">Last login</dt><dd>{a.last_login_at ? `${a.last_login_at.slice(0, 16).replace("T", " ")} UTC` : "—"}</dd>
        </dl>
        <p className="mt-3 text-[12.5px] text-muted">Passwords are stored only as one-way hashes. Nobody at the hospital can see them.</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card} aria-labelledby="vm-h"><h2 id="vm-h" className="font-semibold">Verify mobile number</h2>
          {a.pending_phone || (a.phone && !a.phone_verified_at) ? (
            <ActionForm action={verifyMobileAction.bind(null, id)} submit="Mark mobile verified" className="mt-2"><p className="text-sm">Number to verify: <strong className="font-mono">{prettyMobile(a.pending_phone ?? a.phone)}</strong>. Verified numbers also bring the patient&apos;s walk-in and phone bookings into the account.</p>{check}</ActionForm>
          ) : <p className="mt-2 text-sm text-body">{a.phone ? "The mobile number is verified." : "No mobile number on this account."}</p>}
        </section>
        <section className={card} aria-labelledby="rc-h"><h2 id="rc-h" className="font-semibold">Account recovery</h2>
          <ActionForm action={recoveryLinkAction.bind(null, id)} submit="Create password recovery link" className="mt-2"><p className="text-sm">Creates a one-time link with which the patient sets a new password, and signs out all devices.</p>{check}</ActionForm>
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={accountSessionsAction.bind(null, id, "signout")}><button className="btn-pill outline !h-10 !text-[13px]">Sign out all devices</button></form>
            <form action={accountSessionsAction.bind(null, id, a.status === "active" ? "disable" : "enable")}><button className="btn-pill !h-10 border border-alert bg-white !text-[13px] text-alert">{a.status === "active" ? "Disable account" : "Enable account"}</button></form>
          </div>
        </section>
      </div>

      <details className={card}><summary className="cursor-pointer font-semibold">Correct contact details</summary>
        <ActionForm action={correctContactAction.bind(null, id)} submit="Save correction" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="cc-n">Full name</label><input id="cc-n" name="full_name" defaultValue={a.full_name} className="field !h-10" required /></div>
            <div><label className="label" htmlFor="cc-p">Mobile</label><input id="cc-p" name="phone" defaultValue={a.phone ?? ""} className="field !h-10" /></div>
            <div><label className="label" htmlFor="cc-e">Email</label><input id="cc-e" name="email" type="email" defaultValue={a.email ?? ""} className="field !h-10" /></div>
          </div>
          <div className="mt-3"><label className="label" htmlFor="cc-r">Reason</label><input id="cc-r" name="reason" maxLength={200} className="field !h-10" /></div>
          {check}
        </ActionForm>
      </details>

      <section className={card} aria-labelledby="ah-h"><h2 id="ah-h" className="font-semibold">Appointments ({appts.length})</h2>
        {appts.length === 0 ? <p className="mt-2 text-sm text-body">None yet.</p> : (
          <ul className="mt-3 divide-y divide-page text-sm">{appts.map((p) => (
            <li key={p.id}><Link href={`/admin/appointments/${p.id}/`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:bg-page/50">
              <span><span className="font-mono text-blue-1">{p.reference}</span> · {p.appointment_date} {p.request_mode === "slot" ? fmt12(p.start_time) : timeText(p)} · {p.doctor_name}</span>
              <span className="flex gap-1.5"><span className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${statusChip(p)}`}>{apptStatusLabel(p)}</span><span className="rounded-full bg-page px-2 py-0.5 text-[12px]">{paymentLabel(p.payment_status)}</span></span>
            </Link></li>))}</ul>)}
      </section>
      <section className={card} aria-labelledby="ph-h"><h2 id="ph-h" className="font-semibold">Payment history</h2>
        {receipts.length === 0 ? <p className="mt-2 text-sm text-body">No receipts yet.</p> : (
          <ul className="mt-3 divide-y divide-page text-sm">{receipts.map((r) => (
            <li key={r.receipt_number}><Link href={`/admin/appointments/${r.appointment_id}/`} className="flex flex-wrap justify-between gap-2 py-2.5 hover:bg-page/50"><span><span className="font-mono">{r.receipt_number}</span> · {r.kind} · {r.method} · {r.reference}</span><span className="font-semibold">{formatINR(r.amount_paise)} · {r.issued_at.slice(0, 10)}</span></Link></li>))}</ul>)}
        <p className="mt-2 text-[12.5px] text-muted">Open an appointment to view or print its slip and receipts.</p>
      </section>
    </div>
  );
}
