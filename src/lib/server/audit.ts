import type { Db } from "./db";

const SECRET_KEYS = /pass(word)?|otp|token|secret|signature|authorization|cookie|api[_-]?key/i;

/** Removes credential-like fields so they can never reach audit logs. */
export function sanitizeMetadata(meta: unknown): unknown {
  if (meta == null || typeof meta !== "object") return meta;
  if (Array.isArray(meta)) return meta.map(sanitizeMetadata);
  return Object.fromEntries(Object.entries(meta as Record<string, unknown>).map(([k, v]) => [k, SECRET_KEYS.test(k) ? "[redacted]" : sanitizeMetadata(v)]));
}

export async function audit(
  db: Db,
  e: { actorUserId?: string | null; actorLabel: string; action: string; entityType?: string; entityId?: string; summary?: string; metadata?: unknown; ipHash?: string | null },
): Promise<void> {
  await db
    .prepare("INSERT INTO audit_logs (id, actor_user_id, actor_label, action, entity_type, entity_id, summary, metadata_json, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), e.actorUserId ?? null, e.actorLabel, e.action, e.entityType ?? null, e.entityId ?? null, (e.summary ?? "").slice(0, 500),
      e.metadata === undefined ? null : JSON.stringify(sanitizeMetadata(e.metadata)).slice(0, 4000), e.ipHash ?? null)
    .run();
}
