"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/server/db";
import { PORTAL_COOKIE, patientFromToken } from "@/lib/server/patient-auth";
import { cancelByPatient, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { nowISO } from "@/lib/time";

async function session() {
  const db = await getDb();
  const p = await patientFromToken(db, (await cookies()).get(PORTAL_COOKIE)?.value);
  if (!p) redirect("/portal/");
  return { db, p };
}

export async function portalLogoutAction() {
  const jar = await cookies();
  const t = jar.get(PORTAL_COOKIE)?.value;
  if (t) { const { db, p } = await session(); await db.prepare("UPDATE patient_sessions SET revoked_at = ? WHERE id = ?").bind(nowISO(), p.sessionId).run(); }
  jar.delete(PORTAL_COOKIE);
  redirect("/portal/");
}

export async function portalCancelAction(reference: string) {
  const { db, p } = await session();
  const s = await loadSettings(db);
  try { await cancelByPatient(db, reference, p.phone, s.booking.cancel_cutoff_minutes); }
  catch (e) { redirect(`/portal/?error=${encodeURIComponent(e instanceof BookingError ? e.message : "Could not cancel")}`); }
  redirect("/portal/?done=cancelled");
}

export async function portalPrefsAction(fd: FormData) {
  const { db, p } = await session();
  const lang = fd.get("lang") === "hi" ? "hi" : "en";
  await db.prepare("UPDATE patients SET notify_sms = ?, notify_whatsapp = ?, notify_email = ?, preferred_language = ?, updated_at = ? WHERE phone = ?")
    .bind(fd.get("sms") === "on" ? 1 : 0, fd.get("whatsapp") === "on" ? 1 : 0, fd.get("email") === "on" ? 1 : 0, lang, nowISO(), p.phone).run();
  redirect("/portal/?done=prefs");
}
