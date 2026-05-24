/** A construction project (PRD §9). */
export interface Project {
  id: string;
  name: string;
  client: string;
  location: string;
  description: string | null;
  /** ISO-8601 creation timestamp. */
  createdAt: string;
  /** ISO-8601 last-update timestamp. */
  updatedAt: string;
}

/** A project plus the summary cue shown in the list. */
export interface ProjectSummary extends Project {
  boqCount: number;
}

export interface CreateProjectInput {
  name: string;
  client: string;
  location: string;
  description?: string | null;
}

export type UpdateProjectInput = Partial<CreateProjectInput>;

/**
 * Persistence boundary for projects. Feature code depends on this abstract
 * class as a DI token; the concrete implementation (in-browser SQLite today, a
 * BFF later) is bound by `provideProjectsDataAccess()`. No feature code touches
 * the storage engine directly.
 */
export abstract class ProjectRepository {
  abstract list(): Promise<ProjectSummary[]>;
  abstract get(id: string): Promise<Project | null>;
  abstract create(input: CreateProjectInput): Promise<Project>;
  abstract update(id: string, changes: UpdateProjectInput): Promise<Project>;
  abstract delete(id: string): Promise<void>;
}
