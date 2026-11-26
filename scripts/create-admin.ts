// Creates (or resets) a staff account.
//   node --experimental-strip-types scripts/create-admin.ts --email you@example.com --name "Your Name" --role super_admin [--remote --env production]
//   (--persist-to <dir> targets a separate local database, used by isolated test runs)
// Password: taken from the ADMIN_PASSWORD environment variable, otherwise a random one is generated and printed ONCE
// (the account is then flagged must_change_password).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashPassword, randomToken } from "../src/lib/server/crypto.ts";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const email = arg("email")?.toLowerCase();
const name = arg("name") ?? "Administrator";
const role = arg("role") ?? "super_admin";
const remote = args.includes("--remote");
const env = arg("env");
const doctor = arg("doctor-id");
const persistTo = arg("persist-to");
if (!email || !/^[^@\s]+@[^@\s]+$/.test(email)) { console.error("--email is required"); process.exit(1); }
if (!["super_admin", "hospital_manager", "receptionist", "doctor", "content_editor"].includes(role)) { console.error("invalid --role"); process.exit(1); }

const provided = process.env.ADMIN_PASSWORD;
if (provided && provided.length < 12) { console.error("ADMIN_PASSWORD must be at least 12 characters"); process.exit(1); }
const password = provided ?? randomToken(12);
const hash = await hashPassword(password);
const id = crypto.randomUUID();
const q = (v: string | null) => (v === null ? "NULL" : `'${v.replace(/'/g, "''")}'`);
const sql = [
  `INSERT INTO users (id, email, name, password_hash, status, doctor_id, must_change_password) VALUES (${q(id)}, ${q(email)}, ${q(name)}, ${q(hash)}, 'active', ${q(doctor ?? null)}, ${provided ? 0 : 1})`,
  `  ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name, status = 'active', failed_logins = 0, locked_until = NULL, must_change_password = excluded.must_change_password, doctor_id = COALESCE(excluded.doctor_id, users.doctor_id);`,
  `INSERT OR IGNORE INTO user_roles (user_id, role_id) SELECT id, ${q(role)} FROM users WHERE email = ${q(email)};`,
].join("\n");
const file = path.join(os.tmpdir(), `pent-admin-${Date.now()}.sql`);
fs.writeFileSync(file, sql);
try {
  const wranglerArgs = ["wrangler", "d1", "execute", "DB", remote ? "--remote" : "--local", `--file=${file}`, ...(env ? ["--env", env] : []), ...(persistTo && !remote ? [`--persist-to=${persistTo}`] : [])];
  execFileSync("npx", wranglerArgs, { stdio: "inherit", shell: process.platform === "win32" });
} finally {
  fs.unlinkSync(file);
}
console.log(`\nStaff account ready: ${email} (role: ${role})`);
if (!provided) console.log(`Temporary password (shown once, change it after first sign-in): ${password}`);
