import "server-only";
import type { z } from "zod";
import { fail, guardPublic, json, type PublicCtx } from "./api";
import { AccountError, createAuthToken, normalizeEmail, normalizeMobile, TOKEN_MINUTES, type Account } from "./accounts";
import { currentPatient } from "./patient-session";
import { brand, sendEmail, type EmailStatus } from "./email";
import { verifyEmailEmail } from "./email-templates";
import { loadSettings } from "./settings";
import { publicAccount } from "../portal";

export const identifierOf = (method: "mobile" | "email", value: string) => (method === "mobile" ? { phone: normalizeMobile(value) } : { email: normalizeEmail(value) });

export const accountJson = (a: Account, extra: Record<string, unknown> = {}, status = 200) => json({ account: publicAccount(a), ...extra }, status);

export function accountError(e: unknown) {
  if (e instanceof AccountError) return fail(e.code === "account_exists" || e.code === "identifier_taken" ? 409 : e.code === "wrong_password" ? 403 : 400, e.code, e.message);
  throw e;
}

/** Guard for endpoints that need a signed-in patient: same-origin, rate limit, validation, then the session. */
export async function guardPatient<S extends z.ZodTypeAny>(req: Request, schema: S, opts: { bucket: string; limit: number; windowSec: number }) {
  const g = await guardPublic(req, schema, opts);
  if (!g.ok) return g;
  const me = await currentPatient();
  if (!me) return { ok: false as const, res: fail(401, "auth_required", "Please log in to continue.") };
  return { ...g, me };
}

/** Sends the link that proves ownership of `email` for this account. */
export async function sendVerification(ctx: PublicCtx, a: Account, email: string, lang: "en" | "hi"): Promise<EmailStatus> {
  const s = await loadSettings(ctx.db);
  const token = await createAuthToken(ctx.db, a.id, "verify_email", { email, minutes: TOKEN_MINUTES.verify_email });
  const b = brand(ctx.env, s, lang);
  return sendEmail(ctx.db, ctx.env, s.flags, email, verifyEmailEmail(b, lang, a.full_name, `${b.base}${lang === "hi" ? "/hi" : ""}/portal/verify-email/?t=${token}`), { entityType: "patient_account", entityId: a.id });
}
