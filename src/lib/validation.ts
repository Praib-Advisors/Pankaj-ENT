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
const reference = z.string().trim().toUpperCase().regex(/^PEH-\d{6}-[A-Z2-9]{5}$/, "Enter the reference exactly as shown (e.g. PEH-261201-AB3CD)");

export const appointmentRequestSchema = z.object({
  idempotencyKey: z.string().min(16).max(80),
  specialityId: z.string().max(80).nullable().optional(),
  treatmentId: z.string().max(80).nullable().optional(),
  doctorId: z.string().min(1).max(80),
  date,
  startTime: time,
  name: personName,
  phone: mobile,
  email: optionalEmail,
  visitType: z.enum(["new", "follow_up"]).default("new"),
  consent: z.literal(true, { message: "Consent is required to submit a request" }),
  locale: z.enum(["en", "hi"]).default("en"),
  website: z.string().max(0).optional(), // honeypot: must stay empty
  turnstileToken: z.string().max(2048).optional(),
});

export const lookupSchema = z.object({ reference, phone: mobile });
export const rescheduleSchema = lookupSchema.extend({ date, startTime: time });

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

export type AppointmentRequest = z.infer<typeof appointmentRequestSchema>;
export type EnquiryInput = z.infer<typeof enquirySchema>;
