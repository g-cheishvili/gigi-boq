import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { DATABASE, Row } from '@boq/storage';
import {
  Boq,
  BoqComponent,
  BoqDetail,
  BoqEntry,
  BoqRepository,
  BoqSummary,
  ComponentKind,
  CreateBoqInput,
  CreateComponentInput,
  CreateEntryInput,
  PaymentStatus,
  UpdateBoqInput,
  UpdateComponentInput,
  UpdateEntryInput,
} from './boq.model';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function toBoq(row: Row): Boq {
  return {
    id: row['id'] as string,
    projectId: row['project_id'] as string,
    title: row['title'] as string,
    notes: (row['notes'] as string | null) ?? null,
    status: (row['status'] as PaymentStatus) ?? 'unpaid',
    createdAt: row['created_at'] as string,
    updatedAt: row['updated_at'] as string,
  };
}

function toComponent(row: Row): BoqComponent {
  const quantity = Number(row['quantity'] ?? 0);
  const unitPrice = Number(row['unit_price'] ?? 0);
  return {
    id: row['id'] as string,
    entryId: row['entry_id'] as string,
    kind: row['kind'] as ComponentKind,
    name: row['name'] as string,
    unit: (row['unit'] as string | null) ?? null,
    quantity,
    unitPrice,
    position: Number(row['position'] ?? 0),
    total: round2(quantity * unitPrice),
  };
}

@Injectable()
export class SqlBoqRepository extends BoqRepository {
  private readonly db = inject(DATABASE);

  async listByProject(projectId: string): Promise<BoqSummary[]> {
    const rows = this.db.query(
      `SELECT b.*,
              (SELECT COUNT(*) FROM entries e WHERE e.boq_id = b.id) AS entry_count,
              (SELECT COALESCE(SUM(c.quantity * c.unit_price), 0)
                 FROM components c JOIN entries e ON c.entry_id = e.id
                WHERE e.boq_id = b.id) AS grand_total
         FROM boqs b
        WHERE b.project_id = ?
        ORDER BY datetime(b.created_at) DESC`,
      [projectId],
    );
    return rows.map((row) => ({
      ...toBoq(row),
      entryCount: Number(row['entry_count'] ?? 0),
      grandTotal: round2(Number(row['grand_total'] ?? 0)),
    }));
  }

  async getDetail(id: string): Promise<BoqDetail | null> {
    const boqRows = this.db.query(`SELECT * FROM boqs WHERE id = ?`, [id]);
    if (!boqRows.length) return null;
    const boq = toBoq(boqRows[0]);

    const entryRows = this.db.query(
      `SELECT * FROM entries WHERE boq_id = ? ORDER BY position ASC, rowid ASC`,
      [id],
    );
    const componentRows = this.db.query(
      `SELECT c.* FROM components c
         JOIN entries e ON c.entry_id = e.id
        WHERE e.boq_id = ?
        ORDER BY c.position ASC, c.rowid ASC`,
      [id],
    );

    const componentsByEntry = new Map<string, BoqComponent[]>();
    for (const row of componentRows) {
      const comp = toComponent(row);
      const list = componentsByEntry.get(comp.entryId) ?? [];
      list.push(comp);
      componentsByEntry.set(comp.entryId, list);
    }

    const entries: BoqEntry[] = entryRows.map((row) => {
      const entryId = row['id'] as string;
      const components = componentsByEntry.get(entryId) ?? [];
      const subtotal = round2(components.reduce((sum, c) => sum + c.total, 0));
      return {
        id: entryId,
        boqId: row['boq_id'] as string,
        name: row['name'] as string,
        position: Number(row['position'] ?? 0),
        components,
        subtotal,
      };
    });

    const grandTotal = round2(entries.reduce((sum, e) => sum + e.subtotal, 0));
    return { ...boq, entries, grandTotal };
  }

  async create(input: CreateBoqInput): Promise<Boq> {
    const now = new Date().toISOString();
    const boq: Boq = {
      id: crypto.randomUUID(),
      projectId: input.projectId,
      title: input.title,
      notes: input.notes ?? null,
      status: 'unpaid',
      createdAt: now,
      updatedAt: now,
    };
    this.db.run(
      `INSERT INTO boqs (id, project_id, title, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [boq.id, boq.projectId, boq.title, boq.notes, boq.status, boq.createdAt, boq.updatedAt],
    );
    return boq;
  }

  async update(id: string, changes: UpdateBoqInput): Promise<Boq> {
    const rows = this.db.query(`SELECT * FROM boqs WHERE id = ?`, [id]);
    if (!rows.length) {
      throw new Error(`BOQ ${id} not found`);
    }
    const existing = toBoq(rows[0]);
    const updated: Boq = {
      ...existing,
      title: changes.title ?? existing.title,
      notes: changes.notes !== undefined ? (changes.notes ?? null) : existing.notes,
      updatedAt: new Date().toISOString(),
    };
    this.db.run(`UPDATE boqs SET title = ?, notes = ?, updated_at = ? WHERE id = ?`, [
      updated.title,
      updated.notes,
      updated.updatedAt,
      id,
    ]);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.db.run(`DELETE FROM boqs WHERE id = ?`, [id]);
  }

  async setStatus(id: string, status: PaymentStatus): Promise<Boq> {
    const rows = this.db.query(`SELECT * FROM boqs WHERE id = ?`, [id]);
    if (!rows.length) {
      throw new Error(`BOQ ${id} not found`);
    }
    const updatedAt = new Date().toISOString();
    this.db.run(`UPDATE boqs SET status = ?, updated_at = ? WHERE id = ?`, [status, updatedAt, id]);
    return { ...toBoq(rows[0]), status, updatedAt };
  }

  async addEntry(input: CreateEntryInput): Promise<BoqEntry> {
    const position = this.nextPosition(
      `SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM entries WHERE boq_id = ?`,
      [input.boqId],
    );
    const entry: BoqEntry = {
      id: crypto.randomUUID(),
      boqId: input.boqId,
      name: input.name,
      position,
      components: [],
      subtotal: 0,
    };
    this.db.run(`INSERT INTO entries (id, boq_id, name, position) VALUES (?, ?, ?, ?)`, [
      entry.id,
      entry.boqId,
      entry.name,
      entry.position,
    ]);
    this.touchBoq(input.boqId);
    return entry;
  }

  async updateEntry(id: string, changes: UpdateEntryInput): Promise<void> {
    if (changes.name === undefined) return;
    this.db.run(`UPDATE entries SET name = ? WHERE id = ?`, [changes.name, id]);
    this.touchBoqByEntry(id);
  }

  async removeEntry(id: string): Promise<void> {
    this.touchBoqByEntry(id);
    this.db.run(`DELETE FROM entries WHERE id = ?`, [id]);
  }

  async addComponent(input: CreateComponentInput): Promise<BoqComponent> {
    const position = this.nextPosition(
      `SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM components WHERE entry_id = ?`,
      [input.entryId],
    );
    const component: BoqComponent = {
      id: crypto.randomUUID(),
      entryId: input.entryId,
      kind: input.kind,
      name: input.name,
      unit: input.unit ?? null,
      quantity: input.quantity,
      unitPrice: input.unitPrice,
      position,
      total: round2(input.quantity * input.unitPrice),
    };
    this.db.run(
      `INSERT INTO components (id, entry_id, kind, name, unit, quantity, unit_price, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        component.id,
        component.entryId,
        component.kind,
        component.name,
        component.unit,
        component.quantity,
        component.unitPrice,
        component.position,
      ],
    );
    this.touchBoqByEntry(input.entryId);
    return component;
  }

  async updateComponent(id: string, changes: UpdateComponentInput): Promise<void> {
    const rows = this.db.query(`SELECT * FROM components WHERE id = ?`, [id]);
    if (!rows.length) return;
    const existing = toComponent(rows[0]);
    const name = changes.name ?? existing.name;
    const unit = changes.unit !== undefined ? (changes.unit ?? null) : existing.unit;
    const quantity = changes.quantity ?? existing.quantity;
    const unitPrice = changes.unitPrice ?? existing.unitPrice;
    this.db.run(
      `UPDATE components SET name = ?, unit = ?, quantity = ?, unit_price = ? WHERE id = ?`,
      [name, unit, quantity, unitPrice, id],
    );
    this.touchBoqByComponent(id);
  }

  async removeComponent(id: string): Promise<void> {
    this.touchBoqByComponent(id);
    this.db.run(`DELETE FROM components WHERE id = ?`, [id]);
  }

  private nextPosition(sql: string, params: readonly (string | number)[]): number {
    const rows = this.db.query(sql, params);
    return rows.length ? Number(rows[0]['pos'] ?? 0) : 0;
  }

  private touchBoq(boqId: string): void {
    this.db.run(`UPDATE boqs SET updated_at = ? WHERE id = ?`, [new Date().toISOString(), boqId]);
  }

  private touchBoqByEntry(entryId: string): void {
    this.db.run(
      `UPDATE boqs SET updated_at = ?
        WHERE id = (SELECT boq_id FROM entries WHERE id = ?)`,
      [new Date().toISOString(), entryId],
    );
  }

  private touchBoqByComponent(componentId: string): void {
    this.db.run(
      `UPDATE boqs SET updated_at = ?
        WHERE id = (SELECT e.boq_id FROM entries e
                      JOIN components c ON c.entry_id = e.id
                     WHERE c.id = ?)`,
      [new Date().toISOString(), componentId],
    );
  }
}

/** Binds {@link BoqRepository} to the SQLite-backed implementation. */
export function provideBoqDataAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: BoqRepository, useClass: SqlBoqRepository }]);
}
