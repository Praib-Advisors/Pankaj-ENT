// Client-safe model of the appointment slip and payment receipt, shared by the on-screen/print HTML version and the PDF.
// The server fills it (src/lib/server/documents.ts) only for someone allowed to see the booking.
import qrcode from "qrcode-generator";

export type DocLang = "en" | "hi";
export type PaymentState = "unpaid" | "pending" | "paid" | "failed" | "refund_pending" | "partially_refunded" | "refunded";

export interface HospitalDoc {
  name: string;
  tagline: string | null;
  addressLines: string[];
  phone: string;
  phoneDisplay: string;
  landlineDisplay: string | null;
  landline: string | null;
  landline2Display?: string | null;
  landline2?: string | null;
  whatsapp: string;
  whatsappDisplay: string;
  email: string;
  website: string;
  websiteDisplay: string;
  mapUrl: string;
  logo: string; // PNG path (pdf) — the original logo converted losslessly
}

export interface SlipDoc {
  lang: DocLang;
  hospital: HospitalDoc;
  reference: string;
  status: string;
  awaitingPayment: boolean;
  requestMode: "slot" | "preference";
  bookedAt: string; // ISO (UTC)
  issuedAt: string; // ISO (UTC)
  patient: { name: string; age: number | null; gender: string | null; phone: string; email: string | null; visitType: "new" | "follow_up" };
  appointment: {
    doctor: string; designation: string | null; department: string | null; consultation: string;
    date: string; startTime: string | null; endTime: string | null; window: string | null; reportingTime: string | null;
    location: string; room: string | null;
  };
  payment: { feePaise: number | null; totalPaise: number | null; paidPaise: number; refundedPaise: number; outstandingPaise: number | null; method: "online" | "hospital" | null; state: PaymentState; transactionRef: string | null };
  instructions: string[];
  footerNote: string | null;
  verifyUrl: string;
  /** Sample documents only: printed as a visible DEMONSTRATION mark. */
  demo?: boolean;
}

export interface ReceiptDoc {
  lang: DocLang;
  hospital: HospitalDoc;
  kind: "payment" | "refund";
  receiptNumber: string;
  originalReceiptNumber: string | null;
  issuedAt: string;
  reference: string;
  patientName: string;
  patientPhone: string;
  patientAge: number | null;
  patientGender: string | null;
  visitType: "new" | "follow_up";
  doctor: string;
  doctorDesignation: string | null;
  department: string | null;
  consultation: string;
  appointmentDate: string;
  appointmentTime: string | null;
  location: string;
  method: string; // receipt method key
  /** How the patient paid inside Razorpay (upi, card, netbanking, wallet). */
  providerMethod: string | null;
  providerPaymentId: string | null;
  transactionRef: string | null;
  amountPaise: number;
  feePaise: number;
  receivedPaise: number;
  outstandingPaise: number;
  recordedBy: string | null;
  note: string | null;
  verifyUrl: string;
  demo?: boolean;
}

// ───────── labels ─────────
const LABELS = {
  en: {
    slipTitle: "APPOINTMENT CONFIRMATION SLIP", receiptTitle: "PAYMENT RECEIPT", refundTitle: "REFUND RECEIPT", requestTitle: "APPOINTMENT REQUEST SLIP",
    bookingNo: "Booking number", bookedOn: "Booked on", issuedOn: "Document issued", receiptNo: "Receipt number", receiptDate: "Payment date & time", refundDate: "Refund date & time",
    patientInfo: "PATIENT INFORMATION", apptDetails: "APPOINTMENT DETAILS", paymentDetails: "PAYMENT DETAILS", instructions: "IMPORTANT INSTRUCTIONS", receivedFrom: "RECEIVED FROM", forService: "PAYMENT FOR",
    name: "Patient name", age: "Age", gender: "Gender", mobile: "Registered mobile", email: "Email", visit: "Consultation type", years: "years",
    doctor: "Consulting doctor", designation: "Designation", department: "Department", consultation: "Speciality / service", date: "Appointment date", day: "Day", time: "Appointment time",
    reporting: "Reporting time", location: "Hospital location", room: "Consultation room", timezone: "Time zone: Asia/Kolkata (IST)",
    fee: "Consultation fee", total: "Total amount", paid: "Amount paid", refunded: "Amount refunded", outstanding: "Outstanding amount", method: "Payment method", payStatus: "Payment status", txn: "Transaction reference",
    amount: "Amount", received: "Amount received", rzpId: "Razorpay payment ID", verified: "Verified status", recordedBy: "Received by", originalReceipt: "Original receipt", refundAmount: "Amount refunded",
    scan: "Scan to verify your appointment", scanReceipt: "Scan to view the booking", feeTbc: "To be confirmed at the hospital",
    thanks: "Thank you for choosing Pankaj ENT Hospital.", computer: "This is a computer-generated document and does not require a signature.",
    notTax: "This receipt is an acknowledgement of payment. It is not a tax invoice.", page: "Page", of: "of", demo: "DEMONSTRATION — SAMPLE DATA, NOT A REAL BOOKING",
    new: "New patient", follow_up: "Follow-up visit", female: "Female", male: "Male", other: "Other", general: "General ENT Consultation",
    preferred: "preferred", hospitalConfirms: "The hospital will confirm the exact time.", consultationFor: "Consultation",
    phone: "Phone", whatsapp: "WhatsApp", helpline: "Appointment helpline", web: "Website",
    morning: "Morning", afternoon: "Afternoon", evening: "Evening",
    refundedTo: "REFUNDED TO", refundedBy: "Refund recorded by", amountReceived: "Amount received", paidVia: "Paid via", paidInFull: "Paid in full", balanceDue: "Balance due",
    refundedVia: "Refunded via", receiptFor: "Consultation fee receipt", payNote: "PAYMENT NOTES", refundNote: "This document records a refund against the original receipt shown above. It is not a tax invoice.",
  },
  hi: {
    slipTitle: "अपॉइंटमेंट पुष्टि पर्ची", receiptTitle: "भुगतान रसीद", refundTitle: "रिफ़ंड रसीद", requestTitle: "अपॉइंटमेंट अनुरोध पर्ची",
    bookingNo: "बुकिंग नंबर", bookedOn: "बुकिंग की तारीख", issuedOn: "दस्तावेज़ जारी", receiptNo: "रसीद नंबर", receiptDate: "भुगतान की तारीख व समय", refundDate: "रिफ़ंड की तारीख व समय",
    patientInfo: "मरीज़ की जानकारी", apptDetails: "अपॉइंटमेंट विवरण", paymentDetails: "भुगतान विवरण", instructions: "महत्वपूर्ण निर्देश", receivedFrom: "प्राप्तकर्ता", forService: "भुगतान का विवरण",
    name: "मरीज़ का नाम", age: "आयु", gender: "लिंग", mobile: "पंजीकृत मोबाइल", email: "ईमेल", visit: "परामर्श का प्रकार", years: "वर्ष",
    doctor: "परामर्श डॉक्टर", designation: "पद", department: "विभाग", consultation: "विशेषता / सेवा", date: "अपॉइंटमेंट की तारीख", day: "दिन", time: "अपॉइंटमेंट का समय",
    reporting: "पहुँचने का समय", location: "अस्पताल का पता", room: "परामर्श कक्ष", timezone: "समय क्षेत्र: एशिया/कोलकाता (IST)",
    fee: "परामर्श शुल्क", total: "कुल राशि", paid: "भुगतान की गई राशि", refunded: "रिफ़ंड की गई राशि", outstanding: "बकाया राशि", method: "भुगतान का तरीका", payStatus: "भुगतान की स्थिति", txn: "लेनदेन संदर्भ",
    amount: "राशि", received: "प्राप्त राशि", rzpId: "Razorpay भुगतान आईडी", verified: "सत्यापित स्थिति", recordedBy: "प्राप्तकर्ता कर्मचारी", originalReceipt: "मूल रसीद", refundAmount: "रिफ़ंड राशि",
    scan: "अपॉइंटमेंट सत्यापित करने के लिए स्कैन करें", scanReceipt: "बुकिंग देखने के लिए स्कैन करें", feeTbc: "अस्पताल में बताया जाएगा",
    thanks: "पंकज ईएनटी अस्पताल चुनने के लिए धन्यवाद।", computer: "यह कंप्यूटर द्वारा बनाया गया दस्तावेज़ है; इस पर हस्ताक्षर की आवश्यकता नहीं है।",
    notTax: "यह रसीद भुगतान की पावती है। यह कर चालान (टैक्स इनवॉइस) नहीं है।", page: "पृष्ठ", of: "में से", demo: "प्रदर्शन — नमूना डेटा, वास्तविक बुकिंग नहीं",
    new: "नया मरीज़", follow_up: "फॉलो-अप विज़िट", female: "महिला", male: "पुरुष", other: "अन्य", general: "सामान्य ईएनटी परामर्श",
    preferred: "पसंदीदा", hospitalConfirms: "सटीक समय अस्पताल बताएगा।", consultationFor: "परामर्श",
    phone: "फ़ोन", whatsapp: "व्हाट्सऐप", helpline: "अपॉइंटमेंट हेल्पलाइन", web: "वेबसाइट",
    morning: "सुबह", afternoon: "दोपहर", evening: "शाम",
    refundedTo: "रिफ़ंड प्राप्तकर्ता", refundedBy: "रिफ़ंड दर्ज करने वाले", amountReceived: "प्राप्त राशि", paidVia: "भुगतान का माध्यम", paidInFull: "पूरा भुगतान हो गया", balanceDue: "बकाया",
    refundedVia: "रिफ़ंड का माध्यम", receiptFor: "परामर्श शुल्क की रसीद", payNote: "भुगतान संबंधी जानकारी", refundNote: "यह दस्तावेज़ ऊपर दी गई मूल रसीद के विरुद्ध रिफ़ंड का रिकॉर्ड है। यह कर चालान नहीं है।",
  },
} as const;
export type LabelKey = keyof (typeof LABELS)["en"];
export const label = (lang: DocLang, k: LabelKey): string => LABELS[lang][k];

const STATUS: Record<string, { en: string; hi: string }> = {
  confirmed: { en: "APPOINTMENT CONFIRMED", hi: "अपॉइंटमेंट पुष्ट" },
  rescheduled: { en: "RESCHEDULED — CONFIRMED", hi: "पुनर्निर्धारित — पुष्ट" },
  checked_in: { en: "CHECKED IN", hi: "चेक-इन हो गया" },
  in_consultation: { en: "IN CONSULTATION", hi: "परामर्श जारी" },
  completed: { en: "COMPLETED", hi: "पूर्ण" },
  cancelled: { en: "CANCELLED", hi: "रद्द" },
  no_show: { en: "NO SHOW", hi: "अनुपस्थित" },
  requested: { en: "REQUEST RECEIVED — AWAITING CONFIRMATION", hi: "अनुरोध प्राप्त — पुष्टि बाकी" },
  pending_confirmation: { en: "PENDING CONFIRMATION", hi: "पुष्टि बाकी" },
  awaiting_payment: { en: "AWAITING PAYMENT — SLOT RESERVED", hi: "भुगतान प्रतीक्षित — समय आरक्षित" },
};
export function statusText(status: string, awaitingPayment: boolean, lang: DocLang): string {
  return (STATUS[awaitingPayment ? "awaiting_payment" : status] ?? { en: status.toUpperCase(), hi: status })[lang];
}
/** Confirmed-type statuses get the green treatment; everything else is neutral or red. */
export function statusTone(status: string, awaitingPayment: boolean): "ok" | "warn" | "bad" | "neutral" {
  if (awaitingPayment || status === "requested" || status === "pending_confirmation") return "warn";
  if (status === "cancelled" || status === "no_show") return "bad";
  if (["confirmed", "rescheduled", "checked_in", "in_consultation", "completed"].includes(status)) return "ok";
  return "neutral";
}

const PAYMENT: Record<PaymentState, { en: string; hi: string }> = {
  unpaid: { en: "Unpaid", hi: "भुगतान बाकी" },
  pending: { en: "Payment pending", hi: "भुगतान लंबित" },
  paid: { en: "Paid", hi: "भुगतान हो गया" },
  failed: { en: "Payment failed", hi: "भुगतान विफल" },
  refund_pending: { en: "Refund pending", hi: "रिफ़ंड लंबित" },
  partially_refunded: { en: "Partially refunded", hi: "आंशिक रिफ़ंड" },
  refunded: { en: "Refunded", hi: "रिफ़ंड हो गया" },
};
export const paymentStateText = (s: PaymentState, lang: DocLang) => PAYMENT[s][lang];

/** One payment status shown everywhere, derived from the stored status plus any pending refund. */
export function paymentState(storedStatus: string, refundPending = false): PaymentState {
  if (refundPending) return "refund_pending";
  switch (storedStatus) {
    case "paid": return "paid";
    case "pending": return "pending";
    case "failed": return "failed";
    case "refunded": return "refunded";
    case "partially_refunded": return "partially_refunded";
    default: return "unpaid";
  }
}

const METHOD: Record<string, { en: string; hi: string }> = {
  online: { en: "Online payment (Razorpay)", hi: "ऑनलाइन भुगतान (Razorpay)" },
  hospital: { en: "Pay at Hospital", hi: "अस्पताल में भुगतान" },
  cash: { en: "Cash at hospital", hi: "अस्पताल में नकद" },
  upi: { en: "UPI at hospital", hi: "अस्पताल में UPI" },
  card: { en: "Card at hospital", hi: "अस्पताल में कार्ड" },
  other: { en: "Other (at hospital)", hi: "अन्य (अस्पताल में)" },
};
export const methodText = (m: string | null, lang: DocLang) => (m ? METHOD[m]?.[lang] ?? m : "—");
const PROVIDER: Record<string, { en: string; hi: string }> = {
  upi: { en: "UPI", hi: "UPI" }, card: { en: "Card", hi: "कार्ड" }, netbanking: { en: "Net banking", hi: "नेट बैंकिंग" }, wallet: { en: "Wallet", hi: "वॉलेट" }, emi: { en: "EMI", hi: "EMI" },
};
/** Short name for the highlight box: the instrument (UPI, Net banking…) when Razorpay reported it, else the method. */
export function receiptMethodShort(method: string, providerMethod: string | null, lang: DocLang): string {
  if (providerMethod && PROVIDER[providerMethod]) return PROVIDER[providerMethod]![lang];
  return method === "online" ? (lang === "hi" ? "ऑनलाइन" : "Online") : methodText(method, lang);
}
/** "Online payment (Razorpay) · UPI" — the receipt method, plus the instrument when Razorpay reported it. */
export function receiptMethodText(method: string, providerMethod: string | null, lang: DocLang): string {
  const extra = providerMethod ? PROVIDER[providerMethod]?.[lang] ?? providerMethod : null;
  return extra ? `${methodText(method, lang)} · ${extra}` : methodText(method, lang);
}

// ───────── formatting (all times shown in IST) ─────────
const IST = 330 * 60_000;
const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};
const DAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  hi: ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"],
};
/** DD Month YYYY (e.g. 05 December 2026). Deterministic: no locale data needed, identical in browser, server and PDF. */
export function docDate(date: string, lang: DocLang): string {
  const [y, m, d] = date.split("-");
  return `${d} ${MONTHS[lang][Number(m) - 1]} ${y}`;
}
export function docWeekday(date: string, lang: DocLang): string {
  return DAYS[lang][new Date(`${date}T00:00:00Z`).getUTCDay()]!;
}
export function docTime(t: string): string {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
/** ISO timestamp → "05 December 2026, 03:42 PM IST". */
export function docStamp(iso: string, lang: DocLang): string {
  const ist = new Date(new Date(iso).getTime() + IST).toISOString();
  return `${docDate(ist.slice(0, 10), lang)}, ${docTime(ist.slice(11, 16))} IST`;
}
export function rupees(paise: number | null | undefined): string {
  if (paise == null) return "—";
  const v = paise / 100;
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export function slipTimeText(d: SlipDoc): string {
  const a = d.appointment;
  if (a.startTime && d.requestMode === "slot") return a.endTime ? `${docTime(a.startTime)} – ${docTime(a.endTime)}` : docTime(a.startTime);
  const w = a.window ? label(d.lang, a.window as LabelKey) : "";
  return a.startTime ? `${w} · ${docTime(a.startTime)}` : `${w} (${label(d.lang, "preferred")})`;
}
export const genderText = (g: string | null, lang: DocLang) => (g === "female" || g === "male" || g === "other" ? label(lang, g) : null);

/** Professional download names. */
export const slipFilename = (ref: string, lang: DocLang) => `Pankaj-ENT-Appointment-${ref}${lang === "hi" ? "-Hindi" : ""}.pdf`;
export const receiptFilename = (no: string, kind: "payment" | "refund") => `Pankaj-ENT-${kind === "refund" ? "Refund" : "Payment"}-Receipt-${no}.pdf`;

/** QR code matrix (error correction M). Contains only the secure status link — no patient details. */
export function qrMatrix(text: string): boolean[][] {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

/** WhatsApp confirmation text the patient sends or shares themselves: no age, mobile or medical details. */
export function whatsappConfirmationText(d: SlipDoc): string {
  const L = (en: string, hi: string) => (d.lang === "hi" ? hi : en);
  return [
    `${d.hospital.name}`,
    L("Appointment details", "अपॉइंटमेंट विवरण"),
    `${label(d.lang, "bookingNo")}: ${d.reference}`,
    `${label(d.lang, "doctor")}: ${d.appointment.doctor}`,
    `${label(d.lang, "date")}: ${docDate(d.appointment.date, d.lang)} (${docWeekday(d.appointment.date, d.lang)})`,
    `${label(d.lang, "time")}: ${slipTimeText(d)}`,
    `${L("Status", "स्थिति")}: ${statusText(d.status, d.awaitingPayment, d.lang)}`,
    `${label(d.lang, "payStatus")}: ${paymentStateText(d.payment.state, d.lang)}`,
    `${L("View or download the slip", "पर्ची देखें या डाउनलोड करें")}: ${d.verifyUrl}`,
  ].join("\n");
}
