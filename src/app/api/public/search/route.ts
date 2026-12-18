import { getDb } from "@/lib/server/db";
import { json } from "@/lib/server/api";
import { searchSite } from "@/lib/server/search";
import { isLang } from "@/i18n/dictionaries";

// GET /api/public/search?q=…&lang=en|hi — published content only. The query is not stored or logged.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = u.searchParams.get("q") ?? "";
  const lang = u.searchParams.get("lang") ?? "en";
  if (q.trim().length < 2) return json({ query: q, hits: [] });
  const db = await getDb();
  return json(await searchSite(db, q, isLang(lang) ? lang : "en", 8));
}
