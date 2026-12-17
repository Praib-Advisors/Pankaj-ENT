import { GALLERY, SHOOT_GALLERY } from "@/content/site";
import manifest from "@/content/media-manifest.json";
import type { Lang } from "@/i18n/dictionaries";

// Descriptions of the hospital's own photographs, from the gallery content (one source of truth for both languages).
const BY_SRC = new Map<string, { en: string; hi: string }>();
for (const g of SHOOT_GALLERY) BY_SRC.set(`/media/${g.name}.webp`, { en: g.alt, hi: g.altHi });
for (const g of GALLERY) if (!g.video && !BY_SRC.has(g.url)) BY_SRC.set(g.url, { en: g.alt, hi: g.altHi ?? g.alt });

const KIND = manifest as Record<string, { kind?: string; alt?: string; altHi?: string }>;
// Media described in the manifest in both languages (photos from the old website, supplied illustrations).
for (const [name, m] of Object.entries(KIND)) if (m.alt && m.altHi && !BY_SRC.has(`/media/${name}.webp`)) BY_SRC.set(`/media/${name}.webp`, { en: m.alt, hi: m.altHi });

/** True for a supplied illustration (not a photograph of the hospital): its alt text says "Illustration". */
export function isIllustration(src: string | null | undefined): boolean {
  const name = /\/media\/(?:w\d+\/)?([a-z0-9-]+)\.\w+/.exec(src ?? "")?.[1] ?? "";
  return KIND[name]?.kind === "illustrative" && Boolean(KIND[name]?.alt);
}
const HOSPITAL = { en: "Pankaj ENT Hospital, Lucknow", hi: "पंकज ईएनटी अस्पताल, लखनऊ" };

/**
 * Alt text for a photograph: its gallery description, or `fallback` (usually the card title). Photographs taken at the
 * hospital also name the hospital and city; stock and illustrative pictures do not, so they are not presented as the hospital.
 */
export function photoAlt(src: string | null | undefined, lang: Lang, fallback: string): string {
  const key = (src ?? "").replace(/\/media\/w\d+\//, "/media/").replace(/\?.*$/, "");
  const known = BY_SRC.get(key);
  const text = known ? known[lang] : fallback;
  if (!text) return "";
  const kind = KIND[/\/media\/([a-z0-9-]+)\.\w+$/.exec(key)?.[1] ?? ""]?.kind;
  if (kind === "licensed" || kind === "illustrative" || /pankaj|पंकज/i.test(text)) return text;
  return `${text} — ${HOSPITAL[lang]}`;
}
