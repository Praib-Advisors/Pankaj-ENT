import { guardPublic, json } from "@/lib/server/api";
import { assistantSchema } from "@/lib/validation";
import { loadSettings } from "@/lib/server/settings";
import { answer } from "@/lib/server/assistant";

// POST /api/assistant — information assistant. Chat text is not stored or logged.
export async function POST(req: Request) {
  const g = await guardPublic(req, assistantSchema, { bucket: "assist", limit: 40, windowSec: 600 });
  if (!g.ok) return g.res;
  const s = await loadSettings(g.ctx.db);
  const reply = await answer(g.ctx.db, s, g.data.message, g.data.lang, g.ctx.env);
  return json(reply);
}
