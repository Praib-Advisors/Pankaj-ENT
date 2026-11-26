import type { Db } from "./db";

/** Lists CMS areas that currently reference a media URL (usage tracking; prevents deleting images that are in use). */
export async function mediaUsage(db: Db, url: string): Promise<string[]> {
  const checks: [string, string, string][] = [["homepage_banners", "image_desktop", "Banners"], ["homepage_banners", "image_mobile", "Banners"], ["treatments", "hero_image", "Treatments"], ["treatments", "card_image", "Treatments"], ["doctors", "photo", "Doctors"], ["facilities", "image", "Facilities"], ["equipment", "image", "Equipment"], ["articles", "cover_image", "Articles"], ["specialities", "image", "Specialities"]];
  const out = new Set<string>();
  for (const [t, c, label] of checks) {
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE ${c} = ?`).bind(url).first<{ n: number }>();
    if ((r?.n ?? 0) > 0) out.add(label);
  }
  return [...out];
}
