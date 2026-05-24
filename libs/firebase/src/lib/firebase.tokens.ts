/* eslint-disable @typescript-eslint/no-empty-interface, @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unsafe-declaration-merging --
 * This file intentionally uses AngularFire's class/interface declaration-merge
 * trick (explained below) to make the SDK interfaces injectable; the empty
 * interfaces and merges are deliberate. */
import { type FirebaseApp as IFirebaseApp } from 'firebase/app';
import { type Auth as IAuth } from 'firebase/auth';
import { type Firestore as IFirestore } from 'firebase/firestore';

/*
 * Firebase's modular SDK exposes `FirebaseApp`, `Auth` and `Firestore` only as
 * TypeScript *interfaces*, and interfaces can't be used as Angular DI tokens.
 * AngularFire's fix (reproduced here) is a declaration merge: an empty
 * `interface` inherits every member of the SDK interface, while a same-named
 * `class` whose constructor returns the real SDK instance gives us a usable DI
 * token. So `inject(Firestore)` hands back the genuine SDK object — fully typed
 * and accepted directly by SDK functions such as `doc(db, …)`.
 *
 * Mirrored from AngularFire (Apache-2.0):
 *   https://github.com/angular/angularfire/blob/main/src/app/app.ts
 *   https://github.com/angular/angularfire/blob/main/src/auth/auth.ts
 *   https://github.com/angular/angularfire/blob/main/src/firestore/firestore.ts
 */

export interface FirebaseApp extends IFirebaseApp {}
export class FirebaseApp {
  constructor(app: IFirebaseApp) {
    return app;
  }
}

export interface Auth extends IAuth {}
export class Auth {
  constructor(auth: IAuth) {
    return auth;
  }
}

export interface Firestore extends IFirestore {}
export class Firestore {
  constructor(firestore: IFirestore) {
    return firestore;
  }
}
