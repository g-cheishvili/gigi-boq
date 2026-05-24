import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { SessionStore } from '@boq/firebase';

/**
 * Requires an authenticated user. Waits for the initial auth state to resolve
 * (so a restored session isn't bounced to /login on a cold load), then allows
 * the route or redirects to /login.
 */
export const authGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  return toObservable(session.ready).pipe(
    filter((ready) => ready),
    take(1),
    map(() => (session.isSignedIn() ? true : router.createUrlTree(['/login']))),
  );
};
