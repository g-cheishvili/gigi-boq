import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { GE } from '@boq/i18n';
import { ProjectRepository, ProjectSummary } from '@boq/projects-data-access';
import { AppBarComponent, ConfirmService, EmptyStateComponent } from '@boq/ui';
import { openProjectForm } from './project-form.dialog';

@Component({
  selector: 'boq-projects-list',
  standalone: true,
  imports: [
    RouterLink,
    AppBarComponent,
    EmptyStateComponent,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <boq-app-bar [title]="ge.projects.title">
      <a actions mat-icon-button routerLink="/settings" [attr.aria-label]="ge.nav.settings">
        <mat-icon>settings</mat-icon>
      </a>
    </boq-app-bar>

    <main class="boq-page">
      @if (projects(); as list) {
        @if (list.length === 0) {
          <boq-empty-state
            icon="folder_open"
            [title]="ge.projects.emptyTitle"
            [message]="ge.projects.emptyMessage"
            [actionLabel]="ge.projects.emptyAction"
            (action)="create()"
          />
        } @else {
          <div class="list">
            @for (p of list; track p.id) {
              <mat-card class="card" [routerLink]="[p.id]" appearance="outlined">
                <div class="card__row">
                  <div class="card__text">
                    <div class="card__title">{{ p.name }}</div>
                    <div class="card__sub boq-muted">{{ p.client }} · {{ p.location }}</div>
                    <div class="card__meta boq-muted">
                      <mat-icon>description</mat-icon>
                      <span>{{ p.boqCount }} {{ ge.projects.boqCountLabel }}</span>
                      <span>·</span>
                      <span>{{ fmtDate(p.updatedAt) }}</span>
                    </div>
                  </div>
                  <button
                    mat-icon-button
                    [matMenuTriggerFor]="menu"
                    (click)="$event.stopPropagation()"
                    [attr.aria-label]="ge.common.actions"
                  >
                    <mat-icon>more_vert</mat-icon>
                  </button>
                  <mat-menu #menu="matMenu">
                    <button mat-menu-item (click)="edit(p)">
                      <mat-icon>edit</mat-icon><span>{{ ge.common.edit }}</span>
                    </button>
                    <button mat-menu-item (click)="remove(p)">
                      <mat-icon>delete</mat-icon><span>{{ ge.common.delete }}</span>
                    </button>
                  </mat-menu>
                </div>
              </mat-card>
            }
          </div>
        }
      } @else {
        <div class="loading"><mat-spinner diameter="40" /></div>
      }
    </main>

    <button class="boq-fab" mat-fab (click)="create()" [attr.aria-label]="ge.projects.new">
      <mat-icon>add</mat-icon>
    </button>
  `,
  styles: [
    `
      .list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .card {
        cursor: pointer;
        padding: 12px 8px 12px 16px;
      }
      .card__row {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .card__text {
        flex: 1 1 auto;
        min-width: 0;
      }
      .card__title {
        font-size: 1.05rem;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .card__sub {
        margin-top: 2px;
        font-size: 0.9rem;
      }
      .card__meta {
        margin-top: 6px;
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 0.8rem;
      }
      .card__meta mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }
      .loading {
        display: flex;
        justify-content: center;
        padding: 48px;
      }
    `,
  ],
})
export class ProjectsListComponent {
  private readonly repo = inject(ProjectRepository);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  protected readonly ge = GE;
  protected readonly projects = signal<ProjectSummary[] | null>(null);

  constructor() {
    void this.reload();
  }

  protected fmtDate(iso: string): string {
    return new Intl.DateTimeFormat('ka-GE', { dateStyle: 'medium' }).format(new Date(iso));
  }

  protected async create(): Promise<void> {
    const result = await openProjectForm(this.dialog, null);
    if (result) {
      await this.repo.create(result);
      await this.reload();
    }
  }

  protected async edit(project: ProjectSummary): Promise<void> {
    const result = await openProjectForm(this.dialog, project);
    if (result) {
      await this.repo.update(project.id, result);
      await this.reload();
    }
  }

  protected async remove(project: ProjectSummary): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.ge.projects.deleteTitle,
      message: this.ge.projects.deleteMessage,
      confirmText: this.ge.common.delete,
      danger: true,
    });
    if (ok) {
      await this.repo.delete(project.id);
      await this.reload();
    }
  }

  private async reload(): Promise<void> {
    this.projects.set(await this.repo.list());
  }
}
