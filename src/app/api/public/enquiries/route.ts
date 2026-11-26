import { guardPublic, json } from "@/lib/server/api";
import { enquirySchema } from "@/lib/validation";
import { loadSettings } from "@/lib/server/settings";
import { notify } from "@/lib/server/notify";
import { findOne, insert } from "@/lib/server/mongo";

// POST /api/public/enquiries — contact, callback, insurance, Ayushman and hearing-care enquiries.
export async function POST(req: Request) {
  const g = await guardPublic(req, enquirySchema, { bucket: "enq", limit: 6, windowSec: 600, turnstile: true });
  if (!g.ok) return g.res;
  const { db, env, ipHash, userAgent } = g.ctx;
  const d = g.data;
  const s = await loadSettings(db);
  const id = crypto.randomUUID();
  let insurance: Record<string, unknown> | null = null;
  if (d.type === "insurance" || d.type === "ayushman") {
    const provider = d.insurer ? await findOne<{ id: string }>(db, "insurance_providers", { name: d.insurer }, { fields: ["id"] }) : null;
    insurance = { provider_id: provider?.id ?? null, provider_name_text: d.insurer ?? null, scheme: d.type === "ayushman" ? "ayushman_bharat" : (d.scheme ?? "private_insurance"), has_card: d.hasCard === undefined ? null : d.hasCard ? 1 : 0 };
  }
  await db.tx(async (session) => {
    const consentId = await insert(db, "consent_records", { purpose: "enquiry", notice_version: s.privacyNoticeVersion, granted: 1, subject_ref: id, ip_hash: ipHash, user_agent: userAgent }, session);
    await insert(db, "enquiries", { id, type: d.type, name: d.name, phone: d.phone, email: d.email ?? null, message: d.message ?? null, preferred_time: d.preferredTime ?? null, consent_id: consentId, locale: d.locale, insurance }, session);
  });
  if (env.RECEPTION_EMAIL) await notify(db, env, s.flags, { templateKey: "reception_new_enquiry", channel: "email", to: env.RECEPTION_EMAIL, vars: { type: d.type }, entityType: "enquiry", entityId: id });
  return json({ ok: true, id: id.slice(0, 8).toUpperCase() }, 201);
}
