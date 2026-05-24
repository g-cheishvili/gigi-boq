import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { DATABASE, STORAGE_CONFIG, StorageConfig } from './database';
import { SqlJsDatabase } from './sqljs-database';

/**
 * Wires the in-browser SQLite storage engine into the application: registers
 * the {@link DATABASE} token and an app initializer that loads the WASM engine
 * and the persisted snapshot before the app renders. Swapping to a BFF means
 * replacing this provider set and the repository implementations — feature code
 * is unaffected.
 */
export function provideStorage(config: StorageConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: STORAGE_CONFIG, useValue: config },
    SqlJsDatabase,
    { provide: DATABASE, useExisting: SqlJsDatabase },
    provideAppInitializer(() => inject(SqlJsDatabase).init()),
  ]);
}
