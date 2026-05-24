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
import { provideStorage } from '@boq/storage';
import { provideProjectsDataAccess } from '@boq/projects-data-access';
import { provideBoqDataAccess } from '@boq/boq-data-access';
import { provideSettingsDataAccess } from '@boq/settings-data-access';
import { appRoutes } from './app.routes';

/**
 * The URL prefix where static assets are served — the document base href
 * (`/` locally, `/<repo>/` on a GitHub Pages project site). Used to locate the
 * sql.js WASM regardless of where the app is deployed.
 */
function assetBaseHref(): string {
  if (typeof document === 'undefined') return '/';
  const href = document.querySelector('base')?.getAttribute('href');
  return href && href.length > 0 ? href : '/';
}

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
    // The data access layer: in-browser SQLite today, swappable for a BFF.
    provideStorage({ wasmBaseUrl: assetBaseHref() }),
    provideProjectsDataAccess(),
    provideBoqDataAccess(),
    provideSettingsDataAccess(),
  ],
};
