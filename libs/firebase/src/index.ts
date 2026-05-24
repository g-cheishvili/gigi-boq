export { provideFirebase } from './lib/firebase.providers';
export type { FirebaseConfig } from './lib/firebase.types';
export { FirebaseApp, Auth, Firestore } from './lib/firebase.tokens';
export { fromRef, snapToData, docData, collectionData } from './lib/firestore-rx';
export { SessionStore } from './lib/session.store';
export { AuthService } from './lib/auth.service';
