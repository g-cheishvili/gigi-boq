/** Firebase web app configuration (from the Firebase console — public values). */
export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  /** Optional — present when Google Analytics is enabled for the web app. */
  measurementId?: string;
}
