import { Route } from '@angular/router';

/**
 * The thin application shell only wires routing; each screen lives in a feature
 * library and is lazy-loaded. Parent route params (e.g. `:projectId`) are
 * inherited by children (see `paramsInheritanceStrategy` in app.config).
 */
export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
  // More specific (deeper) routes first to avoid prefix-match ambiguity with `projects`.
  {
    path: 'projects/:projectId/boqs',
    loadChildren: () => import('@boq/boq-feature').then((m) => m.BOQ_ROUTES),
  },
  {
    path: 'projects/:projectId/export',
    loadComponent: () => import('@boq/boq-feature').then((m) => m.BoqExportComponent),
  },
  {
    path: 'projects',
    loadChildren: () => import('@boq/projects-feature').then((m) => m.PROJECTS_ROUTES),
  },
  {
    path: 'settings',
    loadChildren: () => import('@boq/settings-feature').then((m) => m.SETTINGS_ROUTES),
  },
  { path: '**', redirectTo: 'projects' },
];
