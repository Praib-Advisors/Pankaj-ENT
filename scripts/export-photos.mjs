// Exports the selected November 2026 hospital photo-shoot images into public/media as responsive WebP.
// Originals are only read, never modified. One source frame per published image (no duplicate or burst copies).
//   PHOTO_SHOOT_DIR="C:/Users/<you>/Desktop/pr data/new" node scripts/export-photos.mjs
//   node scripts/export-photos.mjs "<shoot folder>" photo-name   (export one photo only)
// iPhone HEIC files are decoded with ffmpeg (must be on PATH) into a temporary PNG first.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const SRC = process.argv[2] || process.env.PHOTO_SHOOT_DIR;
if (!SRC || !fs.existsSync(SRC)) { console.error("Set PHOTO_SHOOT_DIR to the photo-shoot folder (DSC_*.JPG and iphone/*.HEIC)."); process.exit(1); }
const OUT = path.resolve("public/media");
const WIDTHS = [480, 828, 1200, 1920];

// name -> source file, crop (fractions of the upright frame: left, top, width, height), restrained corrections.
// wb: partial grey-world white balance (only for rooms with neutral walls; never for the green audiometry booth).
// lift: brightness multiplier for under-exposed frames. Faces, equipment and signage stay inside every crop.
export const PHOTOS = {
  "photo-ent-examination": { file: "DSC_4340.JPG", wb: true, alt: "Dr. Pankaj Srivastava examining a patient's ear with an otoscope in the ENT consultation room" },
  "photo-consultation": { file: "DSC_4364.JPG", wb: true, alt: "Dr. Pankaj Srivastava explaining findings to a patient at his consultation desk" },
  "photo-director-desk": { file: "DSC_4348.JPG", wb: true, lift: 1.12, alt: "Dr. Pankaj Srivastava signing papers at his desk in the consultation room" },
  "photo-director": { file: "DSC_4357.JPG", wb: true, crop: [0.235, 0, 0.533, 1], alt: "Dr. Pankaj Srivastava, Director, in his ENT consultation room" },
  "photo-team": { file: "DSC_4368.JPG", wb: true, alt: "Dr. Pankaj Srivastava with members of the Pankaj ENT Hospital team" },
  "photo-head-light-exam": { file: "DSC_4361.JPG", wb: true, alt: "ENT examination using an LED headlight" },
  "photo-reception": { file: "DSC_4311.JPG", alt: "Reception desk of Pankaj ENT Hospital" },
  "photo-entrance": { file: "DSC_4310.JPG", lift: 1.08, alt: "Glass entrance doors leading into the hospital lobby" },
  "photo-lobby": { file: "DSC_4307.JPG", lift: 1.04, alt: "Ground-floor lobby with the registration counter and seating" },
  "photo-waiting-hall": { file: "DSC_4315.JPG", alt: "OPD waiting hall with patient seating" },
  "photo-lounge": { file: "DSC_4392.JPG", wb: true, alt: "Lounge with the hospital's certificates and awards" },
  "photo-ward": { file: "DSC_4389.JPG", wb: true, alt: "In-patient room with an electric bed and bedside monitoring" },
  "photo-audiometry": { file: "iphone/IMG_6358.HEIC", crop: [0, 0.111, 1, 0.889], alt: "Audiologist conducting a hearing test in the sound-treated audiometry booth" },
  "photo-audiometer": { file: "iphone/IMG_6365.HEIC", crop: [0, 0.3, 1, 0.5625], alt: "Audiometer console used for hearing tests" },
  "photo-hearing-aid-counselling": { file: "DSC_4328.JPG", wb: true, alt: "Hearing-aid counselling at the audiology desk" },
  "photo-hearing-aid-fitting": { file: "DSC_4324.JPG", wb: true, alt: "Behind-the-ear hearing aid fitted on a patient" },
  // Facility cards (Dec 2026): replace low-resolution stock pictures. The TPA crop leaves out the tariff (price) board.
  "photo-voice-clinic": { file: "DSC_4371.JPG", wb: true, crop: [0, 0, 1, 0.56], alt: "Stroboscopy and endoscopy unit used in the voice clinic" },
  "photo-allergy-exam": { file: "DSC_4362.JPG", wb: true, crop: [0.1, 0, 0.72, 0.92], alt: "Nose and sinus examination with an LED headlight" },
  "photo-tpa-desk": { file: "DSC_4302.JPG", crop: [0.38, 0.1, 0.61, 0.83], alt: "Scope of services and TPA empanelled list boards at the hospital" },
  // Treatment and department cards that had low-resolution pictures (Dec 2026). One frame per card, no repeats.
  "photo-ot-table": { file: "DSC_4380.JPG", wb: true, alt: "Operation table under the surgical lights in the ENT operation theatre" },
  "photo-ot-ready": { file: "DSC_4374.JPG", wb: true, alt: "ENT operation theatre prepared for surgery" },
  "photo-ot-lights": { file: "DSC_4378.JPG", wb: true, crop: [0.15, 0, 0.7, 0.62], alt: "Surgical lights over the operation table" },
  "photo-endoscopy-tower": { file: "DSC_4370.JPG", wb: true, crop: [0, 0.18, 1, 0.6], alt: "ENT endoscopy tower with camera, light source and monitor" },
  "photo-consultation-room": { file: "DSC_4338.JPG", wb: true, alt: "Dr. Pankaj Srivastava talking with a patient in the ENT consultation room" },
  "photo-strobe-unit": { file: "DSC_4371.JPG", wb: true, crop: [0, 0.42, 1, 0.5], alt: "Light source and camera units of the stroboscopy and endoscopy system" },
  "photo-medical-store-sign": { file: "DSC_4306.JPG", crop: [0.68, 0.34, 0.26, 0.24], alt: "Sign pointing to the hospital medical store" },
  "photo-endoscopy-unit": { file: "DSC_4372.JPG", wb: true, alt: "ENT endoscopy unit with the HD camera tower and examination chair" },
  "photo-operation-theatre": { file: "DSC_4379.JPG", wb: true, alt: "Operation theatre with operating table and ceiling lights" },
  "photo-exterior": { file: "iphone/IMG_6312.HEIC", crop: [0, 0.08, 1, 0.889], alt: "Pankaj ENT Hospital building, Singar Nagar, Alambagh" },
};

function decode(file) {
  const full = path.join(SRC, file);
  if (!/\.heic$/i.test(file)) return full;
  const tmp = path.join(os.tmpdir(), `pent-${path.basename(file, path.extname(file))}.png`);
  if (!fs.existsSync(tmp)) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", full, "-frames:v", "1", "-update", "1", tmp]);
  return tmp;
}

async function prepare(spec) {
  const input = decode(spec.file);
  const upright = await sharp(input).rotate().toBuffer();
  const meta = await sharp(upright).metadata();
  let img = sharp(upright);
  let w = meta.width, h = meta.height;
  if (spec.crop) {
    const [l, t, cw, ch] = spec.crop;
    const box = { left: Math.round(l * w), top: Math.round(t * h), width: Math.round(cw * w), height: Math.round(ch * h) };
    img = sharp(await img.extract(box).toBuffer());
    w = box.width; h = box.height;
  }
  if (spec.wb) {
    // Partial grey-world correction, clamped to ±6% per channel, to remove the camera's cool cast while keeping skin tones natural.
    const st = await img.clone().resize(400).stats();
    const m = st.channels.slice(0, 3).map((c) => c.mean);
    const grey = (m[0] + m[1] + m[2]) / 3;
    const gains = m.map((c) => Math.min(1.06, Math.max(0.94, Math.sqrt(grey / c))));
    img = sharp(await img.linear(gains, [0, 0, 0]).toBuffer());
  }
  if (spec.lift) img = sharp(await img.modulate({ brightness: spec.lift }).toBuffer());
  return { buf: await img.toBuffer(), width: w, height: h };
}

const manifestPath = path.resolve("src/content/media-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const ONLY = process.argv[3];
for (const [name, spec] of Object.entries(PHOTOS)) {
  if (ONLY && name !== ONLY) continue;
  const { buf, width, height } = await prepare(spec);
  for (const target of WIDTHS) {
    const dir = path.join(OUT, `w${target}`);
    fs.mkdirSync(dir, { recursive: true });
    // Never upscale: small buckets are downscaled, larger buckets are capped at the source width.
    await sharp(buf).resize({ width: Math.min(target, width), kernel: "lanczos3" }).sharpen({ sigma: 0.5, m1: 0.3, m2: 1.2 })
      .webp({ quality: target >= 1200 ? 80 : 82, effort: 6, smartSubsample: true }).toFile(path.join(dir, `${name}.webp`));
  }
  manifest[name] = { src: `/media/${name}.webp`, width, height, kind: "photo", source: `photo-shoot-2026-11/${spec.file}`, alt: spec.alt };
  console.log(name, `${width}x${height}`, spec.file);
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
