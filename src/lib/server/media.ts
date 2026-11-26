import type { Db } from "./mongo";
import { count, type CollectionName } from "./mongo";

/** Lists CMS areas that currently reference a media URL (usage tracking; prevents deleting images that are in use). */
export async function mediaUsage(db: Db, url: string): Promise<string[]> {
  const checks: [CollectionName, string, string][] = [["homepage_banners", "image_desktop", "Banners"], ["homepage_banners", "image_mobile", "Banners"], ["treatments", "hero_image", "Treatments"], ["treatments", "card_image", "Treatments"], ["doctors", "photo", "Doctors"], ["facilities", "image", "Facilities"], ["equipment", "image", "Equipment"], ["articles", "cover_image", "Articles"], ["specialities", "image", "Specialities"]];
  const counts = await Promise.all(checks.map(([c, field]) => count(db, c, { [field]: url })));
  return [...new Set(checks.filter((_, i) => counts[i]! > 0).map(([, , label]) => label))];
}
