// Resend delivery for patient emails. Truthful by design: "sent" only when Resend accepted the message; otherwise the
// attempt is logged as failed / not configured / disabled and the calling flow carries on. Never throws.
// Without a key in local development, the message is kept in email_test_outbox so the flows can be tested.
import type { Db } from "./db";
import type { Email, EmailBrand } from "./email-templates";
import type { SiteSettings } from "./settings";
import { maskEmail } from "./notify";
import { realValue } from "../env-values";

export type EmailStatus = "sent" | "failed" | "not_configured" | "test_outbox" | "disabled" | "limit";

export function baseUrl(env: Partial<CloudflareEnv>): string {
  return (realValue(env.APP_BASE_URL) || env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
export const emailConfigured = (env: Partial<CloudflareEnv>) => Boolean(realValue(env.RESEND_API_KEY) && realValue(env.EMAIL_FROM));
/** Whether an email flow (verification, reset) can be completed in this environment. */
export const emailAvailable = (env: Partial<CloudflareEnv>, flags: Record<string, boolean>) => Boolean(flags.notifications_email) && (emailConfigured(env) || env.APP_ENV === "development");

export function brand(env: Partial<CloudflareEnv>, s: SiteSettings, lang: "en" | "hi"): EmailBrand {
  const h = s.hospital; const hi = lang === "hi";
  return { base: baseUrl(env), name: hi ? h.nameHi || h.name : h.name, phoneDisplay: h.phoneDisplay, email: h.email, address: hi ? `${h.addressLineHi}, लखनऊ ${h.pincode}` : `${h.addressLine}, ${h.city} ${h.pincode}` };
}

/** Resend's free plan allows 100 emails per UTC day (3,000 per month); set EMAIL_DAILY_LIMIT to match the account's plan. */
const DEFAULT_DAILY_LIMIT = 100;

export async function sendEmail(db: Db, env: Partial<CloudflareEnv>, flags: Record<string, boolean>, to: string, mail: Email, o: { idempotencyKey?: string; entityType?: string; entityId?: string } = {}, fetchImpl: typeof fetch = fetch): Promise<EmailStatus> {
  const log = async (status: "sent" | "failed" | "not_configured" | "disabled", providerId: string | null, error: string | null) => {
    await db.prepare("INSERT INTO notification_logs (id, template_key, channel, recipient_masked, entity_type, entity_id, status, provider_message_id, error) VALUES (?, ?, 'email', ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), mail.template, maskEmail(to), o.entityType ?? null, o.entityId ?? null, status, providerId, error?.slice(0, 300) ?? null).run();
  };
  try {
    if (!flags.notifications_email) { await log("disabled", null, "Feature flag notifications_email is off"); return "disabled"; }
    if (!emailConfigured(env)) {
      await log("not_configured", null, "RESEND_API_KEY/EMAIL_FROM not set");
      if (env.APP_ENV !== "development") return "not_configured";
      await db.prepare("INSERT INTO email_test_outbox (id, template, to_address, subject, text_body, html_body) VALUES (?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), mail.template, to, mail.subject, mail.text, mail.html).run();
      return "test_outbox";
    }
    const limit = Number(env.EMAIL_DAILY_LIMIT) || DEFAULT_DAILY_LIMIT;
    const sentToday = (await db.prepare("SELECT COUNT(*) AS n FROM notification_logs WHERE channel = 'email' AND status = 'sent' AND created_at >= ?").bind(`${new Date().toISOString().slice(0, 10)}T00:00:00`).first<{ n: number }>())?.n ?? 0;
    if (Number(sentToday) >= limit) { await log("failed", null, `Daily email limit (${limit}) reached`); return "limit"; }
    const r = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", ...(o.idempotencyKey ? { "Idempotency-Key": o.idempotencyKey.slice(0, 256) } : {}) },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject: mail.subject, html: mail.html, text: mail.text, ...(realValue(env.EMAIL_REPLY_TO) ? { reply_to: env.EMAIL_REPLY_TO } : {}) }),
    });
    const j = (await r.json().catch(() => ({}))) as { id?: string; name?: string; message?: string };
    if (r.ok && j.id) { await log("sent", j.id, null); return "sent"; }
    await log("failed", null, `Resend ${r.status} ${j.name ?? ""}: ${j.message ?? "error"}`);
    return r.status === 429 ? "limit" : "failed";
  } catch (e) {
    await log("failed", null, (e as Error).message).catch(() => undefined);
    return "failed";
  }
}
