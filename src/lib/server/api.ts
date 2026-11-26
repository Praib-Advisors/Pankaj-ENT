import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { getDb, getEnv, type Db } from "./db";
import { clientIp, isSameOrigin, sessionSecret } from "./context";
import { hashIdentifier } from "./crypto";
import { rateLimit } from "./rate-limit";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (status: number, code: string, message: string, extra?: Record<string, unknown>) => json({ error: { code, message, ...extra } }, status);

export interface PublicCtx { db: Db; env: CloudflareEnv; ipHash: string; userAgent: string }

/**
 * Guard for public mutating endpoints: same-origin check (CSRF), rate limit per IP hash, JSON body parse + Zod validation,
 * honeypot and optional Cloudflare Turnstile verification.
 */
export async function guardPublic<S extends z.ZodTypeAny>(req: Request, schema: S, opts: { bucket: string; limit: number; windowSec: number; turnstile?: boolean }):
  Promise<{ ok: true; ctx: PublicCtx; data: z.infer<S> } | { ok: false; res: NextResponse }> {
  if (!isSameOrigin(req)) return { ok: false, res: fail(403, "forbidden_origin", "Cross-site request blocked") };
  const db = await getDb();
  const env = await getEnv();
  const ipHash = await hashIdentifier(clientIp(req.headers), await sessionSecret());
  if (!(await rateLimit(db, `${opts.bucket}:${ipHash}`, opts.limit, opts.windowSec))) return { ok: false, res: fail(429, "rate_limited", "Too many requests. Please wait a few minutes or call the hospital.") };
  let body: unknown;
  try { body = await req.json(); } catch { return { ok: false, res: fail(400, "invalid_json", "Invalid request body") }; }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    if (issues.some((i) => i.path === "website")) return { ok: false, res: fail(400, "rejected", "Request rejected") };
    return { ok: false, res: fail(422, "validation_failed", "Please check the highlighted fields", { issues }) };
  }
  // Enforced only when both keys are set: with a secret but no site key the forms cannot show the widget,
  // so every submission would be rejected.
  if (opts.turnstile && env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY) {
    const token = (parsed.data as { turnstileToken?: string }).turnstileToken;
    if (!token || !(await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, clientIp(req.headers)))) return { ok: false, res: fail(400, "captcha_failed", "Spam check failed. Please retry.") };
  }
  return { ok: true, ctx: { db, env, ipHash, userAgent: (req.headers.get("user-agent") ?? "").slice(0, 200) }, data: parsed.data };
}

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  try {
    const form = new FormData();
    form.append("secret", secret); form.append("response", token); form.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    return Boolean(((await r.json()) as { success?: boolean }).success);
  } catch { return false; }
}
