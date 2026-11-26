import "server-only";
import { getDict, href, type Lang } from "@/i18n/dictionaries";
import { getDb } from "./db";
import { getSettings } from "./context";

export async function pageCtx(lang: Lang) {
  const [db, s] = await Promise.all([getDb(), getSettings()]);
  const t = getDict(lang);
  const hi = lang === "hi";
  return { db, s, t, hi, h: (p: string) => href(lang, p), L: (en: string, hiText: string) => (hi ? hiText : en) };
}
