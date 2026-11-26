import Link from "next/link";
import { cookies } from "next/headers";
import { getDb } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { PORTAL_COOKIE, patientFromToken } from "@/lib/server/patient-auth";
import { todayIST } from "@/lib/time";
import { Notice } from "@/components/site/blocks";
import { PortalLogin } from "./login-form";
import { portalLogoutAction, portalCancelAction, portalPrefsAction } from "./actions";

type SP = Promise<{ error?: string; done?: string }>;

export default async function Portal({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const db = await getDb();
  const s = await loadSettings(db);
  if (!s.flags.patient_portal) return <Notice tone="warn">The patient portal is currently unavailable. Please use the <Link href="/appointment-status/" className="underline">Appointment Status</Link> page or call {s.hospital.phoneDisplay}.</Notice>;
  const p = await patientFromToken(db, (await cookies()).get(PORTAL_COOKIE)?.value);
  if (!p) return <PortalLogin />;
  const appts = (await db.prepare("SELECT a.reference, a.status, a.appointment_date, a.start_time, a.session, d.full_name AS doctor FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.patient_phone = ? ORDER BY a.appointment_date DESC LIMIT 50").bind(p.phone).all<{ reference: string; status: string; appointment_date: string; start_time: string; session: string; doctor: string }>()).results;
  const prefs = await db.prepare("SELECT notify_sms, notify_whatsapp, notify_email, preferred_language, full_name FROM patients WHERE phone = ? ORDER BY updated_at DESC LIMIT 1").bind(p.phone).first<{ notify_sms: number; notify_whatsapp: number; notify_email: number; preferred_language: string; full_name: string }>();
  const today = todayIST();
  const upcoming = appts.filter((a) => a.appointment_date >= today && !["cancelled", "completed", "no_show"].includes(a.status));
  const past = appts.filter((a) => !upcoming.includes(a));
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-[26px] font-semibold text-navy">Hello{prefs ? `, ${prefs.full_name.split(" ")[0]}` : ""}</h1><p className="text-sm text-body">Signed in with {p.phone.slice(0, 5)}•••••{p.phone.slice(-2)}</p></div><form action={portalLogoutAction}><button className="btn-pill outline !h-10">Sign out</button></form></div>
      {sp.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{sp.error}</p>}
      {sp.done && <p role="status" className="rounded-lg bg-teal/10 p-3 text-sm text-teal-strong">Done.</p>}
      <section className="card p-6" aria-labelledby="up-h"><h2 id="up-h" className="text-lg font-semibold">Upcoming appointments</h2>
        {upcoming.length === 0 ? <p className="mt-3 text-sm">No upcoming appointments. <Link href="/book-appointment/" className="text-blue-1 underline">Request one</Link>.</p> : (
          <ul className="mt-4 divide-y divide-page">{upcoming.map((a) => (
            <li key={a.reference} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-mono font-semibold text-navy">{a.reference}</p><p>{a.doctor} · {a.appointment_date} · <span className="capitalize">{a.session}</span></p><p className="capitalize text-body">{a.status.replace(/_/g, " ")}</p></div>
              <div className="flex gap-2"><Link href={`/appointment-status/?reference=${a.reference}`} className="btn-pill outline !h-9 !text-[13px]">Reschedule</Link><form action={portalCancelAction.bind(null, a.reference)}><button className="btn-pill !h-9 border border-alert bg-white !text-[13px] text-alert hover:bg-alert hover:text-white">Cancel</button></form></div></li>))}</ul>)}
      </section>
      <section className="card p-6" aria-labelledby="past-h"><h2 id="past-h" className="text-lg font-semibold">History</h2><ul className="mt-3 divide-y divide-page text-sm">{past.map((a) => <li key={a.reference} className="flex justify-between py-2"><span className="font-mono">{a.reference}</span><span>{a.appointment_date} · {a.doctor}</span><span className="capitalize">{a.status.replace(/_/g, " ")}</span></li>)}{past.length === 0 && <li className="py-2 text-body">Nothing yet.</li>}</ul></section>
      <form action={portalPrefsAction} className="card p-6"><h2 className="text-lg font-semibold">Notification preferences</h2>
        <div className="mt-3 flex flex-wrap gap-5 text-sm">{[["sms", "SMS", prefs?.notify_sms], ["whatsapp", "WhatsApp (only if enabled by the hospital)", prefs?.notify_whatsapp], ["email", "Email", prefs?.notify_email]].map(([n, l, v]) => <label key={n as string} className="flex items-center gap-2"><input type="checkbox" name={n as string} defaultChecked={v === 1} className="size-4 accent-[#192273]" />{l as string}</label>)}
          <label className="flex items-center gap-2">Language <select name="lang" defaultValue={prefs?.preferred_language ?? "en"} className="field !h-9 !w-auto"><option value="en">English</option><option value="hi">हिन्दी</option></select></label></div>
        <button className="btn-pill primary mt-4 !h-10">Save preferences</button></form>
      <Notice>Reports: online report access is not available. Reports are shared by the hospital team; access through the portal will be offered only via an approved, secure report-management workflow.</Notice>
    </div>
  );
}
