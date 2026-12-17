import manifest from "@/content/media-manifest.json";

const KIND = manifest as Record<string, { kind?: string }>;
const PLACE = { en: "Pankaj ENT Hospital, Alambagh, Lucknow", hi: "पंकज ईएनटी अस्पताल, आलमबाग, लखनऊ" };

/**
 * Alt text of the hospital's own photographs names the hospital and its location, as the client asked
 * (e.g. "Audiology and hearing assessment room at Pankaj ENT Hospital, Alambagh, Lucknow"). Illustrations, stock,
 * licensed pictures and logos are left as they are, so they are never presented as the hospital.
 */
export function placeAlt(src: string, alt: string): string {
  if (!alt) return alt;
  const name = /\/media\/(?:w\d+\/)?([a-z0-9-]+)\.\w+/.exec(src)?.[1] ?? "";
  if (KIND[name]?.kind !== "photo") return alt;
  if (/[ऀ-ॿ]/.test(alt)) {
    if (/लखनऊ/.test(alt)) return alt;
    return alt.includes("पंकज ईएनटी अस्पताल") ? alt.replace("पंकज ईएनटी अस्पताल", PLACE.hi) : `${alt} — ${PLACE.hi}`;
  }
  if (/Lucknow/i.test(alt)) return alt;
  return alt.includes("Pankaj ENT Hospital") ? alt.replace("Pankaj ENT Hospital", PLACE.en) : `${alt} at ${PLACE.en}`;
}
