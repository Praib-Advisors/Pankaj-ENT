// Database work for the end-to-end tests, run as its own Node process (Playwright's TypeScript loader cannot
// load the MongoDB driver). Only ever touches the dedicated test database named in MONGODB_DB.
//   node --experimental-strip-types tests/e2e/db-task.ts setup | clear-rate-limits
import { connectMongo, wrapClient } from "../../src/lib/server/mongo.ts";

const [action] = process.argv.slice(2);
const dbName = process.env.MONGODB_DB ?? "";
if (!/e2e/i.test(dbName)) throw new Error(`Refusing to modify "${dbName}": the test database name must contain "e2e"`);

const client = await connectMongo(process.env.MONGODB_URI!);
try {
  const db = wrapClient(client, dbName);
  await db.c("rate_limits").deleteMany({});
  if (action === "setup") {
    await db.c("doctors").updateOne({ _id: "doc-e2e-second" }, { $setOnInsert: { id: "doc-e2e-second", slug: "dr-e2e-second", full_name: "Dr. E2E Second", status: "inactive", sort_order: 99, speciality_ids: [] } }, { upsert: true });
    await db.c("users").updateMany({}, { $set: { failed_logins: 0, locked_until: null } });
    // Records created by earlier runs would make the content tests ambiguous.
    await db.c("faqs").deleteMany({ question: "Is parking available?" });
    await db.c("announcements").deleteMany({ message: /^E2E notice:/ });
  }
} finally {
  await client.close();
}
