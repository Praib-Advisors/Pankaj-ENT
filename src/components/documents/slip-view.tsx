"use client";
// On-screen and printed versions of the appointment slip and payment receipt (same content as the PDF).
// Printing renders only the chosen document into a top-level container; the site header, footer, buttons and menus are hidden.
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Loader2, Printer, Share2 } from "lucide-react";
import {
  docDate, docStamp, docTime, docWeekday, genderText, label, methodText, paymentStateText, qrMatrix, receiptMethodShort, receiptMethodText, rupees, slipTimeText, statusText, statusTone, whatsappConfirmationText,
  type DocLang, type HospitalDoc, type ReceiptDoc, type SlipDoc,
} from "@/lib/documents/model";
import { cn } from "@/lib/utils";

const TONE = { ok: "border-[#0f7a41] text-[#0f7a41]", warn: "border-[#9a5b00] text-[#9a5b00]", bad: "border-[#b42318] text-[#b42318]", neutral: "border-navy text-navy" };

export function QrSvg({ text, size = 104, className }: { text: string; size?: number; className?: string }) {
  const path = useMemo(() => {
    const m = qrMatrix(text);
    let d = "";
    m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 2} ${y + 2}h1v1h-1z`; }));
    return { d, n: m.length + 4 };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${path.n} ${path.n}`} width={size} height={size} className={className} role="img" aria-label="QR code" shapeRendering="crispEdges">
      <rect width={path.n} height={path.n} fill="#fff" /><path d={path.d} fill="#000" />
    </svg>
  );
}

function Letterhead({ h, lang }: { h: HospitalDoc; lang: DocLang }) {
  const L = (k: Parameters<typeof label>[1]) => label(lang, k);
  return (
    <header className="flex flex-col gap-4 border-b-[3px] border-double border-navy pb-4 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
      {/* eslint-disable-next-line @next/next/no-img-element -- the original logo, printed as-is */}
      <img src={lang === "hi" ? "/media/brand/pankaj-ent-logo-hindi.png" : "/media/brand/pankaj-ent-logo.png"} alt={h.name} className="h-[52px] w-auto self-start" />
      <div className="text-[12.5px] leading-[1.55] text-body sm:text-right print:text-right">
        <p className="text-[20px] font-bold leading-tight text-navy">{h.name}</p>
        {h.addressLines.map((l) => <p key={l}>{l}</p>)}
        <p><a href={`tel:${h.phone}`} className="text-navy">{L("phone")}: {h.phoneDisplay}</a>{h.landlineDisplay && <> · <a href={`tel:${h.landline}`} className="text-navy">{h.landlineDisplay}</a></>}{h.landline2Display && <> · <a href={`tel:${h.landline2}`} className="text-navy">{h.landline2Display}</a></>}</p>
        <p><a href={`https://wa.me/${h.whatsapp}`} className="text-navy">{L("whatsapp")}: {h.whatsappDisplay}</a> · <a href={`mailto:${h.email}`} className="text-navy">{h.email}</a></p>
        <p>{L("helpline")}: {h.phoneDisplay} · <a href={h.website} className="text-navy">{h.websiteDisplay}</a></p>
      </div>
    </header>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 break-inside-avoid">
      <h3 className="flex items-center gap-2 border-b border-lavender pb-1.5 text-[13px] font-semibold uppercase tracking-wide text-navy"><span className="h-3.5 w-[3px] rounded-sm bg-teal-strong" aria-hidden />{title}</h3>
      {children}
    </section>
  );
}
function Cells({ cells, cols = 3 }: { cells: { k: string; v: React.ReactNode; sub?: string | null; span?: number; full?: boolean }[]; cols?: 2 | 3 }) {
  return (
    <dl className={cn("mt-2.5 grid grid-cols-1 gap-x-5 gap-y-2.5 sm:grid-cols-2", cols === 3 && "md:grid-cols-3 print:grid-cols-3", cols === 2 && "print:grid-cols-2")}>
      {cells.map((c) => (
        <div key={c.k} className={cn("min-w-0", c.full && "sm:col-span-2 md:col-span-3 print:col-span-3", c.span === 2 && "sm:col-span-2")}>
          <dt className="text-[11.5px] text-muted">{c.k}</dt>
          <dd className="break-words text-[14px] font-semibold text-ink">{c.v}</dd>
          {c.sub && <dd className="text-[12px] text-body">{c.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}
function Amounts({ rows }: { rows: { k: string; v: string; strong?: boolean; tone?: string }[] }) {
  return (
    <dl className="mt-2 text-[13.5px]">
      {rows.map((r) => (
        <div key={r.k} className={cn("flex items-baseline justify-between gap-4 py-1", r.strong && "border-t border-lavender font-semibold")}>
          <dt className={cn("text-body", r.strong && "text-ink")}>{r.k}</dt><dd className={cn("text-right font-semibold text-ink", r.tone)}>{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Footer({ h, lang, note }: { h: HospitalDoc; lang: DocLang; note?: string | null }) {
  return (
    <footer className="mt-6 border-t border-lavender pt-3 text-center text-[12px] text-body">
      <p className="text-[13px] font-semibold text-navy">{label(lang, "thanks")}</p>
      <p>{h.websiteDisplay} · {label(lang, "helpline")}: {h.phoneDisplay} · {h.email}</p>
      <p className="mt-0.5 text-[11px] text-muted">{[note, label(lang, "computer")].filter(Boolean).join(" ")}</p>
    </footer>
  );
}
function Demo({ lang }: { lang: DocLang }) {
  return <p className="mb-3 rounded-md border border-[#c81a1a] bg-[#fff0f0] py-1 text-center text-[11px] font-bold text-[#c81a1a]">{label(lang, "demo")}</p>;
}

export function SlipView({ doc }: { doc: SlipDoc }) {
  const lang = doc.lang; const L = (k: Parameters<typeof label>[1]) => label(lang, k);
  const a = doc.appointment; const p = doc.patient; const pay = doc.payment;
  const request = doc.requestMode === "preference" && doc.status === "requested";
  const tone = statusTone(doc.status, doc.awaitingPayment);
  const known = pay.totalPaise != null;
  return (
    <article lang={lang} className="slip-doc mx-auto w-full max-w-[210mm] bg-white p-5 text-ink sm:p-8 print:max-w-none print:p-0" aria-label={request ? L("requestTitle") : L("slipTitle")}>
      {doc.demo && <Demo lang={lang} />}
      <Letterhead h={doc.hospital} lang={lang} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-bold tracking-wide text-navy sm:text-[22px]">{request ? L("requestTitle") : L("slipTitle")}</h2>
        <span className={cn("rounded-full border-[1.5px] bg-white px-3.5 py-1 text-[12.5px] font-bold", TONE[tone])}>{statusText(doc.status, doc.awaitingPayment, lang)}</span>
      </div>
      <div className="mt-3 grid gap-3 rounded-lg border border-lavender bg-[#f6f7fd] p-3.5 sm:grid-cols-[1.2fr_1fr_1fr] print:grid-cols-[1.2fr_1fr_1fr]">
        <div><p className="text-[11.5px] text-muted">{L("bookingNo")}</p><p className="font-mono text-[19px] font-bold tracking-wide text-navy">{doc.reference}</p></div>
        <div><p className="text-[11.5px] text-muted">{L("bookedOn")}</p><p className="text-[13px] font-semibold">{docStamp(doc.bookedAt, lang)}</p></div>
        <div><p className="text-[11.5px] text-muted">{L("issuedOn")}</p><p className="text-[13px] font-semibold">{docStamp(doc.issuedAt, lang)}</p></div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 print:grid-cols-2">
        {[{ k: L("date"), big: docDate(a.date, lang), sub: docWeekday(a.date, lang) }, { k: L("time"), big: slipTimeText(doc), sub: a.reportingTime ? `${L("reporting")}: ${docTime(a.reportingTime)} · IST` : request ? L("hospitalConfirms") : L("timezone") }].map((b) => (
          <div key={b.k} className="rounded-lg border-[1.5px] border-navy p-3.5">
            <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wide text-teal-strong"><span className="h-0.5 w-6 bg-teal-strong" aria-hidden />{b.k}</p>
            <p className="mt-1 text-[22px] font-bold leading-tight text-ink">{b.big}</p>
            <p className="text-[13px] text-body">{b.sub}</p>
          </div>
        ))}
      </div>
      <Section title={L("patientInfo")}>
        <Cells cells={[
          { k: L("name"), v: p.name },
          { k: [L("age"), genderText(p.gender, lang) ? L("gender") : null].filter(Boolean).join(" / "), v: [p.age != null ? `${p.age} ${L("years")}` : "—", genderText(p.gender, lang)].filter(Boolean).join(" / ") },
          { k: L("mobile"), v: p.phone },
          { k: L("visit"), v: L(p.visitType) },
          ...(p.email ? [{ k: L("email"), v: p.email, span: 2 }] : []),
        ]} />
      </Section>
      <Section title={L("apptDetails")}>
        <Cells cells={[
          { k: L("doctor"), v: a.doctor, sub: a.designation, full: true },
          { k: L("department"), v: a.department ?? L("general") },
          { k: L("consultation"), v: a.consultation },
          ...(a.room ? [{ k: L("room"), v: a.room }] : []),
          { k: L("location"), v: a.location, full: true },
        ]} />
      </Section>
      <Section title={L("paymentDetails")}>
        <div className="grid gap-5 sm:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]">
          <Amounts rows={[
            { k: L("fee"), v: known ? rupees(pay.feePaise) : L("feeTbc") },
            ...(known ? [{ k: L("total"), v: rupees(pay.totalPaise), strong: true }, { k: L("paid"), v: rupees(pay.paidPaise) }] : []),
            ...(pay.refundedPaise > 0 ? [{ k: L("refunded"), v: rupees(pay.refundedPaise) }] : []),
            ...(known ? [{ k: L("outstanding"), v: rupees(pay.outstandingPaise), strong: true }] : []),
            { k: L("method"), v: methodText(pay.method, lang) },
            { k: L("payStatus"), v: paymentStateText(pay.state, lang), tone: pay.state === "paid" ? "text-[#0f7a41]" : pay.state === "failed" ? "text-[#b42318]" : "text-[#9a5b00]" },
            ...(pay.transactionRef ? [{ k: L("txn"), v: pay.transactionRef }] : []),
          ]} />
          <div className="flex flex-col items-center justify-self-center rounded-lg border border-lavender p-2.5 sm:justify-self-end">
            <a href={doc.verifyUrl} aria-label={L("scan")}><QrSvg text={doc.verifyUrl} size={112} /></a>
            <p className="mt-1 max-w-[120px] text-center text-[11px] font-semibold leading-tight text-navy">{L("scan")}</p>
          </div>
        </div>
      </Section>
      <Section title={L("instructions")}>
        <ul className="mt-2 space-y-1 text-[13.5px] leading-6 text-body">{doc.instructions.map((i) => <li key={i} className="flex gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal-strong" aria-hidden />{i}</li>)}</ul>
      </Section>
      <Footer h={doc.hospital} lang={lang} note={doc.footerNote} />
    </article>
  );
}

export function ReceiptView({ doc }: { doc: ReceiptDoc }) {
  const lang = doc.lang; const L = (k: Parameters<typeof label>[1]) => label(lang, k);
  const refund = doc.kind === "refund";
  const badge = refund ? (lang === "hi" ? "रिफ़ंड पूर्ण" : "REFUND PROCESSED") : doc.method === "online" ? (lang === "hi" ? "भुगतान सत्यापित" : "PAYMENT VERIFIED") : (lang === "hi" ? "भुगतान प्राप्त" : "PAYMENT RECEIVED");
  const method = receiptMethodText(doc.method, doc.providerMethod, lang);
  const blocks = refund
    ? [{ k: L("refundAmount"), big: rupees(doc.amountPaise), sub: doc.originalReceiptNumber ? `${L("originalReceipt")}: ${doc.originalReceiptNumber}` : "", ok: false }, { k: L("refundedVia"), big: receiptMethodShort(doc.method, doc.providerMethod, lang), sub: `${doc.method === "online" ? "Razorpay · " : ""}${docStamp(doc.issuedAt, lang)}`, ok: false }]
    : [{ k: L("amountReceived"), big: rupees(doc.receivedPaise), sub: doc.outstandingPaise > 0 ? `${L("balanceDue")}: ${rupees(doc.outstandingPaise)}` : L("paidInFull"), ok: true }, { k: L("paidVia"), big: receiptMethodShort(doc.method, doc.providerMethod, lang), sub: `${doc.method === "online" ? "Razorpay · " : ""}${docStamp(doc.issuedAt, lang)}`, ok: false }];
  const auth = doc.recordedBy ? `${refund ? L("refundedBy") : L("recordedBy")}: ${doc.recordedBy}` : doc.method === "online" ? (lang === "hi" ? "Razorpay के माध्यम से ऑनलाइन भुगतान, अस्पताल के सर्वर पर सत्यापित।" : "Online payment through Razorpay, verified on the hospital's server.") : null;
  const notes = [auth, refund ? L("refundNote") : L("notTax"), lang === "hi" ? "कृपया यह रसीद संभालकर रखें और पूछे जाने पर रिसेप्शन पर दिखाएँ।" : "Please keep this receipt and show it at the reception if asked."].filter(Boolean) as string[];
  return (
    <article lang={lang} className="slip-doc mx-auto w-full max-w-[210mm] bg-white p-5 text-ink sm:p-8 print:max-w-none print:p-0" aria-label={refund ? L("refundTitle") : L("receiptTitle")}>
      {doc.demo && <Demo lang={lang} />}
      <Letterhead h={doc.hospital} lang={lang} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-bold tracking-wide text-navy sm:text-[22px]">{refund ? L("refundTitle") : L("receiptTitle")}</h2>
        <span className={cn("rounded-full border-[1.5px] bg-white px-3.5 py-1 text-[12.5px] font-bold", refund ? TONE.neutral : TONE.ok)}>{badge}</span>
      </div>
      <div className="mt-3 grid gap-3 rounded-lg border border-lavender bg-[#f6f7fd] p-3.5 sm:grid-cols-[1.2fr_1fr_1fr] print:grid-cols-[1.2fr_1fr_1fr]">
        <div><p className="text-[11.5px] text-muted">{L("receiptNo")}</p><p className="font-mono text-[19px] font-bold tracking-wide text-navy">{doc.receiptNumber}</p></div>
        <div><p className="text-[11.5px] text-muted">{refund ? L("refundDate") : L("receiptDate")}</p><p className="text-[13px] font-semibold">{docStamp(doc.issuedAt, lang)}</p></div>
        <div><p className="text-[11.5px] text-muted">{L("bookingNo")}</p><p className="font-mono text-[13px] font-semibold">{doc.reference}</p></div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 print:grid-cols-2">
        {blocks.map((b) => (
          <div key={b.k} className="rounded-lg border-[1.5px] border-navy p-3.5">
            <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wide text-teal-strong"><span className="h-0.5 w-6 bg-teal-strong" aria-hidden />{b.k}</p>
            <p className={cn("mt-1 text-[22px] font-bold leading-tight", b.ok ? "text-[#0f7a41]" : "text-ink")}>{b.big}</p>
            <p className="text-[13px] text-body">{b.sub}</p>
          </div>
        ))}
      </div>
      <Section title={L("patientInfo")}>
        <Cells cells={[
          { k: L("name"), v: doc.patientName },
          { k: [L("age"), genderText(doc.patientGender, lang) ? L("gender") : null].filter(Boolean).join(" / "), v: [doc.patientAge != null ? `${doc.patientAge} ${L("years")}` : "—", genderText(doc.patientGender, lang)].filter(Boolean).join(" / ") },
          { k: L("mobile"), v: doc.patientPhone },
          { k: L("visit"), v: L(doc.visitType) },
        ]} />
      </Section>
      <Section title={L("apptDetails")}>
        <Cells cells={[
          { k: L("doctor"), v: doc.doctor, sub: doc.doctorDesignation, full: true },
          { k: L("department"), v: doc.department ?? L("general") },
          { k: L("consultation"), v: doc.consultation },
          { k: L("date"), v: `${docDate(doc.appointmentDate, lang)} (${docWeekday(doc.appointmentDate, lang)})` },
          ...(doc.appointmentTime ? [{ k: L("time"), v: `${doc.appointmentTime} IST` }] : []),
          { k: L("location"), v: doc.location, full: true },
        ]} />
      </Section>
      <Section title={L("paymentDetails")}>
        <div className="grid gap-5 sm:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]">
          <Amounts rows={refund
            ? [{ k: L("refundAmount"), v: rupees(doc.amountPaise), strong: true }, { k: L("method"), v: method }, ...(doc.transactionRef ? [{ k: L("txn"), v: doc.transactionRef }] : []), ...(doc.providerPaymentId ? [{ k: L("rzpId"), v: doc.providerPaymentId }] : []), ...(doc.originalReceiptNumber ? [{ k: L("originalReceipt"), v: doc.originalReceiptNumber }] : [])]
            : [
              { k: L("fee"), v: rupees(doc.feePaise) }, { k: L("total"), v: rupees(doc.feePaise), strong: true }, { k: L("received"), v: rupees(doc.receivedPaise) },
              { k: L("outstanding"), v: rupees(doc.outstandingPaise), strong: true }, { k: L("method"), v: method },
              ...(doc.providerPaymentId ? [{ k: L("rzpId"), v: doc.providerPaymentId }] : []),
              ...(doc.transactionRef && doc.transactionRef !== doc.providerPaymentId ? [{ k: L("txn"), v: doc.transactionRef }] : []),
              { k: L("payStatus"), v: paymentStateText("paid", lang), tone: "text-[#0f7a41]" },
            ]} />
          <div className="flex flex-col items-center justify-self-center rounded-lg border border-lavender p-2.5 sm:justify-self-end"><a href={doc.verifyUrl} aria-label={L("scanReceipt")}><QrSvg text={doc.verifyUrl} size={112} /></a><p className="mt-1 max-w-[120px] text-center text-[11px] font-semibold leading-tight text-navy">{L("scanReceipt")}</p></div>
        </div>
      </Section>
      <Section title={L("payNote")}>
        <ul className="mt-2 space-y-1 text-[13.5px] leading-6 text-body">{notes.map((n) => <li key={n} className="flex gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal-strong" aria-hidden />{n}</li>)}</ul>
      </Section>
      <Footer h={doc.hospital} lang={lang} />
    </article>
  );
}

/** Renders a document only for printing, into a container that is the sole visible thing on the printed page. */
function usePrint() {
  const [node, setNode] = useState<React.ReactNode>(null);
  useEffect(() => {
    if (!node) return;
    const done = () => setNode(null);
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 60);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", done); };
  }, [node]);
  const portal = node ? createPortal(<div id="print-root">{node}</div>, document.body) : null;
  return { print: setNode, portal };
}

const btn = "btn-pill outline !h-11 justify-center !px-4 !text-[14px]";

/** Download PDF / Print / WhatsApp buttons for the slip. */
export function SlipActions({ doc, whatsappNumber, className, compact = false }: { doc: SlipDoc; whatsappNumber?: string; className?: string; compact?: boolean }) {
  const hi = doc.lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  const { print, portal } = usePrint();
  async function download() {
    setBusy(true); setErr(false);
    try { const { downloadSlipPdf } = await import("@/lib/documents/client"); await downloadSlipPdf({ ...doc, issuedAt: new Date().toISOString() }); } catch { setErr(true); }
    setBusy(false);
  }
  const share = `https://wa.me/${whatsappNumber ? whatsappNumber.replace(/\D/g, "") : ""}?text=${encodeURIComponent(whatsappConfirmationText(doc))}`;
  return (
    <div className={className}>
      <div className={cn("grid gap-2.5", compact ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-3")}>
        <button type="button" onClick={download} disabled={busy} className="btn-pill primary !h-11 justify-center !px-4 !text-[14px]" data-testid="download-slip">{busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}{L("Download slip (PDF)", "पर्ची डाउनलोड करें (PDF)")}</button>
        <button type="button" onClick={() => print(<SlipView doc={{ ...doc, issuedAt: new Date().toISOString() }} />)} className={btn} data-testid="print-slip"><Printer className="size-4" aria-hidden />{L("Print slip", "पर्ची प्रिंट करें")}</button>
        <a href={share} target="_blank" rel="noopener noreferrer" className={cn(btn, "!border-[#0f7a41] !text-[#0f7a41]")}><Share2 className="size-4" aria-hidden />{L("Share on WhatsApp", "व्हाट्सऐप पर साझा करें")}</a>
      </div>
      {err && <p role="alert" className="mt-2 text-[13.5px] text-alert">{L("The PDF could not be created. Please use Print instead, or try again.", "PDF नहीं बन सका। कृपया प्रिंट का उपयोग करें या दोबारा प्रयास करें।")}</p>}
      {portal}
    </div>
  );
}

export function ReceiptActions({ doc, className }: { doc: ReceiptDoc; className?: string }) {
  const hi = doc.lang === "hi"; const L = (en: string, h: string) => (hi ? h : en);
  const [busy, setBusy] = useState(false);
  const { print, portal } = usePrint();
  const name = doc.kind === "refund" ? L("refund receipt", "रिफ़ंड रसीद") : L("payment receipt", "भुगतान रसीद");
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const { downloadReceiptPdf } = await import("@/lib/documents/client"); await downloadReceiptPdf(doc); } finally { setBusy(false); } }} className={btn} data-testid="download-receipt">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}{L(`Download ${name} (PDF)`, `${name} डाउनलोड करें (PDF)`)}
      </button>
      <button type="button" onClick={() => print(<ReceiptView doc={doc} />)} className={btn}><Printer className="size-4" aria-hidden />{L(`Print ${name}`, `${name} प्रिंट करें`)}</button>
      {portal}
    </div>
  );
}
