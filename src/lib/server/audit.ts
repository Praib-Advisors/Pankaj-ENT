import type { Db } from "./mongo";
import { insert } from "./mongo";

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
  await insert(db, "audit_logs", {
    actor_user_id: e.actorUserId ?? null, actor_label: e.actorLabel, action: e.action, entity_type: e.entityType ?? null, entity_id: e.entityId ?? null,
    summary: (e.summary ?? "").slice(0, 500), metadata_json: e.metadata === undefined ? null : JSON.stringify(sanitizeMetadata(e.metadata)).slice(0, 4000), ip_hash: e.ipHash ?? null,
  });
}
