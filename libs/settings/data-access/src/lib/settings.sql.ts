import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { DATABASE } from '@boq/storage';
import { DEFAULT_CURRENCY, isCurrencyCode } from '@boq/i18n';
import { Settings, SettingsRepository } from './settings.model';

@Injectable()
export class SqlSettingsRepository extends SettingsRepository {
  private readonly db = inject(DATABASE);

  async get(): Promise<Settings> {
    const rows = this.db.query(`SELECT currency FROM settings WHERE id = 1`);
    const code = rows.length ? (rows[0]['currency'] as string) : DEFAULT_CURRENCY;
    return { currency: isCurrencyCode(code) ? code : DEFAULT_CURRENCY };
  }

  async update(changes: Partial<Settings>): Promise<Settings> {
    const current = await this.get();
    const next: Settings = { currency: changes.currency ?? current.currency };
    this.db.run(`UPDATE settings SET currency = ? WHERE id = 1`, [next.currency]);
    return next;
  }
}

/** Binds {@link SettingsRepository} to the SQLite-backed implementation. */
export function provideSettingsDataAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: SettingsRepository, useClass: SqlSettingsRepository },
  ]);
}
