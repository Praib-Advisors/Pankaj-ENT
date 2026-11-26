import { getDb, getEnv } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { purgeExpired } from "@/lib/server/retention";
import { safeEqual } from "@/lib/server/crypto";
import { audit } from "@/lib/server/audit";
import { json, fail } from "@/lib/server/api";

// POST /api/internal/retention — run by a scheduler (e.g. Cloudflare Cron Trigger calling this URL with the bearer secret).
// Disabled unless CRON_SECRET is configured.
export async function POST(req: Request) {
  const env = (await getEnv()) as CloudflareEnv & { CRON_SECRET?: string };
  if (!env.CRON_SECRET) return fail(503, "not_configured", "CRON_SECRET is not set");
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!safeEqual(given, env.CRON_SECRET)) return fail(401, "unauthorized", "Unauthorized");
  const db = await getDb();
  const s = await loadSettings(db);
  const result = await purgeExpired(db, s.retention);
  await audit(db, { actorLabel: "system", action: "retention.purge", summary: JSON.stringify(result) });
  return json({ ok: true, result });
}
