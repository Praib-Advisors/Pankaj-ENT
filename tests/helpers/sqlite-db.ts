// Test adapter implementing the D1 subset (prepare/bind/first/all/run/batch) over node:sqlite.
// batch() runs inside a transaction and rolls back on error, matching D1 batch semantics.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import type { Db, Stmt } from "../../src/lib/server/db";

type Param = string | number | bigint | null | Uint8Array;
const conv = (v: unknown): Param => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : (v as Param));

class SqliteStmt implements Stmt {
  constructor(private db: DatabaseSync, private sql: string, private params: Param[] = []) {}
  bind(...values: unknown[]): Stmt {
    return new SqliteStmt(this.db, this.sql, values.map(conv));
  }
  async first<T>(): Promise<T | null> {
    return this.firstSync<T>();
  }
  firstSync<T>(): T | null {
    return (this.db.prepare(this.sql).get(...this.params) as T | undefined) ?? null;
  }
  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.db.prepare(this.sql).all(...this.params) as T[] };
  }
  async run() {
    return this.runSync();
  }
  runSync() {
    const r = this.db.prepare(this.sql).run(...this.params);
    return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }
}

export class SqliteDb implements Db {
  constructor(public raw: DatabaseSync) {}
  prepare(sql: string): Stmt {
    return new SqliteStmt(this.raw, sql);
  }
  async batch(statements: Stmt[]) {
    this.raw.exec("BEGIN");
    try {
      const out = statements.map((s) => (s as SqliteStmt).runSync());
      this.raw.exec("COMMIT");
      return out;
    } catch (e) {
      this.raw.exec("ROLLBACK");
      throw e;
    }
  }
}

export function createTestDb(opts: { devSeed?: boolean } = {}): SqliteDb {
  const raw = new DatabaseSync(":memory:");
  const root = path.resolve(__dirname, "../..");
  for (const f of fs.readdirSync(path.join(root, "migrations")).sort()) raw.exec(fs.readFileSync(path.join(root, "migrations", f), "utf8"));
  if (opts.devSeed) raw.exec(fs.readFileSync(path.join(root, "seed/dev-seed.sql"), "utf8"));
  return new SqliteDb(raw);
}
