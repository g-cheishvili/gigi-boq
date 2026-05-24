import { Route } from '@angular/router';
import { authGuard } from '@boq/auth-feature';

/**
 * The thin application shell wires routing only. Every screen is lazy-loaded
 * from a feature library; all but `/login` require authentication. Parent route
 * params (e.g. `:projectId`) are inherited by children.
 */
export const appRoutes: Route[] = [
  {
    path: 'login',
    loadChildren: () => import('@boq/auth-feature').then((m) => m.AUTH_ROUTES),
  },
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
  // More specific (deeper) routes first to avoid prefix-match ambiguity with `projects`.
  {
    path: 'projects/:projectId/boqs',
    canActivate: [authGuard],
    loadChildren: () => import('@boq/boq-feature').then((m) => m.BOQ_ROUTES),
  },
  {
    path: 'projects/:projectId/export',
    canActivate: [authGuard],
    loadComponent: () => import('@boq/boq-feature').then((m) => m.BoqExportComponent),
  },
  {
    path: 'projects',
    canActivate: [authGuard],
    loadChildren: () => import('@boq/projects-feature').then((m) => m.PROJECTS_ROUTES),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadChildren: () => import('@boq/settings-feature').then((m) => m.SETTINGS_ROUTES),
  },
  { path: '**', redirectTo: 'projects' },
];
