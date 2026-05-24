import {
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QuerySnapshot,
  type SnapshotListenOptions,
  type SnapshotOptions,
  onSnapshot,
} from 'firebase/firestore';
import { Observable, map } from 'rxjs';

/*
 * `docData` / `collectionData`, as re-exported by `@angular/fire/firestore`,
 * actually come from the framework-agnostic `rxfire` package — thin RxJS
 * wrappers over the Firestore SDK's `onSnapshot`. They're reproduced here over
 * the `firebase` JS SDK alone, so the app depends on neither `@angular/fire`
 * nor `rxfire`.
 *
 * AngularFire additionally wraps these with `ɵzoneWrap` (NgZone scheduling +
 * PendingTasks). That's intentionally omitted: the app is zoneless
 * (`provideZonelessChangeDetection`) and reads every stream through `toSignal`,
 * so change detection is signal-driven and NgZone scheduling is a no-op.
 *
 * rxfire's `idField` generics (which key off a typed data converter) are
 * simplified to `idField?: string` here, since this app reads untyped
 * `DocumentData` and maps rows by hand. Runtime behaviour is identical.
 *
 * Mirrored from rxfire (Apache-2.0):
 *   https://github.com/firebase/firebase-js-sdk/tree/main/packages/rxfire/src/firestore
 */

const DEFAULT_OPTIONS: SnapshotListenOptions = { includeMetadataChanges: false };

export function fromRef<T = DocumentData>(
  ref: DocumentReference<T>,
  options?: SnapshotListenOptions,
): Observable<DocumentSnapshot<T>>;
export function fromRef<T = DocumentData>(
  ref: Query<T>,
  options?: SnapshotListenOptions,
): Observable<QuerySnapshot<T>>;
export function fromRef<T = DocumentData>(
  ref: DocumentReference<T> | Query<T>,
  options: SnapshotListenOptions = DEFAULT_OPTIONS,
): Observable<DocumentSnapshot<T> | QuerySnapshot<T>> {
  return new Observable<DocumentSnapshot<T> | QuerySnapshot<T>>((subscriber) => {
    const unsubscribe = onSnapshot(ref as unknown as Query<T>, options, {
      next: subscriber.next.bind(subscriber),
      error: subscriber.error.bind(subscriber),
      complete: subscriber.complete.bind(subscriber),
    });
    return { unsubscribe };
  });
}

export function snapToData<T = DocumentData>(
  snapshot: DocumentSnapshot<T>,
  options: { idField?: string } & SnapshotOptions = {},
): T | undefined {
  const data = snapshot.data(options);
  // Match the JS SDK's behaviour: pass the value straight through when the doc
  // is missing, the payload isn't a plain object (e.g. a data converter), or no
  // idField was requested.
  if (!snapshot.exists() || typeof data !== 'object' || data === null || !options.idField) {
    return data;
  }
  return { ...(data as Record<string, unknown>), [options.idField]: snapshot.id } as T;
}

/**
 * Stream of a document's data payload, optionally with its id merged in under
 * `idField`. Listens with `includeMetadataChanges` (matching rxfire) so cache
 * vs. server transitions surface.
 */
export function docData<T = DocumentData>(
  ref: DocumentReference<T>,
  options: { idField?: string } & SnapshotOptions = {},
): Observable<T | undefined> {
  return fromRef(ref, { includeMetadataChanges: true }).pipe(
    map((snap) => snapToData<T>(snap, options)),
  );
}

/**
 * Stream of a query's documents (in sort order), each mapped to its data
 * payload, optionally with the id merged in under `idField`.
 */
export function collectionData<T = DocumentData>(
  query: Query<T>,
  options: { idField?: string } & SnapshotOptions = {},
): Observable<T[]> {
  return fromRef(query, { includeMetadataChanges: true }).pipe(
    map((snap) => snap.docs.map((d) => snapToData<T>(d, options) as T)),
  );
}
