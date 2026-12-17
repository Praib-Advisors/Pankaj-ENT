// Custom next/image loader: maps /media/<name>.webp to pre-generated responsive variants
// produced by scripts/copy-assets.mjs. Any other URL (R2 uploads, SVG, brand files) is returned unchanged.
const WIDTHS = [480, 828, 1200, 1920];
// Phones keep /media in their cache (browser and service worker): raise this number whenever any file is regenerated.
const VERSION = 11;

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  const match = /^\/media\/([a-z0-9-]+)\.webp$/.exec(src);
  if (!match) return src;
  const bucket = WIDTHS.find((w) => w >= width) ?? 1920;
  return `/media/w${bucket}/${match[1]}.webp?v=${VERSION}`;
}
