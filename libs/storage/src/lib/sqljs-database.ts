import { Injectable, inject } from '@angular/core';
import initSqlJs from 'sql.js';
import type { Database as SqlJsDb } from 'sql.js';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import { Database, Row, SqlParam, STORAGE_CONFIG } from './database';
import { migrate } from './schema';

const DEFAULT_PERSIST_KEY = 'boq.db';

/**
 * In-browser SQLite engine (sql.js / WASM) with IndexedDB persistence. The
 * concrete, swappable implementation of {@link Database} and the only code that
 * touches the storage engine directly.
 */
@Injectable()
export class SqlJsDatabase implements Database {
  private readonly config = inject(STORAGE_CONFIG, { optional: true }) ?? {};
  private db: SqlJsDb | null = null;
  private flushScheduled = false;
  private unloadRegistered = false;

  private get persistKey(): string {
    return this.config.persistKey ?? DEFAULT_PERSIST_KEY;
  }

  /** Load the WASM engine and the persisted snapshot, or create a fresh DB. */
  async init(): Promise<void> {
    if (this.db) return;
    const base = this.config.wasmBaseUrl ?? '';
    const SQL = await initSqlJs({ locateFile: (file: string) => base + file });

    let snapshot: Uint8Array | undefined;
    try {
      snapshot = await idbGet<Uint8Array>(this.persistKey);
    } catch {
      snapshot = undefined; // IndexedDB unavailable — run in-memory for the session.
    }

    this.db = snapshot ? new SQL.Database(snapshot) : new SQL.Database();
    this.db.run('PRAGMA foreign_keys = ON;');
    migrate(this);
    if (!snapshot) {
      await this.flush();
    }
    this.registerUnloadFlush();
  }

  run(sql: string, params: readonly SqlParam[] = []): void {
    this.engine().run(sql, [...params]);
    this.scheduleFlush();
  }

  query<T extends Row = Row>(sql: string, params: readonly SqlParam[] = []): T[] {
    const stmt = this.engine().prepare(sql);
    try {
      stmt.bind([...params]);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  transaction<T>(work: () => T): T {
    const db = this.engine();
    db.run('BEGIN;');
    try {
      const result = work();
      db.run('COMMIT;');
      this.scheduleFlush();
      return result;
    } catch (err) {
      db.run('ROLLBACK;');
      throw err;
    }
  }

  async flush(): Promise<void> {
    if (!this.db) return;
    const bytes = this.db.export();
    try {
      await idbSet(this.persistKey, bytes);
    } catch {
      // Persistence unavailable; keep data in memory for this session.
    }
  }

  private engine(): SqlJsDb {
    if (!this.db) {
      throw new Error('Database is not initialized. Call provideStorage() at the app root.');
    }
    return this.db;
  }

  private scheduleFlush(): void {
    if (this.flushScheduled) return;
    this.flushScheduled = true;
    queueMicrotask(() => {
      this.flushScheduled = false;
      void this.flush();
    });
  }

  /** Persist on tab hide / page unload as a durability backstop. */
  private registerUnloadFlush(): void {
    if (this.unloadRegistered || typeof document === 'undefined') return;
    this.unloadRegistered = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void this.flush();
    });
    window.addEventListener('pagehide', () => void this.flush());
  }
}
