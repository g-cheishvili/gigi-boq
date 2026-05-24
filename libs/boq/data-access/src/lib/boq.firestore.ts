import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Firestore, SessionStore, collectionData, docData } from '@boq/firebase';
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

type Row = Record<string, unknown>;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function toBoq(r: Row): Boq {
  return {
    id: r['id'] as string,
    projectId: r['projectId'] as string,
    title: r['title'] as string,
    notes: (r['notes'] as string | null) ?? null,
    status: (r['status'] as PaymentStatus) ?? 'unpaid',
    createdAt: r['createdAt'] as string,
    updatedAt: r['updatedAt'] as string,
  };
}

function toComponent(r: Row): BoqComponent {
  const quantity = Number(r['quantity'] ?? 0);
  const unitPrice = Number(r['unitPrice'] ?? 0);
  return {
    id: r['id'] as string,
    entryId: r['entryId'] as string,
    kind: r['kind'] as ComponentKind,
    name: r['name'] as string,
    unit: (r['unit'] as string | null) ?? null,
    quantity,
    unitPrice,
    position: Number(r['position'] ?? 0),
    total: round2(quantity * unitPrice),
  };
}

function assembleDetail(boq: Boq, entries: Row[], components: Row[]): BoqDetail {
  const byEntry = new Map<string, BoqComponent[]>();
  for (const raw of components) {
    const comp = toComponent(raw);
    const list = byEntry.get(comp.entryId) ?? [];
    list.push(comp);
    byEntry.set(comp.entryId, list);
  }
  const builtEntries: BoqEntry[] = entries
    .map((e) => ({
      id: e['id'] as string,
      boqId: e['boqId'] as string,
      name: e['name'] as string,
      position: Number(e['position'] ?? 0),
    }))
    .sort((a, b) => a.position - b.position)
    .map((e) => {
      const comps = (byEntry.get(e.id) ?? []).sort((a, b) => a.position - b.position);
      const subtotal = round2(comps.reduce((sum, c) => sum + c.total, 0));
      return { ...e, components: comps, subtotal };
    });
  const grandTotal = round2(builtEntries.reduce((sum, e) => sum + e.subtotal, 0));
  return { ...boq, entries: builtEntries, grandTotal };
}

@Injectable()
export class FirestoreBoqRepository extends BoqRepository {
  private readonly db = inject(Firestore);
  private readonly session = inject(SessionStore);

  watchByProject(projectId: string): Observable<BoqSummary[]> {
    const boqs$ = collectionData(
      query(this.col('boqs'), where('projectId', '==', projectId)),
      { idField: 'id' },
    );
    const entries$ = collectionData(
      query(this.col('entries'), where('projectId', '==', projectId)),
      { idField: 'id' },
    );
    const components$ = collectionData(
      query(this.col('components'), where('projectId', '==', projectId)),
      { idField: 'id' },
    );
    return combineLatest([boqs$, entries$, components$]).pipe(
      map(([boqs, entries, components]) =>
        boqs
          .map(toBoq)
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
          .map((b) => ({
            ...b,
            entryCount: entries.filter((e) => (e['boqId'] as string) === b.id).length,
            grandTotal: round2(
              components
                .filter((c) => (c['boqId'] as string) === b.id)
                .reduce((sum, c) => sum + Number(c['quantity'] ?? 0) * Number(c['unitPrice'] ?? 0), 0),
            ),
          })),
      ),
    );
  }

  watchDetail(id: string): Observable<BoqDetail | null> {
    const boq$ = docData(this.ref('boqs', id), { idField: 'id' });
    const entries$ = collectionData(query(this.col('entries'), where('boqId', '==', id)), {
      idField: 'id',
    });
    const components$ = collectionData(query(this.col('components'), where('boqId', '==', id)), {
      idField: 'id',
    });
    return combineLatest([boq$, entries$, components$]).pipe(
      map(([boq, entries, components]) =>
        boq && boq['title'] != null ? assembleDetail(toBoq(boq), entries, components) : null,
      ),
    );
  }

  async getDetail(id: string): Promise<BoqDetail | null> {
    const boqSnap = await getDoc(this.ref('boqs', id));
    if (!boqSnap.exists()) return null;
    const boq = toBoq({ ...boqSnap.data(), id: boqSnap.id });
    const [entriesSnap, componentsSnap] = await Promise.all([
      getDocs(query(this.col('entries'), where('boqId', '==', id))),
      getDocs(query(this.col('components'), where('boqId', '==', id))),
    ]);
    const entries = entriesSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
    const components = componentsSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
    return assembleDetail(boq, entries, components);
  }

  async create(input: CreateBoqInput): Promise<Boq> {
    const now = new Date().toISOString();
    const data = {
      projectId: input.projectId,
      title: input.title,
      notes: input.notes ?? null,
      status: 'unpaid' as PaymentStatus,
      createdAt: now,
      updatedAt: now,
    };
    const ref = await addDoc(this.col('boqs'), data);
    return { id: ref.id, ...data };
  }

  async update(id: string, changes: UpdateBoqInput): Promise<Boq> {
    const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (changes.title !== undefined) patch['title'] = changes.title;
    if (changes.notes !== undefined) patch['notes'] = changes.notes ?? null;
    await updateDoc(this.ref('boqs', id), patch);
    return this.requireBoq(id);
  }

  async delete(id: string): Promise<void> {
    await this.deleteWhere('components', 'boqId', id);
    await this.deleteWhere('entries', 'boqId', id);
    await deleteDoc(this.ref('boqs', id));
  }

  async setStatus(id: string, status: PaymentStatus): Promise<Boq> {
    await updateDoc(this.ref('boqs', id), { status, updatedAt: new Date().toISOString() });
    return this.requireBoq(id);
  }

  async addEntry(input: CreateEntryInput): Promise<BoqEntry> {
    const boqSnap = await getDoc(this.ref('boqs', input.boqId));
    const projectId = (boqSnap.data()?.['projectId'] as string) ?? '';
    const position = Date.now();
    const ref = await addDoc(this.col('entries'), {
      boqId: input.boqId,
      projectId,
      name: input.name,
      position,
    });
    return { id: ref.id, boqId: input.boqId, name: input.name, position, components: [], subtotal: 0 };
  }

  async updateEntry(id: string, changes: UpdateEntryInput): Promise<void> {
    if (changes.name === undefined) return;
    await updateDoc(this.ref('entries', id), { name: changes.name });
  }

  async removeEntry(id: string): Promise<void> {
    await this.deleteWhere('components', 'entryId', id);
    await deleteDoc(this.ref('entries', id));
  }

  async addComponent(input: CreateComponentInput): Promise<BoqComponent> {
    const entrySnap = await getDoc(this.ref('entries', input.entryId));
    const entry = entrySnap.data();
    const position = Date.now();
    const ref = await addDoc(this.col('components'), {
      entryId: input.entryId,
      boqId: (entry?.['boqId'] as string) ?? '',
      projectId: (entry?.['projectId'] as string) ?? '',
      kind: input.kind,
      name: input.name,
      unit: input.unit ?? null,
      quantity: input.quantity,
      unitPrice: input.unitPrice,
      position,
    });
    return {
      id: ref.id,
      entryId: input.entryId,
      kind: input.kind,
      name: input.name,
      unit: input.unit ?? null,
      quantity: input.quantity,
      unitPrice: input.unitPrice,
      position,
      total: round2(input.quantity * input.unitPrice),
    };
  }

  async updateComponent(id: string, changes: UpdateComponentInput): Promise<void> {
    const patch: Record<string, unknown> = {};
    if (changes.name !== undefined) patch['name'] = changes.name;
    if (changes.unit !== undefined) patch['unit'] = changes.unit ?? null;
    if (changes.quantity !== undefined) patch['quantity'] = changes.quantity;
    if (changes.unitPrice !== undefined) patch['unitPrice'] = changes.unitPrice;
    if (Object.keys(patch).length > 0) {
      await updateDoc(this.ref('components', id), patch);
    }
  }

  async removeComponent(id: string): Promise<void> {
    await deleteDoc(this.ref('components', id));
  }

  private async requireBoq(id: string): Promise<Boq> {
    const snap = await getDoc(this.ref('boqs', id));
    if (!snap.exists()) {
      throw new Error(`BOQ ${id} not found`);
    }
    return toBoq({ ...snap.data(), id: snap.id });
  }

  private col(name: string) {
    return collection(this.db, `users/${this.session.requireUid()}/${name}`);
  }

  private ref(coll: string, id: string) {
    return doc(this.db, `users/${this.session.requireUid()}/${coll}/${id}`);
  }

  private async deleteWhere(coll: string, field: string, value: string): Promise<void> {
    const snap = await getDocs(query(this.col(coll), where(field, '==', value)));
    const refs = snap.docs.map((d) => d.ref);
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(this.db);
      refs.slice(i, i + 450).forEach((r) => batch.delete(r));
      await batch.commit();
    }
  }
}

/** Binds {@link BoqRepository} to the Firestore (AngularFire) implementation. */
export function provideBoqDataAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: BoqRepository, useClass: FirestoreBoqRepository }]);
}
