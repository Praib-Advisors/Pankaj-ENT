// A4 PDF generation for the appointment slip and payment receipt. Pure JavaScript (pdf-lib + fontkit): runs in the browser
// when the patient or staff press "Download", and in Node for tests and sample documents. No server-side browser.
//
// Text is shaped with fontkit and every glyph is placed at its shaped position, so Hindi (Devanagari) conjuncts, vowel signs
// and marks render correctly — pdf-lib's own drawText ignores glyph positioning and breaks Devanagari. Glyphs go through the
// font's subset encoder, so the text stays selectable/searchable (ToUnicode) and fonts are embedded as small subsets.
import regeneratorRuntime from "regenerator-runtime";
import fontkit from "@pdf-lib/fontkit";
import {
  PDFDocument, PDFHexString, PDFName, PDFOperator, PDFOperatorNames, PDFString, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB,
  beginText, endText, popGraphicsState, pushGraphicsState, setFillingRgbColor, setFontAndSize, setTextMatrix, showText,
} from "pdf-lib";
import {
  docDate, docStamp, docTime, docWeekday, genderText, label, methodText, paymentStateText, qrMatrix, receiptMethodShort, receiptMethodText, rupees, slipTimeText, statusText, statusTone,
  type DocLang, type HospitalDoc, type ReceiptDoc, type SlipDoc,
} from "./model";

// fontkit's Indic shaper (Hindi) was compiled with regenerator; it needs the runtime as a global.
(globalThis as { regeneratorRuntime?: unknown }).regeneratorRuntime ??= regeneratorRuntime;

export type FontFile = "Poppins-Regular.ttf" | "Poppins-SemiBold.ttf" | "Poppins-Bold.ttf" | "NotoSansDevanagari-Regular.ttf" | "NotoSansDevanagari-SemiBold.ttf";
export interface PdfAssets { font(file: FontFile): Promise<Uint8Array>; logo(lang: DocLang): Promise<Uint8Array> }

type Weight = "regular" | "semibold" | "bold";
const LATIN: Record<Weight, FontFile> = { regular: "Poppins-Regular.ttf", semibold: "Poppins-SemiBold.ttf", bold: "Poppins-Bold.ttf" };
const DEVA: Record<Weight, FontFile> = { regular: "NotoSansDevanagari-Regular.ttf", semibold: "NotoSansDevanagari-SemiBold.ttf", bold: "NotoSansDevanagari-SemiBold.ttf" };

// A4 portrait in points; 12 mm safe margins.
const W = 595.28, H = 841.89, M = 34, CW = W - 2 * M;
const C = {
  navy: rgb(0.098, 0.133, 0.451), teal: rgb(0.059, 0.561, 0.525), ink: rgb(0.1, 0.1, 0.1), body: rgb(0.27, 0.28, 0.33), muted: rgb(0.42, 0.45, 0.52),
  rule: rgb(0.84, 0.855, 0.94), tint: rgb(0.965, 0.969, 0.992), white: rgb(1, 1, 1),
  ok: rgb(0.059, 0.478, 0.255), warn: rgb(0.6, 0.36, 0), bad: rgb(0.71, 0.14, 0.09), demo: rgb(0.78, 0.1, 0.1), faint: rgb(0.93, 0.93, 0.95),
};
const TONE = { ok: C.ok, warn: C.warn, bad: C.bad, neutral: C.navy };

const isDeva = (cp: number) => (cp >= 0x0900 && cp <= 0x097f) || (cp >= 0xa8e0 && cp <= 0xa8ff) || (cp >= 0x1cd0 && cp <= 0x1cff);
const isJoiner = (cp: number) => cp === 0x200c || cp === 0x200d;

interface Fontkitish { layout(t: string): { glyphs: { id: number }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] }; unitsPerEm: number; hasGlyphForCodePoint(cp: number): boolean }
const fk = (f: PDFFont) => (f as unknown as { embedder: { font: Fontkitish } }).embedder.font;

/** Shapes and draws mixed English/Hindi text. */
class Type {
  private latin = new Map<Weight, PDFFont>();
  private deva = new Map<Weight, PDFFont>();
  private keys = new WeakMap<PDFPage, Map<PDFFont, PDFName>>();
  constructor(private pdf: PDFDocument, private assets: PdfAssets) {}

  async load(weights: Weight[], hindi: boolean) {
    for (const w of weights) {
      if (!this.latin.has(w)) this.latin.set(w, await this.pdf.embedFont(await this.assets.font(LATIN[w]), { subset: true }));
      if (hindi && !this.deva.has(w)) {
        const existing = [...this.deva.entries()].find(([k]) => DEVA[k] === DEVA[w])?.[1];
        this.deva.set(w, existing ?? await this.pdf.embedFont(await this.assets.font(DEVA[w]), { subset: true }));
      }
    }
  }

  /** Splits text into runs of one font: Devanagari letters use Noto Sans Devanagari, everything else Poppins. */
  private runs(text: string, w: Weight): { font: PDFFont; text: string }[] {
    const latin = this.latin.get(w)!; const deva = this.deva.get(w);
    const out: { font: PDFFont; text: string }[] = [];
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      let font = latin;
      if (deva && isDeva(cp)) font = deva;
      else if (deva && (isJoiner(cp) || cp === 0x20 || /[\d.,:()\-–—/]/.test(ch)) && out.length && out[out.length - 1]!.font === deva && fk(deva).hasGlyphForCodePoint(cp)) font = deva;
      const last = out[out.length - 1];
      if (last && last.font === font) last.text += ch; else out.push({ font, text: ch });
    }
    return out;
  }

  private shape(font: PDFFont, text: string, size: number) {
    const f = fk(font);
    const hex = font.encodeText(text).toString().slice(1, -1); // registers the glyphs in the subset; "<0012...>" → ids
    const run = f.layout(text);
    const s = size / f.unitsPerEm;
    return run.glyphs.map((_, i) => ({ hex: hex.slice(i * 4, i * 4 + 4), dx: run.positions[i]!.xOffset * s, dy: run.positions[i]!.yOffset * s, adv: run.positions[i]!.xAdvance * s }));
  }

  width(text: string, size: number, w: Weight = "regular"): number {
    let total = 0;
    for (const r of this.runs(text, w)) { const f = fk(r.font); const run = f.layout(r.text); total += run.positions.reduce((n, p) => n + p.xAdvance, 0) * (size / f.unitsPerEm); }
    return total;
  }

  private key(page: PDFPage, font: PDFFont): PDFName {
    let m = this.keys.get(page); if (!m) { m = new Map(); this.keys.set(page, m); }
    let k = m.get(font); if (!k) { k = page.node.newFontDictionary(font.name, font.ref); m.set(font, k); }
    return k;
  }

  /** Draws text with its baseline at y. `align` positions it relative to x. Rotation (degrees) is used only for the demo mark. */
  draw(page: PDFPage, text: string, x: number, y: number, o: { size: number; weight?: Weight; color?: RGB; align?: "left" | "right" | "center"; rotate?: number } ): number {
    const w = o.weight ?? "regular";
    const width = this.width(text, o.size, w);
    const cx = o.align === "right" ? x - width : o.align === "center" ? x - width / 2 : x;
    const rad = ((o.rotate ?? 0) * Math.PI) / 180; const cos = Math.cos(rad), sin = Math.sin(rad);
    const col = o.color ?? C.ink;
    const ops = [pushGraphicsState(), setFillingRgbColor(col.red, col.green, col.blue), beginText()];
    let pen = 0;
    for (const r of this.runs(text, w)) {
      const deva = [...this.deva.values()].includes(r.font);
      // Devanagari glyphs are reordered by shaping, so each Hindi word carries its original Unicode text (ActualText)
      // for copy and search. Spaces stay outside the spans so word boundaries are kept.
      const parts = deva ? r.text.split(/( +)/).filter(Boolean) : [r.text];
      ops.push(setFontAndSize(this.key(page, r.font), o.size));
      for (const part of parts) {
        const span = deva && part.trim() !== "";
        if (span) ops.push(PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [PDFName.of("Span"), this.pdf.context.obj({ ActualText: PDFHexString.fromText(part) }) as unknown as PDFName]));
        // Glyph positions are absolute, so they are emitted left to right; text extractors then never see a backward jump
        // (marks such as the anusvara sit left of the preceding glyph's origin) that would split a word.
        const placed = this.shape(r.font, part, o.size).map((g) => { const at = { hex: g.hex, lx: pen + g.dx, ly: g.dy }; pen += g.adv; return at; });
        if (deva) placed.sort((p, q) => p.lx - q.lx);
        for (const g of placed) ops.push(setTextMatrix(cos, sin, -sin, cos, cx + g.lx * cos - g.ly * sin, y + g.lx * sin + g.ly * cos), showText(PDFHexString.of(g.hex)));
        if (span) ops.push(PDFOperator.of(PDFOperatorNames.EndMarkedContent));
      }
    }
    ops.push(endText(), popGraphicsState());
    page.pushOperators(...ops);
    return width;
  }

  /** Word-wraps to maxWidth (falls back to breaking long words). */
  wrap(text: string, size: number, maxWidth: number, w: Weight = "regular"): string[] {
    const lines: string[] = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (this.width(next, size, w) <= maxWidth) { line = next; continue; }
        if (line) lines.push(line);
        if (this.width(word, size, w) <= maxWidth) { line = word; continue; }
        let part = "";
        for (const ch of word) { if (this.width(part + ch, size, w) > maxWidth && part) { lines.push(part); part = ""; } part += ch; }
        line = part;
      }
      lines.push(line);
    }
    return lines;
  }
}

function roundRect(page: PDFPage, x: number, top: number, w: number, h: number, r: number, o: { fill?: RGB; border?: RGB; borderWidth?: number }) {
  const path = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
  page.drawSvgPath(path, { x, y: top, color: o.fill, borderColor: o.border, borderWidth: o.border ? o.borderWidth ?? 0.8 : 0 });
}
function link(pdf: PDFDocument, page: PDFPage, x: number, y: number, w: number, h: number, url: string) {
  const annot = pdf.context.register(pdf.context.obj({ Type: "Annot", Subtype: "Link", Rect: [x, y, x + w, y + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(url) } }));
  page.node.addAnnot(annot);
}
function drawQr(page: PDFPage, text: string, x: number, top: number, size: number) {
  const m = qrMatrix(text); const n = m.length; const quiet = 2; const cell = size / (n + quiet * 2);
  page.drawRectangle({ x, y: top - size, width: size, height: size, color: C.white });
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!m[r]![c]) { c++; continue; }
      let e = c; while (e < n && m[r]![e]) e++;
      page.drawRectangle({ x: x + (quiet + c) * cell, y: top - (quiet + r + 1) * cell, width: (e - c) * cell + 0.05, height: cell + 0.05, color: rgb(0, 0, 0) });
      c = e;
    }
  }
}

/** Shared page furniture: letterhead, footer, page numbers, demo mark and the page-break cursor. */
class Doc {
  pdf!: PDFDocument; t!: Type; logo!: PDFImage; pages: PDFPage[] = []; page!: PDFPage; y = 0;
  constructor(private lang: DocLang, private hospital: HospitalDoc, private reference: string, private demo: boolean) {}
  get L() { return (k: Parameters<typeof label>[1]) => label(this.lang, k); }

  async init(assets: PdfAssets, title: string, subject: string) {
    this.pdf = await PDFDocument.create();
    this.pdf.registerFontkit(fontkit);
    this.t = new Type(this.pdf, assets);
    await this.t.load(["regular", "semibold", "bold"], true);
    this.logo = await this.pdf.embedPng(await assets.logo(this.lang));
    this.pdf.setTitle(title); this.pdf.setSubject(subject); this.pdf.setAuthor(this.hospital.name); this.pdf.setCreator(this.hospital.name);
    this.pdf.setProducer("Pankaj ENT Hospital appointment system"); this.pdf.setLanguage(this.lang === "hi" ? "hi-IN" : "en-IN");
    this.pdf.setCreationDate(new Date()); this.pdf.setKeywords([this.reference]);
    this.newPage(true);
  }

  newPage(first: boolean) {
    this.page = this.pdf.addPage([W, H]); this.pages.push(this.page);
    if (this.demo) this.demoMark();
    this.y = first ? this.letterhead() : this.continuation();
  }
  /** Ensures `h` points remain above the footer; otherwise continues on a new page. */
  need(h: number) { if (this.y + h > H - 92) this.newPage(false); }
  /** PDF y coordinate for a distance from the top. */
  Y(top: number) { return H - top; }

  private letterhead(): number {
    const { t, page, hospital: h } = this; const top = M;
    const logoH = 50; const logoW = (this.logo.width / this.logo.height) * logoH;
    page.drawImage(this.logo, { x: M, y: this.Y(top + logoH), width: logoW, height: logoH });
    const R = W - M; let y = top + 15;
    t.draw(page, h.name, R, this.Y(y), { size: 19, weight: "bold", color: C.navy, align: "right" });
    y += 6;
    if (h.tagline) { y += 11; t.draw(page, h.tagline, R, this.Y(y), { size: 8.5, color: C.teal, align: "right", weight: "semibold" }); }
    for (const line of h.addressLines) { y += 11.5; t.draw(page, line, R, this.Y(y), { size: 8.5, color: C.body, align: "right" }); }
    const contact = (parts: { text: string; url?: string }[]) => {
      y += 11.5; const sep = "  ·  "; let x = R;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]!; const w = t.width(p.text, 8.5);
        t.draw(page, p.text, x, this.Y(y), { size: 8.5, color: p.url ? C.navy : C.body, align: "right" });
        if (p.url) link(this.pdf, page, x - w, this.Y(y) - 2.5, w, 11, p.url);
        x -= w;
        if (i > 0) { x -= t.draw(page, sep, x, this.Y(y), { size: 8.5, color: C.muted, align: "right" }); }
      }
    };
    contact([{ text: `${this.L("phone")}: ${h.phoneDisplay}`, url: `tel:${h.phone}` }, ...(h.landlineDisplay ? [{ text: h.landlineDisplay, url: h.landline ? `tel:${h.landline}` : undefined }] : []), ...(h.landline2Display ? [{ text: h.landline2Display, url: h.landline2 ? `tel:${h.landline2}` : undefined }] : [])]);
    contact([{ text: `${this.L("whatsapp")}: ${h.whatsappDisplay}`, url: `https://wa.me/${h.whatsapp}` }, { text: h.email, url: `mailto:${h.email}` }]);
    contact([{ text: `${this.L("helpline")}: ${h.phoneDisplay}`, url: `tel:${h.phone}` }, { text: h.websiteDisplay, url: h.website }]);
    const bottom = Math.max(top + logoH, y) + 9;
    page.drawLine({ start: { x: M, y: this.Y(bottom) }, end: { x: W - M, y: this.Y(bottom) }, thickness: 1.4, color: C.navy });
    page.drawLine({ start: { x: M, y: this.Y(bottom + 2.6) }, end: { x: W - M, y: this.Y(bottom + 2.6) }, thickness: 0.6, color: C.teal });
    return bottom + 18;
  }
  private continuation(): number {
    const logoH = 26; const logoW = (this.logo.width / this.logo.height) * logoH;
    this.page.drawImage(this.logo, { x: M, y: this.Y(M + logoH), width: logoW, height: logoH });
    this.t.draw(this.page, `${this.L("bookingNo")}: ${this.reference}`, W - M, this.Y(M + 17), { size: 9, color: C.body, align: "right" });
    this.page.drawLine({ start: { x: M, y: this.Y(M + logoH + 7) }, end: { x: W - M, y: this.Y(M + logoH + 7) }, thickness: 0.8, color: C.rule });
    return M + logoH + 24;
  }
  private demoMark() {
    this.t.draw(this.page, "DEMONSTRATION SAMPLE", W / 2 - 180, H / 2 - 120, { size: 46, weight: "bold", color: C.faint, rotate: 35 });
  }

  /** Footer on every page, with "Page n of N". Called once all pages exist. */
  finish(extraNote?: string | null) {
    const { t, hospital: h } = this; const total = this.pages.length;
    this.pages.forEach((page, i) => {
      if (this.demo) {
        roundRect(page, M, this.Y(14), CW, 15, 3, { fill: rgb(1, 0.94, 0.94), border: C.demo, borderWidth: 0.6 });
        t.draw(page, label(this.lang, "demo"), W / 2, this.Y(24.5), { size: 7.5, weight: "bold", color: C.demo, align: "center" });
      }
      let y = H - M - 40;
      page.drawLine({ start: { x: M, y: this.Y(y) }, end: { x: W - M, y: this.Y(y) }, thickness: 0.6, color: C.rule });
      y += 13; t.draw(page, label(this.lang, "thanks"), W / 2, this.Y(y), { size: 9, weight: "semibold", color: C.navy, align: "center" });
      y += 11.5;
      const contact = `${h.websiteDisplay}  ·  ${label(this.lang, "helpline")}: ${h.phoneDisplay}  ·  ${h.email}`;
      t.draw(page, contact, W / 2, this.Y(y), { size: 8, color: C.body, align: "center" });
      const cw = t.width(contact, 8); link(this.pdf, page, W / 2 - cw / 2, this.Y(y) - 2.5, t.width(h.websiteDisplay, 8), 10, h.website);
      y += 11;
      t.draw(page, [extraNote, label(this.lang, "computer")].filter(Boolean).join(" "), W / 2, this.Y(y), { size: 7.2, color: C.muted, align: "center" });
      t.draw(page, `${label(this.lang, "page")} ${i + 1} ${label(this.lang, "of")} ${total}`, W - M, this.Y(H - M + 4), { size: 7.2, color: C.muted, align: "right" });
    });
  }

  // ───────── building blocks ─────────
  heading(text: string) {
    this.need(40);
    const y = this.y + 11;
    this.page.drawRectangle({ x: M, y: this.Y(y + 2), width: 3, height: 12.5, color: C.teal });
    this.t.draw(this.page, text, M + 9, this.Y(y + 0.5), { size: 11, weight: "semibold", color: C.navy });
    this.page.drawLine({ start: { x: M, y: this.Y(y + 6) }, end: { x: W - M, y: this.Y(y + 6) }, thickness: 0.6, color: C.rule });
    this.y = y + 14;
  }
  /** Label-above-value cells in a grid. A cell with `full` spans the row. */
  grid(cells: { k: string; v: string; sub?: string | null; full?: boolean; span?: number }[], cols = 3, width = CW, x0 = M) {
    const gap = 14; const colW = (width - gap * (cols - 1)) / cols;
    let col = 0; let rowH = 0; let rowTop = this.y;
    const flush = () => { if (col > 0) { this.y = rowTop + rowH + 3; col = 0; rowH = 0; rowTop = this.y; } };
    for (const c of cells) {
      const span = c.full ? cols : Math.min(c.span ?? 1, cols);
      if (col + span > cols) flush();
      const w = colW * span + gap * (span - 1);
      const lines = this.t.wrap(c.v || "—", 10.2, w, "semibold");
      const subLines = c.sub ? this.t.wrap(c.sub, 8.5, w) : [];
      const h = 9 + lines.length * 12.5 + subLines.length * 10.5;
      if (col === 0) { this.need(h + 6); rowTop = this.y; }
      const x = x0 + col * (colW + gap);
      this.t.draw(this.page, c.k, x, this.Y(rowTop + 7), { size: 8, color: C.muted });
      lines.forEach((l, i) => this.t.draw(this.page, l, x, this.Y(rowTop + 19 + i * 12.5), { size: 10.2, weight: "semibold", color: C.ink }));
      subLines.forEach((l, i) => this.t.draw(this.page, l, x, this.Y(rowTop + 19 + lines.length * 12.5 + i * 10.5 - 2), { size: 8.5, color: C.body }));
      rowH = Math.max(rowH, h);
      col += span;
      if (col >= cols) flush();
    }
    flush();
    this.y += 3;
  }
  badge(text: string, tone: keyof typeof TONE, right: number, top: number) {
    const w = this.t.width(text, 8.8, "bold") + 20;
    roundRect(this.page, right - w, this.Y(top), w, 19, 9.5, { fill: C.white, border: TONE[tone], borderWidth: 1.1 });
    this.t.draw(this.page, text, right - w / 2, this.Y(top + 13), { size: 8.8, weight: "bold", color: TONE[tone], align: "center" });
    return w;
  }
  /** Reference strip: up to three label/value columns in a light box. */
  strip(items: { k: string; v: string; big?: boolean }[]) {
    const h = 41; this.need(h + 10);
    const top = this.y;
    roundRect(this.page, M, this.Y(top), CW, h, 6, { fill: C.tint, border: C.rule });
    // The first (booking/receipt number) column is wider so the number never crowds its neighbours.
    const widths = items.map((_, i) => (i === 0 ? CW * 0.36 : (CW * 0.64) / (items.length - 1)));
    let left = M;
    items.forEach((it, i) => {
      const x = left + 14;
      if (i > 0) this.page.drawLine({ start: { x: left, y: this.Y(top + 9) }, end: { x: left, y: this.Y(top + h - 9) }, thickness: 0.6, color: C.rule });
      left += widths[i]!;
      this.t.draw(this.page, it.k, x, this.Y(top + 14), { size: 7.8, color: C.muted });
      this.t.draw(this.page, it.v, x, this.Y(top + (it.big ? 32 : 30)), { size: it.big ? 14 : 8.9, weight: it.big ? "bold" : "semibold", color: it.big ? C.navy : C.ink });
    });
    this.y = top + h + 10;
  }
  /** Amount table: label left, value right; `strong` rows are bold with a rule above. */
  amounts(rows: { k: string; v: string; strong?: boolean; color?: RGB }[], x0: number, width: number) {
    for (const r of rows) {
      this.need(16);
      if (r.strong) this.page.drawLine({ start: { x: x0, y: this.Y(this.y + 1) }, end: { x: x0 + width, y: this.Y(this.y + 1) }, thickness: 0.6, color: C.rule });
      const y = this.y + 12;
      this.t.draw(this.page, r.k, x0, this.Y(y), { size: 9.6, weight: r.strong ? "semibold" : "regular", color: C.body });
      const lines = this.t.wrap(r.v, 9.6, width * 0.58, r.strong ? "bold" : "semibold");
      lines.forEach((l, i) => this.t.draw(this.page, l, x0 + width, this.Y(y + i * 12), { size: 9.6, weight: r.strong ? "bold" : "semibold", color: r.color ?? C.ink, align: "right" }));
      this.y += 15 + (lines.length - 1) * 12;
    }
  }
  bullets(items: string[]) {
    for (const it of items) {
      const lines = this.t.wrap(it, 9, CW - 14);
      this.need(lines.length * 12 + 3);
      this.page.drawCircle({ x: M + 3.5, y: this.Y(this.y + 8.2), size: 1.6, color: C.teal });
      lines.forEach((l, i) => this.t.draw(this.page, l, M + 12, this.Y(this.y + 11 + i * 12), { size: 9, color: C.body }));
      this.y += lines.length * 12 + 2.5;
    }
  }
  qrBlock(url: string, caption: string, x: number, top: number, size: number) {
    roundRect(this.page, x, this.Y(top), size + 16, size + 38, 6, { fill: C.white, border: C.rule });
    drawQr(this.page, url, x + 8, this.Y(top + 8), size);
    link(this.pdf, this.page, x + 8, this.Y(top + 8 + size), size, size, url);
    const lines = this.t.wrap(caption, 7.4, size + 8, "semibold");
    lines.forEach((l, i) => this.t.draw(this.page, l, x + 8 + size / 2, this.Y(top + size + 20 + i * 9.5), { size: 7.4, weight: "semibold", color: C.navy, align: "center" }));
  }
  /** Two prominent bordered boxes side by side (appointment date/time on the slip; amount/method on the receipt). */
  highlights(items: [{ k: string; big: string; sub: string; color?: RGB }, { k: string; big: string; sub: string; color?: RGB }]) {
    const bw = (CW - 12) / 2; const bh = 58; this.need(bh + 12);
    const top = this.y;
    items.forEach((it, i) => {
      const x = M + i * (bw + 12);
      roundRect(this.page, x, this.Y(top), bw, bh, 7, { fill: C.white, border: C.navy, borderWidth: 1.1 });
      this.page.drawRectangle({ x: x + 14, y: this.Y(top + 12), width: 22, height: 2, color: C.teal });
      this.t.draw(this.page, it.k.toUpperCase(), x + 40, this.Y(top + 14.5), { size: 7.8, weight: "semibold", color: C.teal });
      // Long values shrink until they fit inside the box (never cut off).
      let size = 18;
      while (size > 10 && this.t.width(it.big, size, "bold") > bw - 28) size -= 0.5;
      this.t.draw(this.page, it.big, x + 14, this.Y(top + 36), { size, weight: "bold", color: it.color ?? C.ink });
      this.t.draw(this.page, it.sub, x + 14, this.Y(top + 50), { size: 9.2, color: C.body });
    });
    this.y = top + bh + 10;
  }
  async save(): Promise<Uint8Array> { return this.pdf.save(); }
}

/** The appointment confirmation slip. Designed to fit one A4 page; long content continues on further pages. */
export async function renderSlipPdf(d: SlipDoc, assets: PdfAssets): Promise<Uint8Array> {
  const lang = d.lang; const L = (k: Parameters<typeof label>[1]) => label(lang, k);
  const doc = new Doc(lang, d.hospital, d.reference, Boolean(d.demo));
  const request = d.requestMode === "preference" && d.status === "requested";
  const title = request ? L("requestTitle") : L("slipTitle");
  await doc.init(assets, `${title} — ${d.reference}`, `${d.hospital.name} — ${title}`);
  const { t } = doc;

  // Title + status
  t.draw(doc.page, title, M, doc.Y(doc.y + 14), { size: 16.5, weight: "bold", color: C.navy });
  doc.badge(statusText(d.status, d.awaitingPayment, lang), statusTone(d.status, d.awaitingPayment), W - M, doc.y);
  doc.y += 26;

  doc.strip([{ k: L("bookingNo"), v: d.reference, big: true }, { k: L("bookedOn"), v: docStamp(d.bookedAt, lang) }, { k: L("issuedOn"), v: docStamp(d.issuedAt, lang) }]);

  // Date and time blocks (visually prominent)
  const a = d.appointment;
  doc.highlights([
    { k: L("date"), big: docDate(a.date, lang), sub: docWeekday(a.date, lang) },
    { k: L("time"), big: slipTimeText(d), sub: a.reportingTime ? `${L("reporting")}: ${docTime(a.reportingTime)} · IST` : request ? L("hospitalConfirms") : L("timezone") },
  ]);

  doc.heading(L("patientInfo"));
  const p = d.patient;
  doc.grid([
    { k: L("name"), v: p.name },
    { k: [L("age"), genderText(p.gender, lang) ? L("gender") : null].filter(Boolean).join(" / "), v: [p.age != null ? `${p.age} ${L("years")}` : "—", genderText(p.gender, lang)].filter(Boolean).join(" / ") },
    { k: L("mobile"), v: p.phone },
    { k: L("visit"), v: L(p.visitType) },
    ...(p.email ? [{ k: L("email"), v: p.email, span: 2 }] : []),
  ]);

  doc.heading(L("apptDetails"));
  doc.grid([
    { k: L("doctor"), v: a.doctor, sub: a.designation, full: true },
    { k: L("department"), v: a.department ?? L("general") },
    { k: L("consultation"), v: a.consultation },
    ...(a.room ? [{ k: L("room"), v: a.room }] : []),
    { k: L("location"), v: a.location, full: true },
  ]);

  // Payment details with the verification QR beside them
  doc.heading(L("paymentDetails"));
  const qr = 84; const tableW = CW - qr - 40;
  doc.need(qr + 50);
  const payTop = doc.y;
  const pay = d.payment; const tone = pay.state === "paid" ? C.ok : pay.state === "unpaid" || pay.state === "pending" ? C.warn : pay.state === "failed" ? C.bad : C.navy;
  const known = pay.totalPaise != null;
  doc.amounts([
    { k: L("fee"), v: known ? rupees(pay.feePaise) : L("feeTbc") },
    ...(known ? [{ k: L("total"), v: rupees(pay.totalPaise), strong: true }, { k: L("paid"), v: rupees(pay.paidPaise) }] : []),
    ...(pay.refundedPaise > 0 ? [{ k: L("refunded"), v: rupees(pay.refundedPaise) }] : []),
    ...(known ? [{ k: L("outstanding"), v: rupees(pay.outstandingPaise), strong: true }] : []),
    { k: L("method"), v: methodText(pay.method, lang) },
    { k: L("payStatus"), v: paymentStateText(pay.state, lang), color: tone },
    ...(pay.transactionRef ? [{ k: L("txn"), v: pay.transactionRef }] : []),
  ], M, tableW);
  doc.qrBlock(d.verifyUrl, L("scan"), W - M - qr - 16, payTop + 2, qr);
  doc.y = Math.max(doc.y, payTop + qr + 42) + 2;

  doc.heading(L("instructions"));
  doc.bullets(d.instructions);

  doc.finish(d.footerNote);
  return doc.save();
}

/** Payment (or refund) receipt — a separate financial document, laid out like the appointment slip. */
export async function renderReceiptPdf(r: ReceiptDoc, assets: PdfAssets): Promise<Uint8Array> {
  const lang = r.lang; const L = (k: Parameters<typeof label>[1]) => label(lang, k);
  const refund = r.kind === "refund";
  const doc = new Doc(lang, r.hospital, r.reference, Boolean(r.demo));
  const title = refund ? L("refundTitle") : L("receiptTitle");
  await doc.init(assets, `${title} — ${r.receiptNumber}`, `${r.hospital.name} — ${title}`);
  const { t } = doc;

  t.draw(doc.page, title, M, doc.Y(doc.y + 14), { size: 16.5, weight: "bold", color: C.navy });
  const verified = refund ? (lang === "hi" ? "रिफ़ंड पूर्ण" : "REFUND PROCESSED") : r.method === "online" ? (lang === "hi" ? "भुगतान सत्यापित" : "PAYMENT VERIFIED") : (lang === "hi" ? "भुगतान प्राप्त" : "PAYMENT RECEIVED");
  doc.badge(verified, refund ? "neutral" : "ok", W - M, doc.y);
  doc.y += 26;
  doc.strip([{ k: L("receiptNo"), v: r.receiptNumber, big: true }, { k: refund ? L("refundDate") : L("receiptDate"), v: docStamp(r.issuedAt, lang) }, { k: L("bookingNo"), v: r.reference }]);

  // Amount and method, as prominent as the date and time on the slip
  const method = receiptMethodText(r.method, r.providerMethod, lang);
  doc.highlights(refund
    ? [{ k: L("refundAmount"), big: rupees(r.amountPaise), sub: r.originalReceiptNumber ? `${L("originalReceipt")}: ${r.originalReceiptNumber}` : "" },
      { k: L("refundedVia"), big: receiptMethodShort(r.method, r.providerMethod, lang), sub: `${r.method === "online" ? "Razorpay · " : ""}${docStamp(r.issuedAt, lang)}` }]
    : [{ k: L("amountReceived"), big: rupees(r.receivedPaise), sub: r.outstandingPaise > 0 ? `${L("balanceDue")}: ${rupees(r.outstandingPaise)}` : L("paidInFull"), color: C.ok },
      { k: L("paidVia"), big: receiptMethodShort(r.method, r.providerMethod, lang), sub: `${r.method === "online" ? "Razorpay · " : ""}${docStamp(r.issuedAt, lang)}` }]);

  doc.heading(L("patientInfo"));
  doc.grid([
    { k: L("name"), v: r.patientName },
    { k: [L("age"), genderText(r.patientGender, lang) ? L("gender") : null].filter(Boolean).join(" / "), v: [r.patientAge != null ? `${r.patientAge} ${L("years")}` : "—", genderText(r.patientGender, lang)].filter(Boolean).join(" / ") },
    { k: L("mobile"), v: r.patientPhone },
    { k: L("visit"), v: L(r.visitType) },
  ]);

  doc.heading(L("apptDetails"));
  doc.grid([
    { k: L("doctor"), v: r.doctor, sub: r.doctorDesignation, full: true },
    { k: L("department"), v: r.department ?? L("general") },
    { k: L("consultation"), v: r.consultation },
    { k: L("date"), v: `${docDate(r.appointmentDate, lang)} (${docWeekday(r.appointmentDate, lang)})` },
    ...(r.appointmentTime ? [{ k: L("time"), v: `${r.appointmentTime} IST` }] : []),
    { k: L("location"), v: r.location, full: true },
  ]);

  doc.heading(L("paymentDetails"));
  const qr = 84; const tableW = CW - qr - 40; doc.need(qr + 50);
  const top = doc.y;
  doc.amounts(refund
    ? [{ k: L("refundAmount"), v: rupees(r.amountPaise), strong: true }, { k: L("method"), v: method }, ...(r.transactionRef ? [{ k: L("txn"), v: r.transactionRef }] : []), ...(r.providerPaymentId ? [{ k: L("rzpId"), v: r.providerPaymentId }] : []), ...(r.originalReceiptNumber ? [{ k: L("originalReceipt"), v: r.originalReceiptNumber }] : [])]
    : [
      { k: L("fee"), v: rupees(r.feePaise) },
      { k: L("total"), v: rupees(r.feePaise), strong: true },
      { k: L("received"), v: rupees(r.receivedPaise) },
      { k: L("outstanding"), v: rupees(r.outstandingPaise), strong: true },
      { k: L("method"), v: method },
      ...(r.providerPaymentId ? [{ k: L("rzpId"), v: r.providerPaymentId }] : []),
      ...(r.transactionRef && r.transactionRef !== r.providerPaymentId ? [{ k: L("txn"), v: r.transactionRef }] : []),
      { k: L("payStatus"), v: paymentStateText("paid", lang), color: C.ok },
    ], M, tableW);
  doc.qrBlock(r.verifyUrl, L("scanReceipt"), W - M - qr - 16, top + 2, qr);
  doc.y = Math.max(doc.y, top + qr + 42) + 2;

  const auth = r.recordedBy
    ? `${refund ? L("refundedBy") : L("recordedBy")}: ${r.recordedBy}`
    : r.method === "online" ? (lang === "hi" ? "Razorpay के माध्यम से ऑनलाइन भुगतान, अस्पताल के सर्वर पर सत्यापित।" : "Online payment through Razorpay, verified on the hospital's server.") : null;
  const notes = [auth, r.note && r.note !== "Verified online payment (Razorpay)" && r.note !== "Received at the hospital" ? r.note : null, refund ? L("refundNote") : L("notTax"),
    lang === "hi" ? "कृपया यह रसीद संभालकर रखें और पूछे जाने पर रिसेप्शन पर दिखाएँ।" : "Please keep this receipt and show it at the reception if asked."].filter(Boolean) as string[];
  doc.heading(L("payNote"));
  doc.bullets(notes);

  doc.finish(null);
  return doc.save();
}
