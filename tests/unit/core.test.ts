import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, safeEqual, hmacSha256Hex, appointmentReference, randomToken, sha256Hex } from "../../src/lib/server/crypto";
import { appointmentRequestSchema, lookupSchema, enquirySchema } from "../../src/lib/validation";
import { ROLES, PERMISSIONS, hasPermission, type Permission } from "../../src/lib/rbac";
import { sanitizeMetadata } from "../../src/lib/server/audit";
import { maskPhone, formatINR } from "../../src/lib/utils";
import { addDays, todayIST, weekdayOf, isValidDate, minutesToTime, timeToMinutes } from "../../src/lib/time";
import { RESOURCES, parseForm } from "../../src/lib/server/admin-resources";
import { stripIdentifiers } from "../../src/lib/server/assistant";
import { renderTemplate } from "../../src/lib/server/notify";

describe("password hashing", () => {
  it("verifies the right password and rejects wrong ones", async () => {
    const h = await hashPassword("Correct-Horse-9", 10_000);
    expect(h).toMatch(/^pbkdf2_sha256\$10000\$/);
    expect(await verifyPassword("Correct-Horse-9", h)).toBe(true);
    expect(await verifyPassword("correct-horse-9", h)).toBe(false);
  });
  it("uses a unique salt per hash and never stores the password", async () => {
    const [a, b] = await Promise.all([hashPassword("Same-Password-1", 10_000), hashPassword("Same-Password-1", 10_000)]);
    expect(a).not.toBe(b);
    expect(a).not.toContain("Same-Password-1");
  });
  it("rejects malformed or weak-iteration hashes", async () => {
    expect(await verifyPassword("x", "garbage")).toBe(false);
    expect(await verifyPassword("x", "pbkdf2_sha256$1$AAAA$AAAA")).toBe(false);
    expect(await verifyPassword("x", "md5$100000$AAAA$AAAA")).toBe(false);
  });
});

describe("crypto helpers", () => {
  it("safeEqual compares correctly", () => { expect(safeEqual("abc", "abc")).toBe(true); expect(safeEqual("abc", "abd")).toBe(false); expect(safeEqual("abc", "abcd")).toBe(false); });
  it("HMAC matches a known vector", async () => {
    expect(await hmacSha256Hex("key", "The quick brown fox jumps over the lazy dog")).toBe("f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8");
  });
  it("SHA-256 known vector", async () => { expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"); });
  it("random tokens are long and unique", () => { const a = randomToken(), b = randomToken(); expect(a).not.toBe(b); expect(a.length).toBeGreaterThanOrEqual(43); });
  it("references are non-sequential, unambiguous and dated", () => {
    const refs = new Set(Array.from({ length: 200 }, () => appointmentReference("2026-12-03")));
    expect(refs.size).toBeGreaterThan(195);
    for (const r of refs) expect(r).toMatch(/^PENT-20261203-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/);
  });
});

describe("validation schemas", () => {
  const base = { idempotencyKey: "0123456789abcdef", doctorId: "d1", date: "2026-12-01", startTime: "10:00", age: 34, name: "Asha Verma", phone: "98765 43210", consent: true, visitType: "new", locale: "en" };
  it("normalises Indian mobile numbers to E.164", () => {
    expect(appointmentRequestSchema.parse(base).phone).toBe("+919876543210");
    expect(appointmentRequestSchema.parse({ ...base, phone: "+91-9876543210" }).phone).toBe("+919876543210");
    // A mobile number that itself starts with 91 keeps all ten digits.
    expect(appointmentRequestSchema.parse({ ...base, phone: "9198765432" }).phone).toBe("+919198765432");
    expect(appointmentRequestSchema.parse({ ...base, phone: "+91 91987 65432" }).phone).toBe("+919198765432");
    expect(appointmentRequestSchema.parse({ ...base, phone: "09876543210" }).phone).toBe("+919876543210");
  });
  it("requires explicit consent", () => { expect(appointmentRequestSchema.safeParse({ ...base, consent: false }).success).toBe(false); expect(appointmentRequestSchema.safeParse({ ...base, consent: undefined }).success).toBe(false); });
  it("rejects invalid phone, name, date, time", () => {
    for (const bad of [{ phone: "12345" }, { phone: "5876543210" }, { name: "A" }, { name: "<script>" }, { date: "01-12-2026" }, { startTime: "25:99x" }]) expect(appointmentRequestSchema.safeParse({ ...base, ...bad }).success).toBe(false);
  });
  it("treats a filled honeypot as invalid", () => { expect(appointmentRequestSchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false); });
  it("validates booking references strictly (no enumeration patterns)", () => {
    expect(lookupSchema.safeParse({ reference: "peh-261201-ab3cd", phone: "9876543210" }).success).toBe(true);
    expect(lookupSchema.safeParse({ reference: "PEH-1", phone: "9876543210" }).success).toBe(false);
    expect(lookupSchema.safeParse({ reference: "' OR 1=1 --", phone: "9876543210" }).success).toBe(false);
  });
  it("enquiries need consent and accept optional email", () => {
    const e = { type: "contact", name: "Ravi Kumar", phone: "9811122233", email: "", consent: true };
    expect(enquirySchema.parse(e).email).toBeNull();
    expect(enquirySchema.safeParse({ ...e, consent: false }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...e, email: "not-an-email" }).success).toBe(false);
  });
});

describe("RBAC", () => {
  const can = (role: string, p: Permission) => hasPermission(ROLES[role]!.permissions, p);
  it("super admin has every permission", () => { for (const p of Object.keys(PERMISSIONS)) expect(can("super_admin", p as Permission)).toBe(true); });
  it("hospital manager cannot manage staff accounts", () => { expect(can("hospital_manager", "users.manage")).toBe(false); expect(can("hospital_manager", "content.publish")).toBe(true); });
  it("receptionist handles appointments/enquiries but not content, settings or staff", () => {
    for (const p of ["appointments.view_all", "appointments.manage", "opd.manage", "enquiries.manage", "patients.view"] as Permission[]) expect(can("receptionist", p)).toBe(true);
    for (const p of ["content.manage", "content.publish", "settings.manage", "users.manage", "audit.view", "doctors.manage", "flags.manage", "payments.refund"] as Permission[]) expect(can("receptionist", p)).toBe(false);
    for (const p of ["payments.record", "schedules.manage"] as Permission[]) expect(can("receptionist", p)).toBe(true);
  });
  it("doctors only get own-record access", () => {
    expect(can("doctor", "appointments.view_own")).toBe(true);
    for (const p of ["appointments.view_all", "appointments.manage", "appointments.export", "patients.view", "content.manage", "users.manage"] as Permission[]) expect(can("doctor", p)).toBe(false);
  });
  it("content editors have no patient data access and cannot publish", () => {
    for (const p of ["appointments.view_all", "appointments.view_own", "patients.view", "enquiries.manage", "appointments.export", "content.publish", "users.manage", "settings.manage"] as Permission[]) expect(can("content_editor", p)).toBe(false);
    expect(can("content_editor", "content.manage")).toBe(true);
  });
  it("every role permission exists in the permission catalogue", () => { for (const r of Object.values(ROLES)) for (const p of r.permissions) expect(PERMISSIONS).toHaveProperty(p); });
  it("every admin resource is guarded by a real permission", () => { for (const r of RESOURCES) expect(PERMISSIONS).toHaveProperty(r.perm); });
});

describe("audit log hygiene", () => {
  it("redacts credential-like fields recursively", () => {
    const out = sanitizeMetadata({ password: "x", nested: { otp: "123456", api_key: "k", token: "t", ok: "fine" }, list: [{ secret: "s", n: 1 }] }) as Record<string, unknown>;
    expect(JSON.stringify(out)).not.toMatch(/123456|"x"|"k"|"t"|"s"/);
    expect((out.nested as Record<string, string>).ok).toBe("fine");
  });
});

describe("utilities", () => {
  it("masks phone numbers", () => { expect(maskPhone("+919876543210")).toBe("+91•••••••210"); expect(maskPhone("98765")).toBe("•••"); });
  it("formats rupees from paise", () => { expect(formatINR(80000)).toContain("800"); expect(formatINR(null)).toBeNull(); });
  it("IST date helpers", () => {
    expect(todayIST(new Date("2026-12-01T20:00:00Z"))).toBe("2026-12-02"); // 01:30 IST next day
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekdayOf("2026-12-01")).toBe(2);
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(minutesToTime(timeToMinutes("09:05") + 30)).toBe("09:35");
  });
  it("redacts personal identifiers before any external AI call", () => {
    const s = stripIdentifiers("Call me on +91 98765 43210 or a@b.co about PEH-261201-AB3CD");
    expect(s).not.toMatch(/98765|a@b\.co|AB3CD/);
  });
  it("renders template variables safely", () => { expect(renderTemplate("Hi {{name}}, ref {{reference}} {{missing}}", { name: "A", reference: "R1" })).toBe("Hi A, ref R1 "); });
});

describe("admin form parsing", () => {
  const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
  const faq = RESOURCES.find((r) => r.key === "faqs")!;
  const doctors = RESOURCES.find((r) => r.key === "doctors")!;
  it("flags missing required fields and over-long input", () => {
    const { errors } = parseForm(faq, fd({ category: "appointment", question: "", answer: "A".repeat(2000), status: "draft" }), null);
    expect(errors.join("|")).toMatch(/Question: is required/);
    expect(errors.join("|")).toMatch(/Answer: must be at most 1500/);
  });
  it("rejects values outside select options", () => { expect(parseForm(faq, fd({ category: "evil", question: "q", answer: "a", status: "draft" }), null).errors.join()).toMatch(/invalid choice/); });
  it("converts rupees to paise and validates slugs", () => {
    const ok = parseForm(doctors, fd({ slug: "dr-test", full_name: "Dr Test", consultation_fee_paise: "800", status: "draft" }), null);
    expect(ok.errors).toEqual([]);
    expect(ok.values.consultation_fee_paise).toBe(80000);
    expect(parseForm(doctors, fd({ slug: "Bad Slug!", full_name: "Dr", status: "draft" }), null).errors.join()).toMatch(/lowercase letters/);
  });
  it("ignores unknown form fields (no mass assignment)", () => {
    const { values } = parseForm(faq, fd({ category: "appointment", question: "q", answer: "a", status: "draft", id: "hacked", created_at: "x" }), null);
    expect(values).not.toHaveProperty("id"); expect(values).not.toHaveProperty("created_at");
  });
  it("rejects invalid JSON in JSON fields", () => {
    const t = RESOURCES.find((r) => r.key === "treatments")!;
    expect(parseForm(t, fd({ slug: "x", kind: "treatment", title: "T", short_title: "T", body_json: "{not json", status: "draft" }), null).errors.join()).toMatch(/not valid JSON/);
  });
});
