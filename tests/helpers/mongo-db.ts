// A fresh, seeded database for each test, on the throw-away replica set started in mongo-global.ts.
import { afterAll, inject } from "vitest";
import type { MongoClient } from "mongodb";
import { connectMongo, ensureIndexes, wrapClient, type Db } from "../../src/lib/server/mongo";
import { contentDocuments, seedDevelopmentData, seedMissing } from "../../scripts/seed-data";

let client: MongoClient | null = null;
const created: string[] = [];
let sequence = 0;

export async function createTestDb(opts: { devSeed?: boolean } = {}): Promise<Db> {
  client ??= await connectMongo(inject("mongoUri"));
  const name = `pent_test_${process.pid}_${Date.now().toString(36)}_${++sequence}`;
  created.push(name);
  const db = wrapClient(client, name);
  await ensureIndexes(db);
  await seedMissing(db, contentDocuments());
  if (opts.devSeed) await seedDevelopmentData(db);
  return db;
}

afterAll(async () => {
  if (!client) return;
  for (const name of created.splice(0)) await client.db(name).dropDatabase();
  await client.close();
  client = null;
});
