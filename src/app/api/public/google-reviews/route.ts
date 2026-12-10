import { NextResponse } from "next/server";
import { getDb, getEnv } from "@/lib/server/db";
import { loadSettings } from "@/lib/server/settings";
import { getGoogleReviews } from "@/lib/server/google-reviews";

// GET /api/public/google-reviews/?lang=en|hi — the hospital's Google rating and the reviews Google returns for it
// (Places API, at most 5). Returns links only when the feature is off, not configured or Google cannot be reached.
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang") === "hi" ? "hi" : "en";
  const [env, s] = await Promise.all([getEnv(), getDb().then(loadSettings)]);
  const result = await getGoogleReviews(env, Boolean(s.flags.google_reviews), lang);
  // Short browser cache only; the server keeps its own short-lived copy (see lib/server/google-reviews.ts).
  return NextResponse.json(result, { headers: { "Cache-Control": result.status === "ok" ? "public, max-age=900" : "no-store" } });
}
