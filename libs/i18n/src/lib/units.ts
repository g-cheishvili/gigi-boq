/**
 * Units of measure — Appendix A of the PRD.
 *
 * Each unit has a stable internal `code` (used in storage and exports) and a
 * Georgian `label`/`name` (rendered in the UI). The lists are predefined
 * constants following construction quantity-surveying conventions and are not
 * user-editable in v1.
 */
export type UnitKind =
  | 'length'
  | 'area'
  | 'volume'
  | 'mass'
  | 'count'
  | 'time'
  | 'lumpsum';

export interface UnitOfMeasure {
  /** Stable internal code, used in storage and exports. */
  readonly code: string;
  /** Short Georgian label, for compact display (tables, selects). */
  readonly label: string;
  /** Full Georgian name. */
  readonly name: string;
  readonly kind: UnitKind;
}

/** A.1 — Material units (fixed metric list). */
export const MATERIAL_UNITS: readonly UnitOfMeasure[] = [
  { code: 'mm', label: 'მმ', name: 'მილიმეტრი', kind: 'length' },
  { code: 'cm', label: 'სმ', name: 'სანტიმეტრი', kind: 'length' },
  { code: 'm', label: 'მ', name: 'მეტრი', kind: 'length' },
  { code: 'km', label: 'კმ', name: 'კილომეტრი', kind: 'length' },
  { code: 'm2', label: 'მ²', name: 'კვადრატული მეტრი', kind: 'area' },
  { code: 'm3', label: 'მ³', name: 'კუბური მეტრი', kind: 'volume' },
  { code: 'l', label: 'ლ', name: 'ლიტრი', kind: 'volume' },
  { code: 'g', label: 'გ', name: 'გრამი', kind: 'mass' },
  { code: 'kg', label: 'კგ', name: 'კილოგრამი', kind: 'mass' },
  { code: 't', label: 'ტ', name: 'ტონა', kind: 'mass' },
  { code: 'pcs', label: 'ცალი', name: 'ცალი', kind: 'count' },
  { code: 'set', label: 'კომპლ.', name: 'კომპლექტი', kind: 'count' },
];

/** A.2 — Time-based units for labor/service work. */
export const TIME_UNITS: readonly UnitOfMeasure[] = [
  { code: 'hr', label: 'სთ', name: 'საათი', kind: 'time' },
  { code: 'day', label: 'დღე', name: 'დღე', kind: 'time' },
  { code: 'month', label: 'თვე', name: 'თვე', kind: 'time' },
];

/** A.2 — Optional lump-sum unit for fixed-price services. */
export const LUMP_SUM_UNIT: UnitOfMeasure = {
  code: 'ls',
  label: 'ფიქს.',
  name: 'ფიქსირებული თანხა',
  kind: 'lumpsum',
};

/**
 * Labor/service units — output-based (the material units) plus time-based
 * units plus the lump-sum unit.
 */
export const LABOR_UNITS: readonly UnitOfMeasure[] = [
  ...MATERIAL_UNITS,
  ...TIME_UNITS,
  LUMP_SUM_UNIT,
];

/** Every unit known to the app (used for code -> unit lookups). */
export const ALL_UNITS: readonly UnitOfMeasure[] = LABOR_UNITS;

const UNIT_BY_CODE: Record<string, UnitOfMeasure> = ALL_UNITS.reduce(
  (acc, u) => {
    acc[u.code] = u;
    return acc;
  },
  {} as Record<string, UnitOfMeasure>,
);

/** Resolve a unit by its code, or `undefined` if unknown. */
export function findUnit(code: string | null | undefined): UnitOfMeasure | undefined {
  return code ? UNIT_BY_CODE[code] : undefined;
}

/** Short Georgian label for a unit code (falls back to the code itself). */
export function unitLabel(code: string | null | undefined): string {
  if (!code) return '';
  return UNIT_BY_CODE[code]?.label ?? code;
}

/** Full Georgian name for a unit code (falls back to the code itself). */
export function unitName(code: string | null | undefined): string {
  if (!code) return '';
  return UNIT_BY_CODE[code]?.name ?? code;
}
