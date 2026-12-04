// Notification dispatch with truthful status logging. Nothing is reported as sent unless the provider accepted it.
// Templates must be in status 'approved' (CMS) before anything is sent; WhatsApp additionally needs the
// whatsapp_automation flag and Meta-approved template names.
import type { Db } from "./db";
import { maskPhone } from "../utils";
import { realValue } from "../env-values";

export type Channel = "sms" | "email" | "whatsapp";
type Status = "sent" | "failed" | "not_configured" | "disabled";

export function renderTemplate(body: string, vars: Record<string, string | number | null | undefined>): string {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export function maskEmail(e: string) { const [u, d] = e.split("@"); return `${(u ?? "").slice(0, 2)}•••@${d ?? ""}`; }

export async function notify(db: Db, env: Partial<CloudflareEnv>, flags: Record<string, boolean>, msg: {
  templateKey: string; channel: Channel; to: string; vars: Record<string, string | number | null | undefined>; locale?: string; entityType?: string; entityId?: string;
}): Promise<Status> {
  const masked = msg.channel === "email" ? maskEmail(msg.to) : maskPhone(msg.to);
  const log = async (status: Status, providerId?: string | null, error?: string | null) => {
    await db.prepare("INSERT INTO notification_logs (id, template_key, channel, recipient_masked, entity_type, entity_id, status, provider_message_id, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), msg.templateKey, msg.channel, masked, msg.entityType ?? null, msg.entityId ?? null, status, providerId ?? null, error?.slice(0, 300) ?? null).run();
    return status;
  };
  const flagKey = msg.channel === "email" ? "notifications_email" : msg.channel === "sms" ? "notifications_sms" : "whatsapp_automation";
  if (!flags[flagKey]) return log("disabled", null, `Feature flag ${flagKey} is off`);

  const tpl = await db.prepare("SELECT subject, body, provider_template_id, status FROM notification_templates WHERE key = ? AND channel = ? AND locale = ?")
    .bind(msg.templateKey, msg.channel, msg.locale ?? "en").first<{ subject: string | null; body: string; provider_template_id: string | null; status: string }>();
  if (!tpl) return log("disabled", null, "Template not found");
  if (tpl.status !== "approved") return log("disabled", null, "Template not approved in CMS");

  try {
    if (msg.channel === "email") {
      if (!realValue(env.RESEND_API_KEY) || !realValue(env.EMAIL_FROM)) return log("not_configured", null, "RESEND_API_KEY/EMAIL_FROM not set");
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.EMAIL_FROM, to: [msg.to], subject: renderTemplate(tpl.subject ?? "Pankaj ENT Hospital", msg.vars), text: renderTemplate(tpl.body, msg.vars) }),
      });
      const j = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
      return r.ok && j.id ? log("sent", j.id) : log("failed", null, `Resend ${r.status}: ${j.message ?? "error"}`);
    }
    if (msg.channel === "sms") {
      if (!env.MSG91_AUTH_KEY || !tpl.provider_template_id) return log("not_configured", null, "MSG91_AUTH_KEY or DLT/MSG91 template id missing");
      const r = await fetch("https://control.msg91.com/api/v5/flow", {
        method: "POST",
        headers: { authkey: env.MSG91_AUTH_KEY, "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ template_id: tpl.provider_template_id, short_url: "0", recipients: [{ mobiles: msg.to.replace(/^\+/, ""), ...Object.fromEntries(Object.entries(msg.vars).map(([k, v]) => [k, String(v ?? "")])) }] }),
      });
      const j = (await r.json().catch(() => ({}))) as { type?: string; message?: string };
      return r.ok && j.type === "success" ? log("sent", j.message ?? null) : log("failed", null, `MSG91 ${r.status}: ${j.message ?? "error"}`);
    }
    if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID || !tpl.provider_template_id) return log("not_configured", null, "WhatsApp Cloud API credentials or approved template name missing");
    const r = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to: msg.to.replace(/^\+/, ""), type: "template",
        template: { name: tpl.provider_template_id, language: { code: msg.locale === "hi" ? "hi" : "en" }, components: [{ type: "body", parameters: Object.values(msg.vars).map((v) => ({ type: "text", text: String(v ?? "") })) }] },
      }),
    });
    const j = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    return r.ok && j.messages?.[0]?.id ? log("sent", j.messages[0].id) : log("failed", null, `WhatsApp ${r.status}: ${j.error?.message ?? "error"}`);
  } catch (e) {
    return log("failed", null, (e as Error).message);
  }
}

/** Fire notifications for a new appointment request: patient SMS/email + reception email (no patient details in reception email). */
export async function notifyAppointmentRequested(db: Db, env: Partial<CloudflareEnv>, flags: Record<string, boolean>, a: { id: string; reference: string; patient_name: string; patient_phone: string; appointment_date: string; session: string; doctor_name: string }, opts: { email?: string | null; statusUrl: string; phoneDisplay: string; locale: string }) {
  const vars = { reference: a.reference, name: a.patient_name, date: a.appointment_date, session: a.session, doctor: a.doctor_name, status_url: opts.statusUrl, phone: opts.phoneDisplay };
  const jobs: Promise<unknown>[] = [notify(db, env, flags, { templateKey: "appointment_requested", channel: "sms", to: a.patient_phone, vars, entityType: "appointment", entityId: a.id })];
  if (opts.email) jobs.push(notify(db, env, flags, { templateKey: "appointment_requested", channel: "email", to: opts.email, vars, entityType: "appointment", entityId: a.id }));
  if (env.RECEPTION_EMAIL) jobs.push(notify(db, env, flags, { templateKey: "reception_new_request", channel: "email", to: env.RECEPTION_EMAIL, vars: { reference: a.reference, date: a.appointment_date, session: a.session, doctor: a.doctor_name }, entityType: "appointment", entityId: a.id }));
  await Promise.allSettled(jobs);
}
