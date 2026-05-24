import { InjectionToken } from '@angular/core';

/** A primitive that can be bound to a SQL parameter or returned in a row. */
export type SqlParam = string | number | null | Uint8Array;

/** A row returned from a query, keyed by column name. */
export type Row = Record<string, SqlParam>;

/**
 * The storage engine seen by the data-access layer. This is the abstraction
 * boundary: data-access repositories depend only on this interface, never on a
 * concrete engine. Replacing the in-browser SQLite implementation with a real
 * BFF means providing a different `Database` (and repositories) — no feature
 * code changes.
 */
export interface Database {
  /** Run a statement returning no rows (DDL / INSERT / UPDATE / DELETE). */
  run(sql: string, params?: readonly SqlParam[]): void;
  /** Run a SELECT and return its rows as plain objects. */
  query<T extends Row = Row>(sql: string, params?: readonly SqlParam[]): T[];
  /** Run `work` inside a transaction, rolling back if it throws. */
  transaction<T>(work: () => T): T;
  /** Flush the in-memory database to persistent storage immediately. */
  flush(): Promise<void>;
}

export interface StorageConfig {
  /**
   * URL prefix under which the sql.js `.wasm` files are served. The engine
   * requests files like `sql-wasm-browser.wasm` relative to this prefix.
   * Defaults to `''` (current path).
   */
  wasmBaseUrl?: string;
  /** IndexedDB key under which the SQLite snapshot is persisted. */
  persistKey?: string;
}

/** Injection token for the storage engine consumed by data-access repositories. */
export const DATABASE = new InjectionToken<Database>('BOQ_DATABASE');

/** Injection token for storage configuration supplied by the application. */
export const STORAGE_CONFIG = new InjectionToken<StorageConfig>('BOQ_STORAGE_CONFIG');
