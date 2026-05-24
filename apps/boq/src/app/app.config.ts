import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideFirebase } from '@boq/firebase';
import { provideProjectsDataAccess } from '@boq/projects-data-access';
import { provideBoqDataAccess } from '@boq/boq-data-access';
import { provideSettingsDataAccess } from '@boq/settings-data-access';
import { appRoutes } from './app.routes';
import { firebaseConfig } from '../firebase.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideAnimations(),
    provideRouter(
      appRoutes,
      withComponentInputBinding(),
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    // The data layer: Firebase Auth + Firestore (realtime, per-user, offline cache).
    provideFirebase(firebaseConfig),
    provideProjectsDataAccess(),
    provideBoqDataAccess(),
    provideSettingsDataAccess(),
  ],
};
