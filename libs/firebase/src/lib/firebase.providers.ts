import { EnvironmentProviders, inject, makeEnvironmentProviders } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { Auth, FirebaseApp, Firestore } from './firebase.tokens';
import { FirebaseConfig } from './firebase.types';
import { SessionStore } from './session.store';
import { AuthService } from './auth.service';

/**
 * Initializes Firebase directly through the JS SDK and exposes the app, Auth
 * and Firestore instances as Angular DI tokens (mirroring AngularFire's
 * provide*()/injectable-class approach), alongside the session store and auth
 * service. Firestore uses an offline IndexedDB cache shared across tabs.
 * Data-access repositories inject `Firestore` and scope every query to the
 * signed-in user.
 */
export function provideFirebase(config: FirebaseConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: FirebaseApp, useFactory: () => new FirebaseApp(initializeApp(config)) },
    { provide: Auth, useFactory: () => new Auth(getAuth(inject(FirebaseApp))) },
    {
      provide: Firestore,
      useFactory: () =>
        new Firestore(
          initializeFirestore(inject(FirebaseApp), {
            localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
          }),
        ),
    },
    SessionStore,
    AuthService,
  ]);
}
