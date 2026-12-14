// Copies approved client media from the read-only client workspace into public/media,
// generating responsive WebP variants. Originals are never modified.
//   node scripts/copy-assets.mjs [sourceDir]
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = process.argv[2] || process.env.PANKAJ_ASSETS_DIR;
if (!SRC) {
  console.error("Set PANKAJ_ASSETS_DIR (or pass the client asset folder as the first argument).");
  process.exit(1);
}
const OUT = path.resolve("public/media");
const WIDTHS = [480, 828, 1200, 1920];

// name -> [relative source path, kind]  kind: photo (real hospital) | illustrative (stock/representative)
const IMAGES = {
  "hospital-exterior-wide": ["assets/hospital/hospital-building-exterior-wide.webp", "photo"],
  "hospital-exterior-dusk": ["assets/hospital/hospital-building-dusk.webp", "photo"],
  "hospital-side-view": ["assets/hospital/hospital-building-side-view.webp", "photo"],
  "hospital-facade": ["assets/hospital/hospital-facade-front.webp", "photo"],
  "hospital-entrance": ["assets/hospital/hospital-main-entrance.webp", "photo"],
  "hospital-front-panorama": ["assets/originals/hospital/3385-image-1.png", "photo"],
  "hospital-entrance-close": ["assets/originals/hospital/3345-1000-x-700-px-ent.png", "photo"],
  "surgical-team": ["assets/hospital/hospital-surgical-team.webp", "photo"],
  "surgical-team-crop": ["assets/hospital/hospital-surgical-team-crop.webp", "photo"],
  "waiting-area": ["assets/facilities/hospital-waiting-area.jpg", "photo"],
  "procedure-room": ["assets/facilities/ent-procedure-room.webp", "photo"],
  "ot-wide": ["assets/facilities/operation-theatre-wide.webp", "photo"],
  "ot-equipment": ["assets/facilities/operation-theatre-equipment.webp", "photo"],
  "ot-portrait": ["assets/facilities/operation-theatre-portrait.webp", "photo"],
  "ot-complete": ["assets/originals/hospital/658-complete-ent-care.webp", "photo"],
  "ot-microscope-surgery": ["assets/originals/thumbnails/3215-Pankaj-ENT-Video-Thumbnail.webp", "photo"],
  "ot-head-neck-surgery": ["assets/originals/hospital/3568-neck-treatment.webp", "photo"],
  "ot-ear-surgery": ["assets/originals/treatments/3646-Ear-Surgery-in-Lucknow.webp", "photo"],
  "ot-throat-surgery": ["assets/originals/treatments/3643-Throat-Surgery-in-Lucknow.webp", "photo"],
  "audiometry-booth": ["assets/diagnostic-equipment/audiometry-sound-booth.webp", "photo"],
  "endoscopy-system": ["assets/diagnostic-equipment/endoscopy-display-system.webp", "photo"],
  "laser-unit": ["assets/diagnostic-equipment/surgical-laser-unit.webp", "photo"],
  "vertigo-clinic-room": ["assets/originals/treatments/3998-verigo.webp", "photo"],
  "sialendoscopy-procedure": ["assets/originals/treatments/3642-Sialendoscopy-in-Lucknow.webp", "photo"],
  "dr-pankaj-srivastava": ["assets/doctors/dr-pankaj-srivastava-portrait.webp", "photo"],
  "dr-pankaj-srivastava-desk": ["assets/doctors/dr-pankaj-srivastava.webp", "photo"],
  "dr-pankaj-srivastava-scrubs": ["assets/originals/treatments/3854-Common-Causes-of-Eardrum-Perforation.webp", "photo"],
  "dr-ayush-agrawal": ["assets/originals/doctors/479-dr-ayush.webp", "photo"],
  // representative / stock imagery already used on pankajent.com — always captioned as representative
  "illus-nasal-septum": ["assets/originals/treatments/4104-sept.jpg", "illustrative"],
  "illus-ear-anatomy": ["assets/originals/treatments/4092-gro.webp", "illustrative"],
  "illus-voice": ["assets/originals/treatments/4000-voice.webp", "illustrative"],
  "illus-hearing-aid": ["assets/originals/treatments/4007-digita.webp", "illustrative"],
  "illus-hearing-aid-case": ["assets/originals/treatments/4020-MOBILEhearing-copy.webp", "illustrative"],
  "illus-cochlear-child": ["assets/originals/treatments/4077-coch.webp", "illustrative"],
  "illus-cochlear-adult": ["assets/originals/treatments/2585-What-Is-a-Cochlear-Implant.webp", "illustrative"],
  "illus-ent-exam-child": ["assets/originals/treatments/2554-What-Is-Audiometry.webp", "illustrative"],
  "illus-nose-exam": ["assets/originals/treatments/3641-Nose-Surgery-in-Lucknow.webp", "illustrative"],
};

const STATIC = {
  "brand/logo.webp": "assets/branding/pankaj-ent-hospital-logo.webp",
  "brand/logo-hindi.png": "assets/branding/pankaj-ent-hospital-logo-hindi.png",
  "brand/mark.webp": "assets/branding/pankaj-ent-hospital-mark.webp",
  "brand/ayushman-pmjay.webp": "assets/originals/branding/3557-ayushman-yojna-logo.webp",
  "brand/nabh.webp": "assets/originals/branding/3448-nabh-logo.webp",
};
const INSURERS = {
  "pmjay": "1244-Empanelment-Logo.svg", "alankit": "1245-Empanelment-Logo-1.svg", "ericson-tpa": "1249-Empanelment-Logo-2.svg",
  "unidentified-v": "1250-Empanelment-Logo-3.svg", "unitedhealthcare-parekh": "1254-Empanelment-Logo-4.svg", "chola-ms": "1255-Empanelment-Logo-5.svg",
  "cigna-ttk": "1257-Empanelment-Logo-6.svg", "iffco-tokio": "1259-Empanelment-Logo-7.svg", "e-meditek": "1260-Empanelment-Logo-8.svg",
  "reliance-general": "1264-Empanelment-Logo-9.svg", "bajaj-allianz": "1265-Empanelment-Logo-10.svg", "icici-lombard": "1266-Empanelment-Logo-11.svg",
};
const VIDEOS = {
  "dr-pankaj-introduction.mp4": "media-pack/dr-pankaj-srivastava-introduction.mp4",
  "vertigo-clinic.mp4": "media-pack/vertigo-clinic-walkthrough.mp4",
  "speech-therapy.mp4": "media-pack/speech-therapy-session.mp4",
  "ent-endoscopy.mp4": "media-pack/ent-endoscopy-view.mp4",
  "opd-consultation.mp4": "media-pack/opd-consultation-clip.mp4",
  "hearing-aids.mp4": "media-pack/mobile-friendly-hearing-aids.mp4",
  // Held back until a corrected version is approved (old address, NABH branding): "csom-ear-discharge.mp4": "media-pack/chronic-ear-discharge-csom.mp4",
};

const manifest = {};
async function main() {
  if (!fs.existsSync(SRC)) throw new Error(`Source folder not found: ${SRC}`);
  for (const [name, [rel, kind]] of Object.entries(IMAGES)) {
    const file = path.join(SRC, rel);
    if (!fs.existsSync(file)) { console.warn("missing", rel); continue; }
    const img = sharp(file);
    const meta = await img.metadata();
    for (const w of WIDTHS) {
      const dir = path.join(OUT, `w${w}`);
      fs.mkdirSync(dir, { recursive: true });
      const target = path.join(dir, `${name}.webp`);
      if (fs.existsSync(target) && !process.env.FORCE_ASSETS) continue; // FORCE_ASSETS=1 re-encodes existing files
      // Small originals are enlarged at most 2x with a good filter (smoother than the browser's own scaling; it
      // cannot add detail that the photograph does not have). A light sharpen restores edge contrast.
      const width = Math.min(w, (meta.width ?? w) * ((meta.width ?? w) < 900 ? 2 : 1));
      await sharp(file).resize({ width, kernel: "lanczos3" }).sharpen({ sigma: 0.6, m1: 0.4, m2: 1.6 }).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(target);
    }
    manifest[name] = { src: `/media/${name}.webp`, width: meta.width, height: meta.height, kind, source: rel };
  }
  for (const [out, rel] of Object.entries(STATIC)) copy(rel, path.join(OUT, out));
  for (const [slug, f] of Object.entries(INSURERS)) copy(`assets/originals/icons/${f}`, path.join(OUT, "insurers", `${slug}.svg`));
  for (const [out, rel] of Object.entries(VIDEOS)) copy(rel, path.join(OUT, "video", out));
  // PWA icons generated from the original logo mark (source is only 73x62 px; a high-resolution logo is requested from the client)
  const mark = path.join(SRC, STATIC["brand/mark.webp"]);
  for (const size of [192, 512]) {
    const inner = Math.round(size * 0.62);
    const buf = await sharp(mark).resize({ width: inner, height: inner, fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 }, kernel: "lanczos3" }).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: "#ffffff" } }).composite([{ input: buf, gravity: "center" }]).png().toFile(path.join("public", `icon-${size}.png`));
  }
  await sharp(mark).resize(48, 48, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toFile(path.join("public", "favicon-48.png"));
  fs.writeFileSync(path.resolve("src/content/media-manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`images: ${Object.keys(manifest).length}`);
}
function copy(rel, target) {
  const file = path.join(SRC, rel);
  if (!fs.existsSync(file)) { console.warn("missing", rel); return; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) fs.copyFileSync(file, target);
}
main().catch((e) => { console.error(e); process.exit(1); });
