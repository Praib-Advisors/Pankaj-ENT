import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { accountBySession, SESSION_LIMITS, type Account } from "./accounts";

const IS_PROD = process.env.NODE_ENV === "production";
export const PATIENT_COOKIE = IS_PROD ? "__Host-pent_patient" : "pent_patient";
/** Readable by the header script only, to show "My Account" instead of "Patient Login". Carries no identity. */
export const HINT_COOKIE = "pent_signed_in";

export const currentPatient = cache(async (): Promise<{ account: Account; sessionId: string } | null> => {
  const token = (await cookies()).get(PATIENT_COOKIE)?.value;
  return token ? accountBySession(await getDb(), token) : null;
});

/** Route handlers only. "Remember me" keeps the cookie for 30 days; otherwise it ends with the browser session. */
export async function setPatientCookie(token: string, remember: boolean) {
  const jar = await cookies();
  const maxAge = remember ? SESSION_LIMITS.remember.absolute / 1000 : undefined;
  // SameSite=Lax so links from emails keep the patient signed in; every state change is a same-origin checked POST.
  jar.set(PATIENT_COOKIE, token, { httpOnly: true, secure: IS_PROD, sameSite: "lax", path: "/", ...(maxAge ? { maxAge } : {}) });
  jar.set(HINT_COOKIE, "1", { httpOnly: false, secure: IS_PROD, sameSite: "lax", path: "/", ...(maxAge ? { maxAge } : {}) });
}
export async function clearPatientCookie() {
  const jar = await cookies();
  jar.delete(PATIENT_COOKIE);
  jar.delete(HINT_COOKIE);
}

/** For portal pages: every page checks for itself and sends visitors to the login page, then back. */
export async function requirePatient(lang: "en" | "hi", path: string): Promise<{ account: Account; sessionId: string }> {
  const me = await currentPatient();
  if (!me) redirect(`${lang === "hi" ? "/hi" : ""}/portal/login/?next=${encodeURIComponent(`${lang === "hi" ? "/hi" : ""}${path}`)}`);
  return me;
}
