// Removes the English text from the desktop hero artwork, keeping its background, wave and photograph, so the same
// banner can be re-lettered in another language (see render.mjs). Each text box is refilled column by column by linear
// interpolation between the background just above and just below it; the left panel is a smooth gradient, so this
// leaves no visible seams.
//   node scripts/hero-banners/clean-plate.mjs <english-desktop-banner> <out.png> [full|buttons]
// "buttons" removes only the buttons and director line (the original pill and headline are kept).
import sharp from "sharp";

const [src, out, mode = "full"] = process.argv.slice(2);
if (!src || !out) { console.error("Usage: node scripts/hero-banners/clean-plate.mjs <banner> <out.png>"); process.exit(1); }

// [x0, y0, x1, y1] in the 1920×800 artwork, with margin for shadows and anti-aliasing.
const BOXES = [
  [44, 146, 886, 300],   // hospital-name pill (incl. drop shadow)
  [190, 318, 760, 474],  // headline + underline
  [30, 500, 862, 592],   // the two buttons
  [44, 622, 430, 702],   // director line
];

const boxes = mode === "buttons" ? BOXES.slice(2) : BOXES;
const img = sharp(src).removeAlpha();
const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H, channels: C } = info;
if (W !== 1920 || H !== 800) throw new Error(`Expected 1920×800 artwork, got ${W}×${H}`);
const px = (x, y, c) => data[(y * W + x) * C + c];
const avg = (x, ys) => [0, 1, 2].map((c) => ys.reduce((s, y) => s + px(x, y, c), 0) / ys.length);

for (const [x0, y0, x1, y1] of boxes) {
  for (let x = x0; x <= x1; x++) {
    const top = avg(x, [y0 - 6, y0 - 5, y0 - 4, y0 - 3]);
    const bot = avg(x, [y1 + 3, y1 + 4, y1 + 5, y1 + 6]);
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0);
      for (let c = 0; c < 3; c++) data[(y * W + x) * C + c] = Math.round(top[c] * (1 - t) + bot[c] * t);
    }
  }
}
await sharp(data, { raw: { width: W, height: H, channels: C } }).png().toFile(out);
console.log("clean plate:", out);
