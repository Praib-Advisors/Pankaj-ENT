import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";

/** Minimal subset of the Cloudflare D1 API used by the application (also implemented by the test adapter). */
export interface Stmt {
  bind(...values: unknown[]): Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number; last_row_id?: number } }>;
}
export interface Db {
  prepare(sql: string): Stmt;
  batch(statements: Stmt[]): Promise<Array<{ results?: unknown[]; meta: { changes: number } }>>;
}

export const getEnv = cache(async (): Promise<CloudflareEnv> => {
  const ctx = await getCloudflareContext({ async: true });
  return ctx.env as CloudflareEnv;
});

export async function getDb(): Promise<Db> {
  const env = await getEnv();
  return env.DB as unknown as Db;
}

export async function one<T>(db: Db, sql: string, ...params: unknown[]): Promise<T | null> {
  return db.prepare(sql).bind(...params).first<T>();
}
export async function many<T>(db: Db, sql: string, ...params: unknown[]): Promise<T[]> {
  return (await db.prepare(sql).bind(...params).all<T>()).results;
}
export async function exec(db: Db, sql: string, ...params: unknown[]): Promise<number> {
  return (await db.prepare(sql).bind(...params).run()).meta.changes;
}
export function newId(): string {
  return crypto.randomUUID();
}
