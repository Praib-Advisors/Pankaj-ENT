import { getDb, getEnv } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { hmacSha256Hex, safeEqual } from "@/lib/server/crypto";
import { claimWebhookEvent, finishWebhookEvent } from "@/lib/server/payments";
import { json, fail } from "@/lib/server/api";
import { nowISO } from "@/lib/time";

// Meta WhatsApp Cloud API webhook. Inactive (503) until credentials exist AND the whatsapp_automation flag is on.
// GET: verification handshake. POST: X-Hub-Signature-256 verified, idempotent, handles delivery statuses, opt-out and a small interactive menu.

export async function GET(req: Request) {
  const env = await getEnv();
  if (!env.WHATSAPP_VERIFY_TOKEN) return fail(503, "not_configured", "WhatsApp webhook not configured");
  const u = new URL(req.url);
  if (u.searchParams.get("hub.mode") === "subscribe" && safeEqual(u.searchParams.get("hub.verify_token") ?? "", env.WHATSAPP_VERIFY_TOKEN)) return new Response(u.searchParams.get("hub.challenge") ?? "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

interface Change { value?: { statuses?: { id: string; status: string; errors?: { title?: string }[] }[]; messages?: { id: string; from: string; type: string; text?: { body: string }; interactive?: { button_reply?: { id: string }; list_reply?: { id: string } } }[] } }

async function send(env: CloudflareEnv, to: string, payload: Record<string, unknown>) {
  await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, { method: "POST", headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, ...payload }) });
}

export async function POST(req: Request) {
  const env = await getEnv(); const db = await getDb();
  const s = await loadSettings(db);
  if (!env.WHATSAPP_APP_SECRET || !env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID || !s.flags.whatsapp_automation) return fail(503, "not_configured", "WhatsApp automation is not enabled");
  const raw = await req.text();
  const sig = req.headers.get("x-hub-signature-256")?.replace(/^sha256=/, "") ?? "";
  if (!sig || !safeEqual(await hmacSha256Hex(env.WHATSAPP_APP_SECRET, raw), sig)) return fail(401, "bad_signature", "Invalid signature");
  let body: { entry?: { changes?: Change[] }[] };
  try { body = JSON.parse(raw); } catch { return fail(400, "invalid_json", "Invalid body"); }
  const h = s.hospital;
  for (const entry of body.entry ?? []) for (const ch of entry.changes ?? []) {
    for (const st of ch.value?.statuses ?? []) {
      const key = `status:${st.id}:${st.status}`;
      if (!(await claimWebhookEvent(db, "whatsapp", key, `status.${st.status}`, JSON.stringify(st)))) continue;
      const map: Record<string, string> = { sent: "sent", delivered: "delivered", read: "read", failed: "failed" };
      if (map[st.status]) await db.prepare("UPDATE notification_logs SET status = ?, error = ?, updated_at = ? WHERE provider_message_id = ?").bind(map[st.status], st.errors?.[0]?.title ?? null, nowISO(), st.id).run();
      await finishWebhookEvent(db, "whatsapp", key, "processed");
    }
    for (const m of ch.value?.messages ?? []) {
      if (!(await claimWebhookEvent(db, "whatsapp", `msg:${m.id}`, `message.${m.type}`, JSON.stringify({ id: m.id, type: m.type })))) continue;
      const text = (m.text?.body ?? "").trim().toLowerCase();
      const pick = m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id;
      const phone = `+${m.from}`;
      try {
        if (["stop", "unsubscribe", "opt out", "optout"].includes(text)) {
          await db.prepare("UPDATE patients SET notify_whatsapp = 0, updated_at = ? WHERE phone = ?").bind(nowISO(), phone).run();
          await send(env, m.from, { type: "text", text: { body: "You have been opted out of WhatsApp messages from Pankaj ENT Hospital. Reply START to opt in again." } });
        } else if (text === "start") {
          await db.prepare("UPDATE patients SET notify_whatsapp = 1, updated_at = ? WHERE phone = ?").bind(nowISO(), phone).run();
          await send(env, m.from, { type: "text", text: { body: "You are opted in to appointment messages on WhatsApp. Reply STOP anytime to opt out." } });
        } else if (pick === "timings") {
          await send(env, m.from, { type: "text", text: { body: s.opdHours.verified ? s.opdHours.en : `OPD timings are being confirmed. Please call ${h.phoneDisplay}.` } });
        } else if (pick === "insurance") {
          await send(env, m.from, { type: "text", text: { body: "We help with cashless and reimbursement guidance. Approval and eligibility are decided by your insurer/TPA. Call our insurance desk to check your policy: " + h.phoneDisplay } });
        } else if (pick === "book") {
          await send(env, m.from, { type: "text", text: { body: `Request an appointment here: ${(env.SITE_URL || "").replace(/\/$/, "")}/book-appointment/ — reception will confirm by phone.` } });
        } else if (pick === "reception") {
          await db.prepare("INSERT INTO enquiries (id, type, name, phone, message) VALUES (?, 'callback', 'WhatsApp user', ?, 'Asked for reception via WhatsApp')").bind(crypto.randomUUID(), phone).run();
          await send(env, m.from, { type: "text", text: { body: "Thank you. Our reception team will contact you during working hours." } });
        } else {
          await send(env, m.from, { type: "interactive", interactive: { type: "list", body: { text: "Pankaj ENT Hospital — how can we help? (Automated menu; not medical advice. In an emergency call 112.)" }, action: { button: "Choose", sections: [{ title: "Options", rows: [{ id: "timings", title: "OPD timings" }, { id: "insurance", title: "Insurance information" }, { id: "book", title: "Request appointment" }, { id: "reception", title: "Talk to reception" }] }] } } });
        }
        await finishWebhookEvent(db, "whatsapp", `msg:${m.id}`, "processed");
      } catch (e) { await finishWebhookEvent(db, "whatsapp", `msg:${m.id}`, "failed", (e as Error).message); }
    }
  }
  return json({ ok: true });
}
