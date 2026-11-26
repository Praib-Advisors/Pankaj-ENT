// Creates (or resets) a staff account.
//   npm run admin:create -- --email you@example.com --name "Your Name" --role super_admin
// Reads MONGODB_URI and MONGODB_DB from .env; set MONGODB_DB in the shell to target another database.
// Password: taken from the ADMIN_PASSWORD environment variable, otherwise a random one is generated and printed ONCE
// (the account is then flagged must_change_password).
import { connectMongo, findOne, insert, update, wrapClient } from "../src/lib/server/mongo.ts";
import { hashPassword, randomToken } from "../src/lib/server/crypto.ts";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const email = arg("email")?.toLowerCase();
const name = arg("name") ?? "Administrator";
const role = arg("role") ?? "super_admin";
const doctor = arg("doctor-id");
if (!email || !/^[^@\s]+@[^@\s]+$/.test(email)) { console.error("--email is required"); process.exit(1); }
if (!["super_admin", "hospital_manager", "receptionist", "doctor", "content_editor"].includes(role)) { console.error("invalid --role"); process.exit(1); }

const uri = process.env.MONGODB_URI?.trim();
const dbName = process.env.MONGODB_DB?.trim();
if (!uri || !dbName) { console.error("MONGODB_URI and MONGODB_DB must be set (in .env)."); process.exit(1); }

const provided = process.env.ADMIN_PASSWORD;
if (provided && provided.length < 12) { console.error("ADMIN_PASSWORD must be at least 12 characters"); process.exit(1); }
const password = provided ?? randomToken(12);
const hash = await hashPassword(password);

const client = await connectMongo(uri);
try {
  const db = wrapClient(client, dbName);
  const account = { name, password_hash: hash, status: "active", failed_logins: 0, locked_until: null, must_change_password: provided ? 0 : 1, roles: [role] };
  const existing = await findOne<{ id: string }>(db, "users", { email });
  if (existing) await update(db, "users", { id: existing.id }, { ...account, ...(doctor ? { doctor_id: doctor } : {}) });
  else await insert(db, "users", { email, ...account, doctor_id: doctor ?? null });
} finally {
  await client.close();
}
console.log(`\nStaff account ready in database "${dbName}": ${email} (role: ${role})`);
if (!provided) console.log(`Temporary password (shown once, change it after first sign-in): ${password}`);
