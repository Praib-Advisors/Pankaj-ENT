import { execFileSync } from "node:child_process";

// Removes the public content that the admin tests publish (a notice and an FAQ), so a test run never leaves them showing on the
// local site. The same two deletions also run at the start of every run (global-setup.ts).
export default async function globalTeardown() {
  if ((process.env.E2E_BASE_URL ?? "http://localhost:3000").match(/pankajent\.com|staging/)) return;
  const persist = process.env.E2E_PERSIST_TO;
  const sql = "DELETE FROM announcements WHERE message LIKE 'E2E notice:%'; DELETE FROM faqs WHERE question = 'Is parking available?';";
  execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--command", process.platform === "win32" ? `"${sql}"` : sql, ...(persist ? [`--persist-to=${persist}`] : [])], { stdio: "pipe", shell: process.platform === "win32" });
}
