import { Injectable, computed, inject, signal } from '@angular/core';
import { type User, onAuthStateChanged } from 'firebase/auth';
import { Auth } from './firebase.tokens';

/**
 * Reactive snapshot of the signed-in user, backed by AngularFire's `Auth`.
 * Data-access repositories read `uid()` to scope queries; the shell and guard
 * read `user()`/`ready()`.
 */
@Injectable()
export class SessionStore {
  private readonly auth = inject(Auth);

  readonly user = signal<User | null>(null);
  /** True once the initial auth state has resolved (used by the guard). */
  readonly ready = signal(false);
  readonly uid = computed(() => this.user()?.uid ?? null);
  readonly isSignedIn = computed(() => this.user() !== null);

  constructor() {
    onAuthStateChanged(this.auth, (user) => {
      this.user.set(user);
      this.ready.set(true);
    });
  }

  /** The current uid, or throws if not signed in (callers are auth-gated). */
  requireUid(): string {
    const uid = this.uid();
    if (!uid) {
      throw new Error('Not authenticated');
    }
    return uid;
  }
}
