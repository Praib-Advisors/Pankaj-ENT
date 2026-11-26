import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { after } from "next/server";
import type { MongoClient } from "mongodb";
import { connectMongo, wrapClient, type Db } from "./mongo";

export type { Db } from "./mongo";

export async function getEnv(): Promise<CloudflareEnv> {
  const ctx = await getCloudflareContext({ async: true });
  return ctx.env as CloudflareEnv;
}

// Cloudflare Workers do not allow a connection opened by one request to be used by another, so each request
// gets its own client (shared by all queries of that request) and closes it after the response is sent.
// `next dev` runs on Node, where one client is simply reused.
const perRequest = new WeakMap<object, Promise<MongoClient>>();
let shared: Promise<MongoClient> | null = null;

const isWorkersRuntime = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

export async function getDb(): Promise<Db> {
  const { env, ctx } = await getCloudflareContext({ async: true });
  const vars = env as CloudflareEnv;
  const uri = vars.MONGODB_URI || process.env.MONGODB_URI;
  const dbName = vars.MONGODB_DB || process.env.MONGODB_DB;
  if (!uri || !dbName) throw new Error("MONGODB_URI and MONGODB_DB must be configured");

  if (!isWorkersRuntime()) {
    shared ??= connectMongo(uri, { maxPoolSize: 10 }).catch((e) => { shared = null; throw e; });
    return wrapClient(await shared, dbName);
  }

  const key = ctx as object;
  let pending = perRequest.get(key);
  if (!pending) {
    pending = connectMongo(uri, { maxPoolSize: 2, minPoolSize: 0, serverMonitoringMode: "poll" });
    perRequest.set(key, pending);
    const opened = pending;
    const close = async () => { perRequest.delete(key); await (await opened).close(); };
    try { after(() => close().catch(() => {})); }
    catch { /* outside a Next request scope: the runtime drops the sockets when the request ends */ }
  }
  return wrapClient(await pending, dbName);
}

export function newId(): string {
  return crypto.randomUUID();
}
