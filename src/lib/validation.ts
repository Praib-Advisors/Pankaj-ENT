import { z } from "zod";

const mobile = z.string().trim().transform((v, ctx) => {
  const d = v.replace(/[\s()-]/g, "").replace(/^\+?91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(d)) { ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" }); return z.NEVER; }
  return `+91${d}`;
});
const personName = z.string().trim().min(2, "Enter the full name").max(80).regex(/^[\p{L}\p{M} .'-]+$/u, "Use letters only");
const optionalEmail = z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(120)]).optional().transform((v) => (v ? v.toLowerCase() : null));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");
const time = z.string().regex(/^\d{2}:\d{2}$/, "Invalid time");
/** Current format PENT-YYYYMMDD-XXXXX; earlier requests used PEH-YYMMDD-XXXXX and still work. */
export const REFERENCE_RE = /^(PENT-\d{8}-[A-Z2-9]{5}|PEH-\d{6}-[A-Z2-9]{5})$/;
const reference = z.string().trim().toUpperCase().regex(REFERENCE_RE, "Enter the booking number exactly as shown (e.g. PENT-20261205-AB3CD)");
/** Secret per-appointment access token (in the QR code and the confirmation link). */
const accessToken = z.string().regex(/^[a-f0-9]{32}$/, "Invalid link");

const timeWindow = z.enum(["morning", "afternoon", "evening"]);
const oneTime = (v: { startTime?: string; window?: string }) => Boolean(v.startTime) !== Boolean(v.window);
const oneTimeMessage = { message: "Choose a preferred time", path: ["window"] };

export const appointmentRequestSchema = z.object({
  idempotencyKey: z.string().min(16).max(80),
  specialityId: z.string().max(80).nullable().optional(),
  treatmentId: z.string().max(80).nullable().optional(),
  /** "any" = any available doctor. */
  doctorId: z.string().min(1).max(80),
  date,
  startTime: time.optional(),
  window: timeWindow.optional(),
  age: z.coerce.number({ message: "Enter the age in years" }).int("Enter the age in years").min(0, "Enter a valid age").max(120, "Enter a valid age"),
  message: z.string().trim().max(500, "Please keep the message under 500 characters").optional().transform((v) => v || null),
  entryPoint: z.string().max(100).regex(/^[A-Za-z0-9:_\/-]*$/).optional().transform((v) => v || null),
  name: personName,
  phone: mobile,
  email: optionalEmail,
  visitType: z.enum(["new", "follow_up"]).default("new"),
  gender: z.enum(["female", "male", "other"]).optional(),
  /** Slot bookings only: confirm now and pay at the hospital, or hold the slot while paying online. */
  paymentMethod: z.enum(["hospital", "online"]).optional(),
  consent: z.literal(true, { message: "Consent is required to submit a request" }),
  locale: z.enum(["en", "hi"]).default("en"),
  website: z.string().max(0).optional(), // honeypot: must stay empty
  turnstileToken: z.string().max(2048).optional(),
}).refine(oneTime, oneTimeMessage);

export const lookupSchema = z.object({ reference, phone: mobile });
/** A patient proves access with the booking number plus EITHER the registered mobile number OR the secret link token. */
const patientAccessBase = z.object({ reference, phone: mobile.optional(), token: accessToken.optional(), locale: z.enum(["en", "hi"]).optional() });
const hasProof = (v: { phone?: string; token?: string }) => Boolean(v.phone || v.token);
const proofMessage = { message: "Enter the mobile number used for booking", path: ["phone"] };
export const patientAccessSchema = patientAccessBase.refine(hasProof, proofMessage);
export const rescheduleSchema = patientAccessBase.extend({ date, startTime: time.optional(), window: timeWindow.optional() }).refine(oneTime, oneTimeMessage).refine(hasProof, proofMessage);
export const paymentVerifySchema = patientAccessBase.extend({ razorpay_order_id: z.string().max(60), razorpay_payment_id: z.string().max(60), razorpay_signature: z.string().max(128) }).refine(hasProof, proofMessage);

export const enquirySchema = z.object({
  type: z.enum(["contact", "callback", "insurance", "ayushman", "hearing_care", "general"]),
  name: personName,
  phone: mobile,
  email: optionalEmail,
  message: z.string().trim().max(1000).optional().transform((v) => v || null),
  preferredTime: z.string().trim().max(60).optional().transform((v) => v || null),
  insurer: z.string().trim().max(120).optional().transform((v) => v || null),
  scheme: z.enum(["private_insurance", "corporate", "ayushman_bharat", "other"]).optional(),
  hasCard: z.boolean().optional(),
  consent: z.literal(true, { message: "Consent is required" }),
  locale: z.enum(["en", "hi"]).default("en"),
  website: z.string().max(0).optional(),
  turnstileToken: z.string().max(2048).optional(),
});

export const otpRequestSchema = z.object({ phone: mobile, consent: z.literal(true) });
export const otpVerifySchema = z.object({ phone: mobile, code: z.string().regex(/^\d{6}$/) });
export const assistantSchema = z.object({ message: z.string().trim().min(1).max(500), lang: z.enum(["en", "hi"]).default("en") });

// ───────── patient accounts ─────────
const password = z.string().min(1, "Enter your password").max(128);
const authExtras = { locale: z.enum(["en", "hi"]).default("en"), website: z.string().max(0).optional(), turnstileToken: z.string().max(2048).optional() };
export const registerSchema = z.object({
  method: z.enum(["mobile", "email"]), fullName: z.string().trim().min(2, "Enter the full name").max(80),
  identifier: z.string().trim().min(5, "Enter your mobile number or email").max(120),
  password, confirm: z.string().max(128), consent: z.literal(true, { message: "Consent is required" }), remember: z.boolean().optional(), ...authExtras,
}).refine((v) => v.password === v.confirm, { message: "The passwords do not match", path: ["confirm"] });
export const loginSchema = z.object({ method: z.enum(["mobile", "email"]), identifier: z.string().trim().min(3).max(120), password, remember: z.boolean().optional(), ...authExtras });
export const forgotSchema = z.object({ method: z.enum(["mobile", "email"]), identifier: z.string().trim().min(3).max(120), ...authExtras });
export const linkTokenSchema = z.object({ token: z.string().min(20).max(100), locale: z.enum(["en", "hi"]).default("en") });
export const resetSchema = linkTokenSchema.extend({ password, confirm: z.string().max(128) }).refine((v) => v.password === v.confirm, { message: "The passwords do not match", path: ["confirm"] });
export const emptySchema = z.object({ all: z.boolean().optional(), locale: z.enum(["en", "hi"]).default("en") });
export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(80), age: z.union([z.literal(""), z.coerce.number().int().min(0).max(120)]), gender: z.enum(["", "female", "male", "other"]),
  language: z.enum(["en", "hi"]), notifyEmail: z.boolean(), notifyWhatsapp: z.boolean(),
});
export const passwordChangeSchema = z.object({ current: z.string().max(128), password, confirm: z.string().max(128) }).refine((v) => v.password === v.confirm, { message: "The passwords do not match", path: ["confirm"] });
export const identifierSchema = z.object({ password: z.string().max(128), kind: z.enum(["email", "mobile"]), value: z.string().trim().min(5).max(120), locale: z.enum(["en", "hi"]).default("en") });
export const referenceSchema = z.object({ reference, locale: z.enum(["en", "hi"]).default("en") });

export type PatientAccess = z.infer<typeof patientAccessSchema>;
export type AppointmentRequest = z.infer<typeof appointmentRequestSchema>;
export type EnquiryInput = z.infer<typeof enquirySchema>;
