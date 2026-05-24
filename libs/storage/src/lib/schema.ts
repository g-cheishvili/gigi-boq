import { Database } from './database';

/**
 * Schema for the in-browser SQLite store. Mirrors the conceptual data model
 * (PRD §9). Idempotent: safe to run on every connection open. Foreign keys use
 * ON DELETE CASCADE so deleting a project removes its BOQs, entries and
 * components in one step (requires `PRAGMA foreign_keys = ON`).
 */
export function migrate(db: Database): void {
  db.run(`CREATE TABLE IF NOT EXISTS projects (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    client      TEXT NOT NULL,
    location    TEXT NOT NULL,
    description TEXT,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS boqs (
    id          TEXT PRIMARY KEY,
    project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    notes       TEXT,
    status      TEXT NOT NULL DEFAULT 'unpaid',
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS entries (
    id        TEXT PRIMARY KEY,
    boq_id    TEXT NOT NULL REFERENCES boqs(id) ON DELETE CASCADE,
    name      TEXT NOT NULL,
    position  INTEGER NOT NULL DEFAULT 0
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS components (
    id          TEXT PRIMARY KEY,
    entry_id    TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    kind        TEXT NOT NULL,
    name        TEXT NOT NULL,
    unit        TEXT,
    quantity    REAL NOT NULL DEFAULT 0,
    unit_price  REAL NOT NULL DEFAULT 0,
    position    INTEGER NOT NULL DEFAULT 0
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS settings (
    id        INTEGER PRIMARY KEY CHECK (id = 1),
    currency  TEXT NOT NULL DEFAULT 'GEL'
  );`);

  db.run(`CREATE INDEX IF NOT EXISTS idx_boqs_project ON boqs(project_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_entries_boq ON entries(boq_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_components_entry ON components(entry_id);`);

  // Single settings row (id = 1), seeded with the default currency.
  db.run(`INSERT OR IGNORE INTO settings (id, currency) VALUES (1, 'GEL');`);
}
