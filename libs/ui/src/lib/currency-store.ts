import { Injectable, signal } from '@angular/core';
import { CurrencyCode, DEFAULT_CURRENCY } from '@boq/i18n';

/**
 * Holds the app-wide active currency as a signal so presentational code (e.g.
 * {@link MoneyPipe}) can react to currency changes without depending on the
 * data-access layer. The application seeds and updates this from settings.
 */
@Injectable({ providedIn: 'root' })
export class CurrencyStore {
  readonly currency = signal<CurrencyCode>(DEFAULT_CURRENCY);

  setCurrency(code: CurrencyCode): void {
    this.currency.set(code);
  }
}
