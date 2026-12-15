// Transactional email templates (English / Hindi): responsive HTML in the hospital's colours with the original logo,
// each with a plain-text version. Content is minimal: no medical details, no passwords.
import { docDate, docWeekday, docTime, rupees } from "../documents/model";

export interface EmailBrand { base: string; name: string; phoneDisplay: string; email: string; address: string }
export interface Email { template: string; subject: string; html: string; text: string }
type Lang = "en" | "hi";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function layout(b: EmailBrand, lang: Lang, template: string, subject: string, c: { title: string; lines: string[]; rows?: [string, string][]; button?: { label: string; url: string }; note?: string }): Email {
  const hi = lang === "hi";
  const font = hi ? "'Noto Sans Devanagari',Poppins,Arial,sans-serif" : "Poppins,'Segoe UI',Arial,sans-serif";
  const footer = [b.name, b.address, `${hi ? "फ़ोन / व्हाट्सऐप" : "Phone / WhatsApp"}: ${b.phoneDisplay} · ${b.email}`];
  const auto = hi ? "यह स्वचालित ईमेल है। अगर यह रिक्वेस्ट आपने नहीं भेजी थी, तो इसे अनदेखा करें।" : "This is an automated email. If you did not expect it, you can ignore it.";
  const rows = c.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border:1px solid #e4e7f9;border-radius:10px;border-collapse:separate">${c.rows.map(([k, v], i) => `<tr><td style="padding:9px 14px;color:#5f5f66;font-size:13px;width:40%;vertical-align:top;${i ? "border-top:1px solid #e4e7f9;" : ""}">${esc(k)}</td><td style="padding:9px 14px;color:#1a1a1a;font-size:14px;font-weight:600;${i ? "border-top:1px solid #e4e7f9;" : ""}">${esc(v)}</td></tr>`).join("")}</table>` : "";
  const button = c.button ? `<p style="margin:22px 0"><a href="${esc(c.button.url)}" style="display:inline-block;background:#192273;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:13px 28px;border-radius:26px">${esc(c.button.label)}</a></p><p style="font-size:12px;color:#5b6878;word-break:break-all;margin:0 0 8px">${hi ? "बटन काम न करे तो यह लिंक खोलें:" : "If the button does not work, open this link:"}<br><a href="${esc(c.button.url)}" style="color:#3441b8">${esc(c.button.url)}</a></p>` : "";
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f3f3ff;font-family:${font}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f3ff;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="padding:22px 28px 16px;border-bottom:3px solid #192273"><img src="${esc(b.base)}/media/brand/pankaj-ent-logo${hi ? "-hindi" : ""}.png" alt="${esc(b.name)}" height="48" style="height:48px;width:auto;border:0;display:block"></td></tr>
<tr><td style="padding:24px 28px;color:#5f5f66;font-size:15px;line-height:1.65">
<h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;color:#192273">${esc(c.title)}</h1>
${c.lines.map((l) => `<p style="margin:0 0 10px">${esc(l)}</p>`).join("")}${rows}${button}
${c.note ? `<p style="margin:12px 0 0;font-size:13px;color:#0f8f86">${esc(c.note)}</p>` : ""}
</td></tr>
<tr><td style="padding:16px 28px 22px;background:#f6f7fd;color:#5f5f66;font-size:12px;line-height:1.6">${footer.map(esc).join("<br>")}<br><span style="color:#5b6878">${esc(auto)}</span></td></tr>
</table></td></tr></table></body></html>`;
  const text = [c.title, "", ...c.lines, ...(c.rows ? ["", ...c.rows.map(([k, v]) => `${k}: ${v}`)] : []), ...(c.button ? ["", `${c.button.label}: ${c.button.url}`] : []), ...(c.note ? ["", c.note] : []), "", "--", ...footer, auto].join("\n");
  return { template, subject, html, text };
}

export function welcomeEmail(b: EmailBrand, lang: Lang, name: string, portalUrl: string): Email {
  return lang === "hi"
    ? layout(b, lang, "welcome", `${b.name} में आपका स्वागत है`, { title: `स्वागत है, ${name}`, lines: ["आपका पेशेंट अकाउंट तैयार है और आपका ईमेल कन्फ़र्म हो गया है।", "आप अपने अपॉइंटमेंट, पर्ची और रसीदें एक ही जगह देख सकते हैं।"], button: { label: "मेरा अकाउंट खोलें", url: portalUrl } })
    : layout(b, lang, "welcome", `Welcome to ${b.name}`, { title: `Welcome, ${name}`, lines: ["Your patient account is ready and your email is verified.", "You can see your appointments, appointment slips and receipts in one place."], button: { label: "Open my account", url: portalUrl } });
}
export function verifyEmailEmail(b: EmailBrand, lang: Lang, name: string, url: string): Email {
  return lang === "hi"
    ? layout(b, lang, "verify_email", "अपना ईमेल वेरिफ़ाई करें", { title: "अपना ईमेल वेरिफ़ाई करें", lines: [`नमस्ते ${name},`, "यह पक्का करने के लिए कि यह ईमेल आपका है, नीचे दिया बटन दबाएँ। लिंक 24 घंटे तक और एक बार ही चलेगा।"], button: { label: "ईमेल वेरिफ़ाई करें", url } })
    : layout(b, lang, "verify_email", "Verify your email address", { title: "Verify your email address", lines: [`Hello ${name},`, "Press the button to confirm that this email address is yours. The link works once, for 24 hours."], button: { label: "Verify my email", url } });
}
export function resetPasswordEmail(b: EmailBrand, lang: Lang, name: string, url: string): Email {
  return lang === "hi"
    ? layout(b, lang, "reset_password", "पासवर्ड बदलें", { title: "पासवर्ड बदलें", lines: [`नमस्ते ${name},`, "नया पासवर्ड बनाने के लिए नीचे दिया बटन दबाएँ। लिंक 60 मिनट तक और एक बार ही चलेगा।", "अगर यह रिक्वेस्ट आपने नहीं भेजी थी, तो कुछ न करें; आपका पासवर्ड वही रहेगा।"], button: { label: "नया पासवर्ड बनाएँ", url } })
    : layout(b, lang, "reset_password", "Reset your password", { title: "Reset your password", lines: [`Hello ${name},`, "Press the button to choose a new password. The link works once, for 60 minutes.", "If you did not ask for this, do nothing; your password stays the same."], button: { label: "Choose a new password", url } });
}

export interface ApptEmailData { name: string; reference: string; doctor: string; date: string; time: string | null; window: string | null; url: string; payment: string }
function apptRows(lang: Lang, a: ApptEmailData): [string, string][] {
  const hi = lang === "hi";
  return [
    [hi ? "बुकिंग नंबर" : "Booking number", a.reference],
    [hi ? "डॉक्टर" : "Doctor", a.doctor],
    [hi ? "तारीख" : "Date", `${docDate(a.date, lang)} (${docWeekday(a.date, lang)})`],
    [hi ? "समय" : "Time", a.time ? `${docTime(a.time)} IST` : a.window ?? "—"],
    [hi ? "पेमेंट" : "Payment", a.payment],
  ];
}
export function appointmentEmail(b: EmailBrand, lang: Lang, event: "confirmed" | "rescheduled" | "cancelled" | "documents", a: ApptEmailData): Email {
  const hi = lang === "hi";
  const T = {
    confirmed: hi ? ["अपॉइंटमेंट पक्का", "आपका अपॉइंटमेंट पक्का हो गया है।"] : ["Appointment confirmed", "Your appointment is confirmed."],
    rescheduled: hi ? ["अपॉइंटमेंट का समय बदला गया", "आपके अपॉइंटमेंट का नया समय नीचे है।"] : ["Appointment rescheduled", "Your appointment has a new time, shown below."],
    cancelled: hi ? ["अपॉइंटमेंट रद्द", "आपका अपॉइंटमेंट रद्द कर दिया गया है।"] : ["Appointment cancelled", "Your appointment has been cancelled."],
    documents: hi ? ["आपकी अपॉइंटमेंट पर्ची और रसीद", "अपनी पर्ची और रसीद देखने या डाउनलोड करने के लिए लॉगिन करें।"] : ["Your appointment slip and receipt", "Log in to view or download your appointment slip and receipts."],
  }[event];
  return layout(b, lang, `appointment_${event}`, `${T[0]} — ${a.reference}`, {
    title: T[0]!, lines: [hi ? `नमस्ते ${a.name},` : `Hello ${a.name},`, T[1]!], rows: apptRows(lang, a),
    button: event === "cancelled" ? { label: hi ? "नया अपॉइंटमेंट बुक करें" : "Book another appointment", url: `${b.base}${hi ? "/hi" : ""}/book-appointment/` } : { label: hi ? "पर्ची और रसीद देखें" : "View slip and receipts", url: a.url },
    note: event === "cancelled" ? undefined : hi ? "सुरक्षा के लिए इस लिंक पर आपको अपने अकाउंट में लॉगिन करना होगा।" : "For your privacy the link asks you to log in to your account.",
  });
}
export function paymentEmail(b: EmailBrand, lang: Lang, a: ApptEmailData & { amountPaise: number; receiptNumber: string }): Email {
  const hi = lang === "hi";
  return layout(b, lang, "payment_received", hi ? `पेमेंट मिल गया — ${a.receiptNumber}` : `Payment received — ${a.receiptNumber}`, {
    title: hi ? "पेमेंट मिल गया" : "Payment received",
    lines: [hi ? `नमस्ते ${a.name},` : `Hello ${a.name},`, hi ? "आपकी कंसल्टेशन फीस मिल गई है।" : "We have received your consultation fee."],
    rows: [[hi ? "रसीद नंबर" : "Receipt number", a.receiptNumber], [hi ? "मिली हुई रकम" : "Amount received", rupees(a.amountPaise)], ...apptRows(lang, a).slice(0, 4)],
    button: { label: hi ? "रसीद डाउनलोड करें" : "Download receipt", url: a.url },
    note: hi ? "यह पेमेंट मिलने की रसीद है, टैक्स बिल नहीं।" : "This acknowledges your payment; it is not a tax invoice.",
  });
}
