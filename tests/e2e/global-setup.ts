import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const E2E_PASSWORD = "E2e-Local-Pass-1234";
export const ACCOUNTS = {
  admin: "e2e-admin@example.test",
  reception: "e2e-reception@example.test",
  editor: "e2e-editor@example.test",
  doctor: "e2e-doctor@example.test",
  manager: "e2e-manager@example.test",
  lockout: "e2e-lockout@example.test",
} as const;

// Clears the LOCAL rate-limit counters. A fast run signs the same test account in more often than the real
// per-account limit allows; the limit itself stays unchanged in the application.
export function clearRateLimits() {
  const persist = process.env.E2E_PERSIST_TO;
  execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--command", process.platform === "win32" ? '"DELETE FROM rate_limits"' : "DELETE FROM rate_limits", ...(persist ? [`--persist-to=${persist}`] : [])], { stdio: "pipe", shell: process.platform === "win32" });
}

// Creates LOCAL-ONLY test accounts and a second (inactive) doctor profile used for IDOR checks.
export default async function globalSetup() {
  if ((process.env.E2E_BASE_URL ?? "http://localhost:3000").match(/pankajent\.com|staging/)) throw new Error("Refusing to create test accounts against a remote environment");
  // E2E_PERSIST_TO points the setup at a throw-away local database (the server under test must use the same folder).
  const persist = process.env.E2E_PERSIST_TO;
  const sql = [
    "INSERT OR IGNORE INTO doctors (id, slug, full_name, status) VALUES ('doc-e2e-second', 'dr-e2e-second', 'Dr. E2E Second', 'inactive');",
    "DELETE FROM rate_limits;",
    // Records created by earlier runs would make the content tests ambiguous.
    "DELETE FROM faqs WHERE question = 'Is parking available?';",
    "DELETE FROM announcements WHERE message LIKE 'E2E notice:%';",
    "UPDATE users SET failed_logins = 0, locked_until = NULL;",
  ].join("\n");
  const f = path.join(os.tmpdir(), `pent-e2e-${Date.now()}.sql`);
  fs.writeFileSync(f, sql);
  const run = (args: string[], env: Record<string, string> = {}) => execFileSync("npx", args, { stdio: "pipe", shell: process.platform === "win32", env: { ...process.env, ...env } });
  try {
    run(["wrangler", "d1", "execute", "DB", "--local", `--file=${f}`, ...(persist ? [`--persist-to=${persist}`] : [])]);
    for (const [role, flag, email, extra] of [
      ["super_admin", "admin", ACCOUNTS.admin, []], ["receptionist", "reception", ACCOUNTS.reception, []], ["content_editor", "editor", ACCOUNTS.editor, []],
      ["hospital_manager", "manager", ACCOUNTS.manager, []], ["doctor", "doctor", ACCOUNTS.doctor, ["--doctor-id", "doc-e2e-second"]],
      ["hospital_manager", "lockout", ACCOUNTS.lockout, []],
    ] as [string, string, string, string[]][]) {
      void flag;
      run(["node", "--experimental-strip-types", "scripts/create-admin.ts", "--email", email, "--name", `E2E ${role}`, "--role", role, ...extra, ...(persist ? ["--persist-to", persist] : [])], { ADMIN_PASSWORD: E2E_PASSWORD });
    }
  } finally { fs.unlinkSync(f); }
}
