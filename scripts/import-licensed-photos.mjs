// Imports the reference photographs used where the November 2026 shoot has no photo of a service:
//  - public-domain / CC0 photos from Wikimedia Commons (no attribution required, so no credit is shown on the site);
//  - pictures from the hospital's previous website (assets/originals), which the hospital already published.
//   node scripts/import-licensed-photos.mjs "<folder with Commons downloads + licence.json>" "<pr data/pankajent folder>"
// licence.json maps name -> { file, title, page, license, artist } as read from the Commons API.
// Pixels are not altered: images are only resized to WebP (480/828/1200/1920 px, never upscaled).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [COMMONS, OLD_SITE] = process.argv.slice(2);
if (!COMMONS || !fs.existsSync(path.join(COMMONS, "licence.json")) || !OLD_SITE || !fs.existsSync(OLD_SITE)) {
  console.error("Pass the Commons download folder (with licence.json) and the pankajent folder."); process.exit(1);
}
const OUT = path.resolve("public/media");
const WIDTHS = [480, 828, 1200, 1920];
/** Only licences that need no attribution may be used: the site shows no image credits. */
const FREE = new Set(["Public domain", "CC0"]);

/** Commons photos: name -> alt text. */
export const COMMONS_PHOTOS = {
  "lic-septoplasty-surgery": "ENT surgeons performing a septoplasty in an operating room",
  "lic-allergy-skin-prick-test": "Skin prick allergy test on the forearm",
  "lic-tonsillectomy-surgery": "Surgical team performing a tonsillectomy",
  "lic-speech-language-assessment": "Speech-language pathologist using a picture book in a language assessment",
  "lic-cpap-machine": "CPAP machine with mask and breathing tube used to treat sleep apnoea",
};

/** Previous-website pictures: name -> [file under assets/originals, alt text]. */
export const WEBSITE_PHOTOS = {
  "web-throat-examination": ["treatments/2263-What-Does-Throat-Surgery-Treat.webp", "ENT doctor examining a patient's throat"],
  "web-neck-examination": ["treatments/2439-Who-Needs-Neck-Cancer-Surgery.webp", "Doctor examining a patient's neck"],
  "web-rhinoplasty-consultation": ["treatments/2198-What-Does-Nose-Surgery-Treat.webp", "Nose being marked during a rhinoplasty consultation"],
  "web-sinus-pain": ["educational/3743-Is-Sinus-Curable-Without-Surgery_-ENT-Treatments-That-Work-1.webp", "Man pressing the bridge of his nose because of sinus pain"],
  "web-laser-unit-ot": ["treatments/3431-What-Does-Laser-Surgery-Treat_.webp", "Surgical laser unit in the operation theatre of Pankaj ENT Hospital"],
};

const manifestPath = path.resolve("src/content/media-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

async function write(name, file) {
  const buf = await sharp(file).rotate().toBuffer();
  const { width, height } = await sharp(buf).metadata();
  for (const target of WIDTHS) {
    const dir = path.join(OUT, `w${target}`);
    fs.mkdirSync(dir, { recursive: true });
    await sharp(buf).resize({ width: Math.min(target, width), kernel: "lanczos3" })
      .webp({ quality: target >= 1200 ? 80 : 82, effort: 6, smartSubsample: true }).toFile(path.join(dir, `${name}.webp`));
  }
  return { width, height };
}

const meta = JSON.parse(fs.readFileSync(path.join(COMMONS, "licence.json"), "utf8"));
for (const [name, alt] of Object.entries(COMMONS_PHOTOS)) {
  const m = meta[name];
  if (!m) { console.warn("missing in licence.json:", name); continue; }
  if (!FREE.has(m.license)) throw new Error(`${name}: ${m.license} needs attribution; the site shows no credits`);
  const { width, height } = await write(name, path.join(COMMONS, m.file));
  manifest[name] = { src: `/media/${name}.webp`, width, height, kind: "licensed", source: m.page, license: m.license, author: m.artist, alt };
  console.log(name, `${width}x${height}`, m.license);
}
for (const [name, [file, alt]] of Object.entries(WEBSITE_PHOTOS)) {
  const { width, height } = await write(name, path.join(OLD_SITE, "assets/originals", file));
  manifest[name] = { src: `/media/${name}.webp`, width, height, kind: "website", source: `assets/originals/${file}`, alt };
  console.log(name, `${width}x${height}`, "previous website");
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
