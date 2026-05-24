import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { Observable, map } from 'rxjs';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Firestore, SessionStore, docData } from '@boq/firebase';
import { DEFAULT_CURRENCY, isCurrencyCode } from '@boq/i18n';
import { Settings, SettingsRepository } from './settings.model';

function toSettings(r: Record<string, unknown> | undefined | null): Settings {
  const code = r?.['currency'];
  return { currency: typeof code === 'string' && isCurrencyCode(code) ? code : DEFAULT_CURRENCY };
}

@Injectable()
export class FirestoreSettingsRepository extends SettingsRepository {
  private readonly db = inject(Firestore);
  private readonly session = inject(SessionStore);

  watch(): Observable<Settings> {
    return docData(this.ref(), { idField: 'id' }).pipe(map((d) => toSettings(d)));
  }

  async get(): Promise<Settings> {
    const snap = await getDoc(this.ref());
    return toSettings(snap.exists() ? snap.data() : null);
  }

  async update(changes: Partial<Settings>): Promise<Settings> {
    const current = await this.get();
    const next: Settings = { currency: changes.currency ?? current.currency };
    await setDoc(this.ref(), { currency: next.currency }, { merge: true });
    return next;
  }

  private ref() {
    return doc(this.db, `users/${this.session.requireUid()}/settings/app`);
  }
}

/** Binds {@link SettingsRepository} to the Firestore (AngularFire) implementation. */
export function provideSettingsDataAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: SettingsRepository, useClass: FirestoreSettingsRepository },
  ]);
}
