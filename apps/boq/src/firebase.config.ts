import { FirebaseConfig } from '@boq/firebase';

declare const process: {
  env: Record<string, string>
};

/**
 * Firebase web app configuration.
 *
 * Replace these placeholders with your project's values from:
 *   Firebase console → Project settings → Your apps → Web app → "SDK setup and configuration".
 *
 * These values are NOT secret (they ship in the client bundle); access is
 * enforced by the Firestore security rules in `firestore.rules`.
 */
export const firebaseConfig: FirebaseConfig = {
  apiKey: process.env['FB_API_KEY'],
  authDomain: process.env['FB_AUTH_DOMAIN'],
  projectId: process.env['FB_PROJECT_ID'],
  storageBucket: process.env['FB_STORAGE_BUCKET'],
  messagingSenderId: process.env['FB_MESSAGING_SENDER_ID'],
  appId: process.env['FB_APP_ID'],
  measurementId: process.env['FB_MEASUREMENT_ID'],
};
