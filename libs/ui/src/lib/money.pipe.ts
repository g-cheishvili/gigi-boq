import { Pipe, PipeTransform, inject } from '@angular/core';
import { currencySymbol } from '@boq/i18n';
import { CurrencyStore } from './currency-store';

/**
 * Formats a number as money in the app-wide active currency. Impure so it
 * re-renders when the active currency changes. The symbol comes from our own
 * currency data (not `Intl` currency display), so the correct sign (₾ / $ / €)
 * renders regardless of the runtime's ICU locale data.
 */
@Pipe({ name: 'boqMoney', standalone: true, pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly store = inject(CurrencyStore);
  private readonly numberFormat = new Intl.NumberFormat('ka-GE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  transform(value: number | null | undefined): string {
    const amount = typeof value === 'number' && Number.isFinite(value) ? value : 0;
    return `${this.numberFormat.format(amount)} ${currencySymbol(this.store.currency())}`;
  }
}
