import { Observable } from 'rxjs';

/** Payment status of a BOQ. A `paid` BOQ is read-only (PRD §4.2.1). */
export type PaymentStatus = 'unpaid' | 'paid';

/** A component is either a physical material or a labor/service line. */
export type ComponentKind = 'material' | 'labor';

/** A material or labor/service line within an entry. */
export interface BoqComponent {
  id: string;
  entryId: string;
  kind: ComponentKind;
  name: string;
  unit: string | null;
  quantity: number;
  unitPrice: number;
  position: number;
  /** Computed: quantity × unitPrice. */
  total: number;
}

/** A unit of work within a BOQ, composed of components. */
export interface BoqEntry {
  id: string;
  boqId: string;
  name: string;
  position: number;
  components: BoqComponent[];
  /** Computed: sum of component totals. */
  subtotal: number;
}

/** A Bill of Quantities header (PRD §9). */
export interface Boq {
  id: string;
  projectId: string;
  title: string;
  notes: string | null;
  status: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

/** BOQ plus summary figures for the list screen. */
export interface BoqSummary extends Boq {
  entryCount: number;
  grandTotal: number;
}

/** BOQ with its full entry/component tree and computed grand total. */
export interface BoqDetail extends Boq {
  entries: BoqEntry[];
  /** Computed: sum of entry subtotals. */
  grandTotal: number;
}

export interface CreateBoqInput {
  projectId: string;
  title: string;
  notes?: string | null;
}
export type UpdateBoqInput = Partial<Pick<Boq, 'title' | 'notes'>>;

export interface CreateEntryInput {
  boqId: string;
  name: string;
}
export type UpdateEntryInput = Partial<Pick<BoqEntry, 'name'>>;

export interface CreateComponentInput {
  entryId: string;
  kind: ComponentKind;
  name: string;
  unit: string | null;
  quantity: number;
  unitPrice: number;
}
export type UpdateComponentInput = Partial<
  Pick<BoqComponent, 'name' | 'unit' | 'quantity' | 'unitPrice'>
>;

/**
 * Persistence boundary for the BOQ aggregate (BOQ + entries + components).
 * Bound to its concrete implementation by `provideBoqDataAccess()`.
 * `watch*()` stream live updates; mutations return once the write is queued.
 */
export abstract class BoqRepository {
  abstract watchByProject(projectId: string): Observable<BoqSummary[]>;
  abstract watchDetail(id: string): Observable<BoqDetail | null>;
  /** One-shot read (used by export). */
  abstract getDetail(id: string): Promise<BoqDetail | null>;
  abstract create(input: CreateBoqInput): Promise<Boq>;
  abstract update(id: string, changes: UpdateBoqInput): Promise<Boq>;
  abstract delete(id: string): Promise<void>;
  abstract setStatus(id: string, status: PaymentStatus): Promise<Boq>;

  abstract addEntry(input: CreateEntryInput): Promise<BoqEntry>;
  abstract updateEntry(id: string, changes: UpdateEntryInput): Promise<void>;
  abstract removeEntry(id: string): Promise<void>;

  abstract addComponent(input: CreateComponentInput): Promise<BoqComponent>;
  abstract updateComponent(id: string, changes: UpdateComponentInput): Promise<void>;
  abstract removeComponent(id: string): Promise<void>;
}
