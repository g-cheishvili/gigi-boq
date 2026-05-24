import { Injectable, inject } from '@angular/core';
import {
  GoogleAuthProvider,
  type User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { Auth } from './firebase.tokens';

@Injectable()
export class AuthService {
  private readonly auth = inject(Auth);

  async signInWithGoogle(): Promise<User> {
    const cred = await signInWithPopup(this.auth, new GoogleAuthProvider());
    return cred.user;
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    const cred = await signInWithEmailAndPassword(this.auth, email, password);
    return cred.user;
  }

  async register(email: string, password: string): Promise<User> {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    return cred.user;
  }

  signOut(): Promise<void> {
    return signOut(this.auth);
  }
}
