// Exports the designed home-hero banner artwork to responsive WebP (never upscaled) and records it in the media manifest.
//   node scripts/export-hero-banners.mjs <desktop-file> [mobile-file]
// Expected artwork: desktop 1920×900, mobile 1080×1350. The source files are only read.
// After replacing the artwork, update the width/height and the painted-button link boxes in HERO_BANNER_EN
// (src/app/[lang]/page.tsx); set `mobile` there once a mobile file has been exported.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [desktop, mobile] = process.argv.slice(2);
if (!desktop) { console.error("Usage: node scripts/export-hero-banners.mjs <desktop-file> [mobile-file]"); process.exit(1); }
const WIDTHS = [480, 828, 1200, 1920];
const manifestPath = path.resolve("src/content/media-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

async function exportArt(file, name) {
  if (!fs.existsSync(file)) throw new Error(`Not found: ${file}`);
  const meta = await sharp(file).rotate().metadata();
  for (const w of WIDTHS) {
    const out = path.resolve(`public/media/w${w}/${name}.webp`);
    // Artwork contains text: high quality and no chroma subsampling keep lettering crisp.
    await sharp(file).rotate().resize({ width: Math.min(w, meta.width), kernel: "lanczos3" })
      .webp({ quality: 88, effort: 6, smartSubsample: true, nearLossless: false }).toFile(out);
    console.log(`${name} w${w}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
  }
  manifest[name] = { src: `/media/${name}.webp`, width: meta.width, height: meta.height, kind: "banner", source: path.basename(file) };
  console.log(`${name}: ${meta.width}×${meta.height}`);
}

await exportArt(desktop, "banner-hero-en");
if (mobile) await exportArt(mobile, "banner-hero-en-mobile");
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
