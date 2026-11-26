"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/server/db";
import { PORTAL_COOKIE, patientFromToken } from "@/lib/server/patient-auth";
import { cancelByPatient, BookingError } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { nowISO } from "@/lib/time";
import { update } from "@/lib/server/mongo";

async function session() {
  const db = await getDb();
  const p = await patientFromToken(db, (await cookies()).get(PORTAL_COOKIE)?.value);
  if (!p) redirect("/portal/");
  return { db, p };
}

export async function portalLogoutAction() {
  const jar = await cookies();
  const t = jar.get(PORTAL_COOKIE)?.value;
  if (t) { const { db, p } = await session(); await update(db, "patient_sessions", { id: p.sessionId }, { revoked_at: nowISO() }); }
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
  await update(db, "patients", { phone: p.phone }, { notify_sms: fd.get("sms") === "on" ? 1 : 0, notify_whatsapp: fd.get("whatsapp") === "on" ? 1 : 0, notify_email: fd.get("email") === "on" ? 1 : 0, preferred_language: lang });
  redirect("/portal/?done=prefs");
}
