// Starts one throw-away MongoDB replica set (needed for transactions) for the whole test run.
// Set MONGODB_TEST_URI to use an existing test replica set instead. The application's real database is never used.
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext { mongoUri: string }
}

export default async function setup(project: TestProject) {
  if (process.env.MONGODB_TEST_URI) {
    project.provide("mongoUri", process.env.MONGODB_TEST_URI);
    return;
  }
  process.env.MONGOMS_VERSION ??= "7.0.24";
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  project.provide("mongoUri", replSet.getUri());
  return async () => { await replSet.stop(); };
}
