// WebCrypto helpers (work in Cloudflare Workers and Node 22). No secrets are logged.
const enc = new TextEncoder();

export function bytesToB64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function b64urlToBytes(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
export function toHex(buf: ArrayBuffer | Uint8Array): string {
  return [...(buf instanceof Uint8Array ? buf : new Uint8Array(buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function randomToken(bytes = 32): string {
  return bytesToB64url(crypto.getRandomValues(new Uint8Array(bytes)));
}
export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const data = typeof input === "string" ? enc.encode(input) : input;
  return toHex(await crypto.subtle.digest("SHA-256", data as BufferSource));
}
export async function hmacSha256Hex(secret: string, message: string | Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const data = typeof message === "string" ? enc.encode(message) : message;
  return toHex(await crypto.subtle.sign("HMAC", key, data as BufferSource));
}
/** Constant-time comparison of two strings */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Password hashing: PBKDF2-HMAC-SHA256, 100,000 iterations (the Workers runtime maximum), 16-byte salt.
const PBKDF2_ITERATIONS = 100_000;
export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iterations);
  return `pbkdf2_sha256$${iterations}$${bytesToB64url(salt)}$${bytesToB64url(hash)}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, iter, saltB64, hashB64] = stored.split("$");
  if (alg !== "pbkdf2_sha256" || !iter || !saltB64 || !hashB64) return false;
  const n = Number(iter);
  if (!Number.isInteger(n) || n < 10_000 || n > 100_000) return false;
  const hash = await pbkdf2(password, b64urlToBytes(saltB64), n);
  return safeEqual(bytesToB64url(hash), hashB64);
}
async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" }, key, 256);
  return new Uint8Array(bits);
}

/** Reference format PENT-YYYYMMDD-XXXXX (booking date in IST + 5 random characters from an unambiguous alphabet; never sequential).
    A reference alone never opens a booking: the mobile number or the secret access token is also required. */
export function appointmentReference(dateIST: string): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(5));
  const code = [...r].map((b) => alphabet[b % alphabet.length]).join("");
  return `PENT-${dateIST.replace(/-/g, "")}-${code}`;
}

/** Hash an IP (or other identifier) with a server secret so raw IPs are never stored. */
export async function hashIdentifier(value: string, secret: string): Promise<string> {
  return (await hmacSha256Hex(secret, value)).slice(0, 32);
}
