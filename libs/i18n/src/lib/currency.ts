/**
 * Currencies — a fixed set (PRD 4.5). A single app-wide active currency is
 * chosen in settings and applied as a label only (no FX conversion).
 */
export type CurrencyCode = 'GEL' | 'USD' | 'EUR';

export interface CurrencyInfo {
  readonly code: CurrencyCode;
  /** Currency symbol used in display. */
  readonly symbol: string;
  /** Georgian name. */
  readonly name: string;
}

export const CURRENCIES: readonly CurrencyInfo[] = [
  { code: 'GEL', symbol: '₾', name: 'ლარი' },
  { code: 'USD', symbol: '$', name: 'დოლარი' },
  { code: 'EUR', symbol: '€', name: 'ევრო' },
];

export const DEFAULT_CURRENCY: CurrencyCode = 'GEL';

const CURRENCY_BY_CODE: Record<CurrencyCode, CurrencyInfo> = CURRENCIES.reduce(
  (acc, c) => {
    acc[c.code] = c;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyInfo>,
);

export function currencyInfo(code: CurrencyCode): CurrencyInfo {
  return CURRENCY_BY_CODE[code] ?? CURRENCY_BY_CODE[DEFAULT_CURRENCY];
}

export function currencySymbol(code: CurrencyCode): string {
  return currencyInfo(code).symbol;
}

export function isCurrencyCode(value: string): value is CurrencyCode {
  return value === 'GEL' || value === 'USD' || value === 'EUR';
}
