import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Firestore, SessionStore, collectionData } from '@boq/firebase';
import {
  CreateProjectInput,
  Project,
  ProjectRepository,
  ProjectSummary,
  UpdateProjectInput,
} from './project.model';

function toProject(r: Record<string, unknown>): Project {
  return {
    id: r['id'] as string,
    name: r['name'] as string,
    client: r['client'] as string,
    location: r['location'] as string,
    description: (r['description'] as string | null) ?? null,
    createdAt: r['createdAt'] as string,
    updatedAt: r['updatedAt'] as string,
  };
}

@Injectable()
export class FirestoreProjectRepository extends ProjectRepository {
  private readonly db = inject(Firestore);
  private readonly session = inject(SessionStore);

  watchAll(): Observable<ProjectSummary[]> {
    const projects$ = collectionData(this.col('projects'), { idField: 'id' });
    const boqs$ = collectionData(this.col('boqs'), { idField: 'id' });
    return combineLatest([projects$, boqs$]).pipe(
      map(([projects, boqs]) =>
        projects
          .map(toProject)
          .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
          .map((p) => ({
            ...p,
            boqCount: boqs.filter((b) => (b['projectId'] as string) === p.id).length,
          })),
      ),
    );
  }

  async get(id: string): Promise<Project | null> {
    const snap = await getDoc(this.ref('projects', id));
    return snap.exists() ? toProject({ ...snap.data(), id: snap.id }) : null;
  }

  async create(input: CreateProjectInput): Promise<Project> {
    const now = new Date().toISOString();
    const data = {
      name: input.name,
      client: input.client,
      location: input.location,
      description: input.description ?? null,
      createdAt: now,
      updatedAt: now,
    };
    const ref = await addDoc(this.col('projects'), data);
    return { id: ref.id, ...data };
  }

  async update(id: string, changes: UpdateProjectInput): Promise<Project> {
    const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (changes.name !== undefined) patch['name'] = changes.name;
    if (changes.client !== undefined) patch['client'] = changes.client;
    if (changes.location !== undefined) patch['location'] = changes.location;
    if (changes.description !== undefined) patch['description'] = changes.description ?? null;
    await updateDoc(this.ref('projects', id), patch);
    const updated = await this.get(id);
    if (!updated) {
      throw new Error(`Project ${id} not found`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    // Firestore has no cascade — delete descendants (denormalized projectId) first.
    await this.cascadeByProject('components', id);
    await this.cascadeByProject('entries', id);
    await this.cascadeByProject('boqs', id);
    await deleteDoc(this.ref('projects', id));
  }

  private col(name: string) {
    return collection(this.db, `users/${this.session.requireUid()}/${name}`);
  }

  private ref(coll: string, id: string) {
    return doc(this.db, `users/${this.session.requireUid()}/${coll}/${id}`);
  }

  private async cascadeByProject(coll: string, projectId: string): Promise<void> {
    const snap = await getDocs(query(this.col(coll), where('projectId', '==', projectId)));
    const refs = snap.docs.map((d) => d.ref);
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(this.db);
      refs.slice(i, i + 450).forEach((r) => batch.delete(r));
      await batch.commit();
    }
  }
}

/** Binds {@link ProjectRepository} to the Firestore (AngularFire) implementation. */
export function provideProjectsDataAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: ProjectRepository, useClass: FirestoreProjectRepository },
  ]);
}
