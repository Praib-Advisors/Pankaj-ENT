import { execFileSync } from "node:child_process";
import fs from "node:fs";

export const E2E_PASSWORD = "E2e-Local-Pass-1234";
export const ACCOUNTS = {
  admin: "e2e-admin@example.test",
  reception: "e2e-reception@example.test",
  editor: "e2e-editor@example.test",
  doctor: "e2e-doctor@example.test",
  manager: "e2e-manager@example.test",
  lockout: "e2e-lockout@example.test",
} as const;

// The server under test and this setup must use the same throw-away database:
//   E2E_MONGODB_DB=pankaj_ent_e2e (name must contain "e2e"); MONGODB_URI comes from the environment or .env.
function target(): { uri: string; dbName: string } {
  if ((process.env.E2E_BASE_URL ?? "http://localhost:3000").match(/pankajent\.com|workers\.dev|staging/)) throw new Error("Refusing to create test accounts against a remote environment");
  const dbName = process.env.E2E_MONGODB_DB ?? "pankaj_ent_e2e";
  if (!/e2e/i.test(dbName)) throw new Error(`E2E_MONGODB_DB must be a dedicated test database containing "e2e" (got "${dbName}")`);
  const fromFile = fs.existsSync(".env") ? /^MONGODB_URI=(.+)$/m.exec(fs.readFileSync(".env", "utf8"))?.[1]?.trim() : undefined;
  const uri = process.env.MONGODB_URI ?? fromFile;
  if (!uri) throw new Error("MONGODB_URI is required for end-to-end tests");
  return { uri, dbName };
}

const run = (args: string[], env: Record<string, string> = {}) => {
  const { uri, dbName } = target();
  execFileSync("node", ["--experimental-strip-types", ...args], { stdio: "pipe", env: { ...process.env, MONGODB_URI: uri, MONGODB_DB: dbName, ...env } });
};

// Clears the TEST database's rate-limit counters. A fast run signs the same test account in more often than the
// real per-account limit allows; the limit itself stays unchanged in the application.
export const clearRateLimits = () => run(["tests/e2e/db-task.ts", "clear-rate-limits"]);

// Creates test-only accounts and a second (inactive) doctor profile used for IDOR checks.
export default async function globalSetup() {
  run(["tests/e2e/db-task.ts", "setup"]);
  for (const [role, email, extra] of [
    ["super_admin", ACCOUNTS.admin, []], ["receptionist", ACCOUNTS.reception, []], ["content_editor", ACCOUNTS.editor, []],
    ["hospital_manager", ACCOUNTS.manager, []], ["doctor", ACCOUNTS.doctor, ["--doctor-id", "doc-e2e-second"]],
    ["hospital_manager", ACCOUNTS.lockout, []],
  ] as [string, string, string[]][]) {
    run(["scripts/create-admin.ts", "--email", email, "--name", `E2E ${role}`, "--role", role, ...extra], { ADMIN_PASSWORD: E2E_PASSWORD });
  }
}
