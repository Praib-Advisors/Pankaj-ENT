// Thin MongoDB data layer used by the whole application (and by tests and Node scripts).
// `mongodb` is imported dynamically: a top-level import can fail while a Cloudflare isolate starts.
import type { ClientSession, Collection, Document, MongoClient, MongoClientOptions } from "mongodb";
import { SCHEMA, buildDocument, buildUpdate, type CollectionName, type CollectionSpec } from "./schema.ts";

export type { CollectionName } from "./schema.ts";
export type Doc = Document & { _id: string };

export interface Db {
  c(name: CollectionName): Collection<Doc>;
  /** Runs `fn` in a transaction. MongoDB retries it on write conflicts, so `fn` must be safe to repeat. */
  tx<T>(fn: (session: ClientSession) => Promise<T>): Promise<T>;
}

export function wrapClient(client: MongoClient, dbName: string): Db {
  const database = client.db(dbName);
  return {
    c: (name) => database.collection<Doc>(name),
    async tx(fn) {
      const session = client.startSession();
      try {
        return await session.withTransaction(() => fn(session), { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
      } finally {
        await session.endSession();
      }
    },
  };
}

export async function connectMongo(uri: string, options: MongoClientOptions = {}): Promise<MongoClient> {
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000, ...options });
  await client.connect();
  return client;
}

export interface FindOptions { sort?: Record<string, 1 | -1>; limit?: number; skip?: number; fields?: string[]; session?: ClientSession }

const projection = (fields?: string[]) => (fields ? { _id: 0, ...Object.fromEntries(fields.map((f) => [f, 1])) } : { _id: 0 });

export async function findMany<T = Record<string, unknown>>(db: Db, name: CollectionName, filter: Document = {}, o: FindOptions = {}): Promise<T[]> {
  let cursor = db.c(name).find(filter, { projection: projection(o.fields), session: o.session });
  if (o.sort) cursor = cursor.sort(o.sort);
  if (o.skip) cursor = cursor.skip(o.skip);
  if (o.limit) cursor = cursor.limit(o.limit);
  return (await cursor.toArray()) as unknown as T[];
}

export async function findOne<T = Record<string, unknown>>(db: Db, name: CollectionName, filter: Document, o: FindOptions = {}): Promise<T | null> {
  return (await db.c(name).findOne(filter, { projection: projection(o.fields), sort: o.sort, session: o.session })) as unknown as T | null;
}

export const count = (db: Db, name: CollectionName, filter: Document = {}) => db.c(name).countDocuments(filter);

export async function insert(db: Db, name: CollectionName, values: Record<string, unknown>, session?: ClientSession): Promise<string> {
  const doc = buildDocument(name, values) as Doc;
  await db.c(name).insertOne(doc, { session });
  return doc._id;
}

const touches = (name: CollectionName) => "updated_at" in (SCHEMA[name] as CollectionSpec).columns;

/** Validated `$set` on every matching document; maintains updated_at. Returns the number of matched documents. */
export async function update(db: Db, name: CollectionName, filter: Document, values: Record<string, unknown>, session?: ClientSession): Promise<number> {
  const set = buildUpdate(name, { ...(touches(name) ? { updated_at: new Date().toISOString() } : {}), ...values });
  const r = await db.c(name).updateMany(filter, { $set: set }, { session });
  return r.matchedCount;
}

export async function remove(db: Db, name: CollectionName, filter: Document, session?: ClientSession): Promise<number> {
  return (await db.c(name).deleteMany(filter, { session })).deletedCount;
}

/** Case-insensitive "contains" / "starts with" match with the user's text escaped. */
export const like = (text: string, mode: "contains" | "prefix" = "contains") =>
  new RegExp(`${mode === "prefix" ? "^" : ""}${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");

export function isDuplicateKey(e: unknown, field?: string): boolean {
  const err = e as { code?: number; keyPattern?: Record<string, unknown>; message?: string };
  if (err?.code !== 11000) return false;
  return !field || Boolean(err.keyPattern && field in err.keyPattern) || Boolean(err.message?.includes(field));
}

/** Maps `ids` of one collection to a chosen text column (replaces simple joins). */
export async function labelMap(db: Db, name: CollectionName, ids: Array<string | null | undefined>, column: string): Promise<Map<string, string>> {
  const wanted = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  if (!wanted.length) return new Map();
  const rows = await findMany<Record<string, string>>(db, name, { id: { $in: wanted } }, { fields: ["id", column] });
  return new Map(rows.map((r) => [r.id!, r[column]!]));
}

/** Creates the indexes the application relies on (uniqueness rules live here). Safe to run repeatedly. */
export async function ensureIndexes(db: Db): Promise<number> {
  let n = 0;
  for (const [name, spec] of Object.entries(SCHEMA) as [CollectionName, CollectionSpec][]) {
    for (const ix of spec.indexes ?? []) {
      // Nullable unique keys (e.g. provider_order_id) only constrain documents that have a value.
      const nullableKey = ix.unique && !ix.partial && Object.keys(ix.keys).find((k) => spec.columns[k]?.nullable);
      const partial = ix.partial ?? (nullableKey ? { [nullableKey]: { $type: "string" } } : undefined);
      await db.c(name).createIndex(ix.keys, { ...(ix.unique ? { unique: true } : {}), ...(partial ? { partialFilterExpression: partial } : {}) });
      n++;
    }
  }
  return n;
}
