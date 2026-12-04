// usage: node sheet.mjs out.jpg cols tileW file1 file2 ...  (labels each tile)
import sharp from "sharp";
const [out, cols, tw, ...files] = process.argv.slice(2);
const C = +cols, W = +tw, H = Math.round(W * 0.75), LH = 22;
const tiles = await Promise.all(files.map(async (f) => {
  const img = await sharp(f).rotate().resize(W, H, { fit: "contain", background: "#222" }).toBuffer();
  const label = f.split(/[\/]/).pop().replace(/[<&>]/g, "");
  const svg = Buffer.from(`<svg width="${W}" height="${LH}"><rect width="100%" height="100%" fill="#fff"/><text x="4" y="16" font-size="14" font-family="Arial">${label}</text></svg>`);
  return sharp({ create: { width: W, height: H + LH, channels: 3, background: "#fff" } }).composite([{ input: svg, top: 0, left: 0 }, { input: img, top: LH, left: 0 }]).jpeg().toBuffer();
}));
const rows = Math.ceil(tiles.length / C);
await sharp({ create: { width: C * W, height: rows * (H + LH), channels: 3, background: "#fff" } })
  .composite(tiles.map((t, i) => ({ input: t, left: (i % C) * W, top: Math.floor(i / C) * (H + LH) }))).jpeg({ quality: 80 }).toFile(out);
console.log(out);
