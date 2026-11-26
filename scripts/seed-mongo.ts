// Prepares a MongoDB database: creates the indexes the application relies on and adds the website content.
// Safe to run again: existing documents (including admin edits) are never overwritten.
//   npm run db:seed                 (reads MONGODB_URI and MONGODB_DB from .env)
//   npm run db:seed:dev             also adds DEVELOPMENT-ONLY sample OPD schedules and a sample fee
// Set the MONGODB_DB environment variable to target another database; it takes priority over .env.
import { connectMongo, ensureIndexes, wrapClient } from "../src/lib/server/mongo.ts";
import { contentDocuments, seedDevelopmentData, seedMissing } from "./seed-data.ts";

const uri = process.env.MONGODB_URI?.trim();
const dbName = process.env.MONGODB_DB?.trim();
const dev = process.argv.includes("--dev");
if (!uri || !dbName) { console.error("MONGODB_URI and MONGODB_DB must be set (in .env)."); process.exit(1); }
if (dev && !/(dev|test|local|e2e)/i.test(dbName)) {
  console.error(`--dev adds synthetic data and is only allowed for a development or test database (name containing dev/test/local/e2e). Got "${dbName}".`);
  process.exit(1);
}

const client = await connectMongo(uri);
try {
  const db = wrapClient(client, dbName);
  console.log(`Database: ${dbName}`);
  console.log(`Indexes ensured: ${await ensureIndexes(db)}`);
  const added = await seedMissing(db, contentDocuments());
  console.log("Content added:", Object.entries(added).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(", ") || "nothing new");
  if (dev) { await seedDevelopmentData(db); console.log("Development sample data added (OPD schedules and fee are NOT verified)."); }
} finally {
  await client.close();
}
