"use client";
// Browser side of the documents: builds the PDF on the device (no server load, works on Cloudflare Workers) and downloads it.
// The PDF module and fonts are loaded only when someone presses Download.
import { receiptFilename, slipFilename, type ReceiptDoc, type SlipDoc } from "./model";
import type { FontFile, PdfAssets } from "./pdf";

const cache = new Map<string, Promise<Uint8Array>>();
const get = (url: string) => {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`asset ${r.status}`); return r.arrayBuffer(); }).then((b) => new Uint8Array(b)));
  return cache.get(url)!;
};
const assets: PdfAssets = {
  font: (f: FontFile) => get(`/media/fonts/pdf/${f}`),
  logo: (lang) => get(lang === "hi" ? "/media/brand/pankaj-ent-logo-hindi.png" : "/media/brand/pankaj-ent-logo.png"),
};

function save(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function downloadSlipPdf(doc: SlipDoc) {
  const { renderSlipPdf } = await import("./pdf");
  save(await renderSlipPdf(doc, assets), slipFilename(doc.reference, doc.lang));
}
export async function downloadReceiptPdf(doc: ReceiptDoc) {
  const { renderReceiptPdf } = await import("./pdf");
  save(await renderReceiptPdf(doc, assets), receiptFilename(doc.receiptNumber, doc.kind));
}
