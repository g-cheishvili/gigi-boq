import { EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { DATABASE, Row } from '@boq/storage';
import {
  CreateProjectInput,
  Project,
  ProjectRepository,
  ProjectSummary,
  UpdateProjectInput,
} from './project.model';

function toProject(row: Row): Project {
  return {
    id: row['id'] as string,
    name: row['name'] as string,
    client: row['client'] as string,
    location: row['location'] as string,
    description: (row['description'] as string | null) ?? null,
    createdAt: row['created_at'] as string,
    updatedAt: row['updated_at'] as string,
  };
}

@Injectable()
export class SqlProjectRepository extends ProjectRepository {
  private readonly db = inject(DATABASE);

  async list(): Promise<ProjectSummary[]> {
    const rows = this.db.query(
      `SELECT p.*,
              (SELECT COUNT(*) FROM boqs b WHERE b.project_id = p.id) AS boq_count
       FROM projects p
       ORDER BY datetime(p.updated_at) DESC`,
    );
    return rows.map((row) => ({
      ...toProject(row),
      boqCount: Number(row['boq_count'] ?? 0),
    }));
  }

  async get(id: string): Promise<Project | null> {
    const rows = this.db.query(`SELECT * FROM projects WHERE id = ?`, [id]);
    return rows.length ? toProject(rows[0]) : null;
  }

  async create(input: CreateProjectInput): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = {
      id: crypto.randomUUID(),
      name: input.name,
      client: input.client,
      location: input.location,
      description: input.description ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.db.run(
      `INSERT INTO projects (id, name, client, location, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        project.id,
        project.name,
        project.client,
        project.location,
        project.description,
        project.createdAt,
        project.updatedAt,
      ],
    );
    return project;
  }

  async update(id: string, changes: UpdateProjectInput): Promise<Project> {
    const existing = await this.get(id);
    if (!existing) {
      throw new Error(`Project ${id} not found`);
    }
    const updated: Project = {
      ...existing,
      name: changes.name ?? existing.name,
      client: changes.client ?? existing.client,
      location: changes.location ?? existing.location,
      description:
        changes.description !== undefined
          ? (changes.description ?? null)
          : existing.description,
      updatedAt: new Date().toISOString(),
    };
    this.db.run(
      `UPDATE projects
       SET name = ?, client = ?, location = ?, description = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.name,
        updated.client,
        updated.location,
        updated.description,
        updated.updatedAt,
        id,
      ],
    );
    return updated;
  }

  async delete(id: string): Promise<void> {
    // Cascades to BOQs, entries and components via foreign keys.
    this.db.run(`DELETE FROM projects WHERE id = ?`, [id]);
  }
}

/** Binds {@link ProjectRepository} to the SQLite-backed implementation. */
export function provideProjectsDataAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: ProjectRepository, useClass: SqlProjectRepository },
  ]);
}
