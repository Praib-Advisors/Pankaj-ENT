import { guardPublic, json } from "@/lib/server/api";
import { enquirySchema } from "@/lib/validation";
import { loadSettings } from "@/lib/server/settings";
import { notify } from "@/lib/server/notify";

// POST /api/public/enquiries — contact, callback, insurance, Ayushman and hearing-care enquiries.
export async function POST(req: Request) {
  const g = await guardPublic(req, enquirySchema, { bucket: "enq", limit: 6, windowSec: 600, turnstile: true });
  if (!g.ok) return g.res;
  const { db, env, ipHash, userAgent } = g.ctx;
  const d = g.data;
  const s = await loadSettings(db);
  const id = crypto.randomUUID();
  const consentId = crypto.randomUUID();
  const stmts = [
    db.prepare("INSERT INTO consent_records (id, purpose, notice_version, granted, subject_ref, ip_hash, user_agent) VALUES (?, 'enquiry', ?, 1, ?, ?, ?)").bind(consentId, s.privacyNoticeVersion, id, ipHash, userAgent),
    db.prepare("INSERT INTO enquiries (id, type, name, phone, email, message, preferred_time, consent_id, locale) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, d.type, d.name, d.phone, d.email, d.message, d.preferredTime, consentId, d.locale),
  ];
  if (d.type === "insurance" || d.type === "ayushman") {
    const provider = d.insurer ? await db.prepare("SELECT id FROM insurance_providers WHERE name = ?").bind(d.insurer).first<{ id: string }>() : null;
    stmts.push(db.prepare("INSERT INTO insurance_enquiries (enquiry_id, provider_id, provider_name_text, scheme, has_card) VALUES (?, ?, ?, ?, ?)")
      .bind(id, provider?.id ?? null, d.insurer, d.type === "ayushman" ? "ayushman_bharat" : (d.scheme ?? "private_insurance"), d.hasCard === undefined ? null : d.hasCard ? 1 : 0));
  }
  await db.batch(stmts);
  if (env.RECEPTION_EMAIL) await notify(db, env, s.flags, { templateKey: "reception_new_enquiry", channel: "email", to: env.RECEPTION_EMAIL, vars: { type: d.type }, entityType: "enquiry", entityId: id });
  return json({ ok: true, id: id.slice(0, 8).toUpperCase() }, 201);
}
