import { Observable } from 'rxjs';
import { CurrencyCode } from '@boq/i18n';

/** App-wide settings (PRD §9). Currency is a single global preference. */
export interface Settings {
  currency: CurrencyCode;
}

/**
 * Persistence boundary for settings. Bound to its concrete implementation by
 * `provideSettingsDataAccess()`. `watch()` streams live updates.
 */
export abstract class SettingsRepository {
  abstract watch(): Observable<Settings>;
  abstract get(): Promise<Settings>;
  abstract update(changes: Partial<Settings>): Promise<Settings>;
}
