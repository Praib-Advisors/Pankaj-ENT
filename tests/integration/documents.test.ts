// Appointment slip and receipt documents: built from real engine data, rendered to A4 PDF and checked.
// With SAMPLE_PDF_DIR set, the PDFs are also written there (clearly marked demonstration samples).
import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { createTestDb, type SqliteDb } from "../helpers/sqlite-db";
import { createAppointment, getAppointmentById } from "../../src/lib/server/booking";
import { recordOfflinePayment, startRefund } from "../../src/lib/server/receipts";
import { recordCapturedPayment } from "../../src/lib/server/payments";
import { loadSettings } from "../../src/lib/server/settings";
import { buildReceiptDocs, buildSlipDoc } from "../../src/lib/server/documents";
import { renderReceiptPdf, renderSlipPdf, type PdfAssets } from "../../src/lib/documents/pdf";
import { qrMatrix, slipFilename, receiptFilename, whatsappConfirmationText } from "../../src/lib/documents/model";
import { addDays, todayIST, weekdayOf } from "../../src/lib/time";

const root = path.resolve(__dirname, "../..");
const assets: PdfAssets = {
  font: async (f) => new Uint8Array(fs.readFileSync(path.join(root, "public/media/fonts/pdf", f))),
  logo: async (lang) => new Uint8Array(fs.readFileSync(path.join(root, `public/media/brand/pankaj-ent-logo${lang === "hi" ? "-hindi" : ""}.png`))),
};
const OUT = process.env.SAMPLE_PDF_DIR;
const save = (name: string, bytes: Uint8Array) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name), bytes); } };

const NOW = new Date("2026-12-04T04:30:00Z"); // 10:00 IST
const DOC = "doc-dr-pankaj-srivastava";
let db: SqliteDb;
const SITE = "https://pankajent.com";
const SECRET = "test-secret";

async function pageCount(bytes: Uint8Array) { return (await PDFDocument.load(bytes)).getPageCount(); }
async function pageSize(bytes: Uint8Array) { const p = (await PDFDocument.load(bytes)).getPage(0); return [Math.round(p.getWidth()), Math.round(p.getHeight())]; }

let date = addDays(todayIST(NOW), 1);
while (weekdayOf(date) === 0) date = addDays(date, 1);

beforeAll(() => {
  db = createTestDb({ devSeed: true });
  db.raw.exec("UPDATE doctor_schedules SET slot_minutes = 15, capacity = 1");
  db.raw.exec(`UPDATE website_settings SET value_json = json_set(value_json, '$.reporting_minutes_before', 15, '$.collect_gender', json('true')) WHERE key = 'appointment_settings'`);
});

async function book(over: Record<string, unknown>) {
  const { appointment } = await createAppointment(db, {
    idempotencyKey: `doc-${Math.random()}`, doctorId: DOC, date, startTime: "10:15", name: "Demo Patient", phone: "+919876500123", age: 42, gender: "female",
    email: "demo.patient@example.com", visitType: "new", locale: "en", source: "web", consent: { noticeVersion: "test" }, feePaise: 80000,
    specialityId: "spec-ear-hearing-balance", treatmentId: "trt-audiometry-in-lucknow", confirm: { paymentMethod: "hospital" }, ...over,
  } as never, { advanceDays: 30, minNoticeMinutes: 60 }, NOW);
  return appointment;
}

describe("appointment slip and receipts", () => {
  it("renders an English Pay-at-Hospital slip on one A4 page with selectable details", async () => {
    const a = await book({});
    const s = await loadSettings(db);
    const doc = await buildSlipDoc(db, a, s, { siteUrl: SITE, secret: SECRET, lang: "en", now: NOW });
    expect(doc.payment).toMatchObject({ state: "unpaid", method: "hospital", totalPaise: 80000, paidPaise: 0, outstandingPaise: 80000 });
    expect(doc.appointment).toMatchObject({ startTime: "10:15", endTime: "10:30", reportingTime: "10:00" });
    expect(doc.verifyUrl).toMatch(/^https:\/\/pankajent\.com\/appointment-status\/\?ref=PENT-\d{8}-[A-Z2-9]{5}&t=[a-f0-9]{32}$/);
    expect(doc.verifyUrl).not.toContain("Demo");
    const pdf = await renderSlipPdf({ ...doc, demo: true }, assets);
    save(`1-${slipFilename(a.reference, "en").replace(".pdf", "-PayAtHospital.pdf")}`, pdf);
    expect(await pageCount(pdf)).toBe(1);
    expect(await pageSize(pdf)).toEqual([595, 842]);
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
  });

  it("renders a Hindi slip with Devanagari fonts embedded", async () => {
    const a = await book({ phone: "+919876500124", name: "प्रियंका त्रिपाठी", locale: "hi", startTime: "10:30" });
    const s = await loadSettings(db);
    const doc = await buildSlipDoc(db, a, s, { siteUrl: SITE, secret: SECRET, lang: "hi", now: NOW });
    expect(doc.hospital.name).toBe("पंकज नाक, कान एवं गला अस्पताल");
    expect(doc.verifyUrl).toContain("/hi/appointment-status/");
    const pdf = await renderSlipPdf({ ...doc, demo: true }, assets);
    save(`3-${slipFilename(a.reference, "hi")}`, pdf);
    expect(await pageCount(pdf)).toBe(1);
    const fonts = (await PDFDocument.load(pdf)).context.enumerateIndirectObjects().map(([, o]) => String(o)).filter((o) => o.includes("/FontFile2") || o.includes("/BaseFont")).join(" ");
    expect(fonts).toMatch(/NotoSansDevanagari/);
    expect(fonts).toMatch(/Poppins/);
  });

  it("issues an online-payment receipt once, and an English paid slip", async () => {
    const a = await book({ phone: "+919876500125", startTime: "10:45", confirm: { paymentMethod: "online", holdMinutes: 15 } });
    expect(a.status).toBe("pending_confirmation");
    db.raw.prepare("INSERT INTO payment_orders (id, appointment_id, amount_paise, provider_order_id, idempotency_key) VALUES (?, ?, 80000, 'order_DEMO1', 'ik-demo-1')").run("po-demo-1", a.id);
    expect(await recordCapturedPayment(db, { providerOrderId: "order_DEMO1", providerPaymentId: "pay_DEMO0000000001", amountPaise: 80000, method: "upi", via: "server_signature" }, NOW)).toBe("recorded");
    expect(await recordCapturedPayment(db, { providerOrderId: "order_DEMO1", providerPaymentId: "pay_DEMO0000000001", amountPaise: 80000, method: "upi", via: "webhook" }, NOW)).toBe("duplicate");
    const paid = (await getAppointmentById(db, a.id))!;
    expect(paid).toMatchObject({ status: "confirmed", payment_status: "paid", payment_method: "online", hold_expires_at: null });
    const s = await loadSettings(db);
    const receipts = await buildReceiptDocs(db, paid, s, { siteUrl: SITE, secret: SECRET, lang: "en" });
    expect(receipts).toHaveLength(1);
    expect(receipts[0]).toMatchObject({ kind: "payment", method: "online", providerPaymentId: "pay_DEMO0000000001", amountPaise: 80000, outstandingPaise: 0 });
    expect(receipts[0]!.receiptNumber).toMatch(/^RCT-2627-\d{6}$/);
    const slip = await buildSlipDoc(db, paid, s, { siteUrl: SITE, secret: SECRET, lang: "en", now: NOW });
    expect(slip.payment).toMatchObject({ state: "paid", paidPaise: 80000, outstandingPaise: 0, transactionRef: "pay_DEMO0000000001" });
    const slipPdf = await renderSlipPdf({ ...slip, demo: true }, assets);
    save(`2-${slipFilename(a.reference, "en").replace(".pdf", "-OnlinePaid.pdf")}`, slipPdf);
    expect(await pageCount(slipPdf)).toBe(1);
    const pdf = await renderReceiptPdf({ ...receipts[0]!, demo: true }, assets);
    expect(await pageCount(pdf)).toBe(1);
    save(`4-${receiptFilename(receipts[0]!.receiptNumber, "payment").replace(".pdf", "-Online.pdf")}`, pdf);
    expect(whatsappConfirmationText(slip)).not.toMatch(/42 years|Age|98765|demo\.patient|Audiometry/);
  });

  it("issues sequential offline receipts and a refund receipt without changing the original", async () => {
    const a = await book({ phone: "+919876500126", startTime: "11:00" });
    const r1 = await recordOfflinePayment(db, a.id, { method: "cash", userId: null, userName: "Reception Desk (demo)" }, NOW);
    await expect(recordOfflinePayment(db, a.id, { method: "cash", userId: null, userName: "x" }, NOW)).rejects.toMatchObject({ code: "invalid_transition" });
    const b = await book({ phone: "+919876500127", startTime: "11:15" });
    const r2 = await recordOfflinePayment(db, b.id, { method: "upi", transactionRef: "UPI-DEMO-4471", userId: null, userName: "Reception Desk (demo)" }, NOW);
    expect(Number(r2.receipt_number.slice(-6))).toBe(Number(r1.receipt_number.slice(-6)) + 1);
    await expect(startRefund(db, b.id, { amountPaise: 90000, reason: "x", userId: null, userName: "x" }, undefined, NOW)).rejects.toMatchObject({ code: "invalid_input" });
    await startRefund(db, b.id, { amountPaise: 30000, reason: "Partial refund (demo)", userId: null, userName: "Hospital Manager (demo)" }, undefined, NOW);
    const after = (await getAppointmentById(db, b.id))!;
    expect(after.payment_status).toBe("partially_refunded");
    const s = await loadSettings(db);
    const docs = await buildReceiptDocs(db, after, s, { siteUrl: SITE, secret: SECRET, lang: "en" });
    expect(docs.map((d) => [d.kind, d.amountPaise])).toEqual([["payment", 80000], ["refund", 30000]]);
    expect(docs[1]!.originalReceiptNumber).toBe(r2.receipt_number);
    const offline = await renderReceiptPdf({ ...docs[0]!, demo: true }, assets);
    save(`5-${receiptFilename(docs[0]!.receiptNumber, "payment").replace(".pdf", "-Offline.pdf")}`, offline);
    save(`6-${receiptFilename(docs[1]!.receiptNumber, "refund")}`, await renderReceiptPdf({ ...docs[1]!, demo: true }, assets));
    const hiDocs = await buildReceiptDocs(db, after, s, { siteUrl: SITE, secret: SECRET, lang: "hi" });
    save(`7-${receiptFilename(hiDocs[0]!.receiptNumber, "payment").replace(".pdf", "-Hindi.pdf")}`, await renderReceiptPdf({ ...hiDocs[0]!, demo: true }, assets));
  });

  it("continues on a second page when content is long", async () => {
    const a = await book({ phone: "+919876500128", startTime: "11:30" });
    const s = await loadSettings(db);
    const doc = await buildSlipDoc(db, a, s, { siteUrl: SITE, secret: SECRET, lang: "en", now: NOW });
    doc.instructions = Array.from({ length: 30 }, (_, i) => `Instruction ${i + 1}: a long hospital instruction that wraps across the full width of the page to test page breaks.`);
    expect(await pageCount(await renderSlipPdf(doc, assets))).toBe(2);
  });

  it("encodes only the link in a scannable QR matrix", () => {
    const m = qrMatrix("https://pankajent.com/appointment-status/?ref=PENT-20261205-AB3CD&t=0123456789abcdef0123456789abcdef");
    expect(m.length).toBeGreaterThanOrEqual(25);
    expect(m[0]!.slice(0, 7).every(Boolean)).toBe(true); // finder pattern
  });
});
