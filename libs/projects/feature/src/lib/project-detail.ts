import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { GE } from '@boq/i18n';
import { Project, ProjectRepository } from '@boq/projects-data-access';
import { BoqRepository } from '@boq/boq-data-access';
import {
  AppBarComponent,
  ConfirmService,
  EmptyStateComponent,
  MoneyPipe,
  PaymentStatusComponent,
} from '@boq/ui';
import { openProjectForm } from './project-form.dialog';

@Component({
  selector: 'boq-project-detail',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatMenuModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    AppBarComponent,
    EmptyStateComponent,
    PaymentStatusComponent,
    MoneyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <boq-app-bar [title]="project()?.name ?? ge.projects.details" backLink="/projects">
      <a
        actions
        mat-icon-button
        [routerLink]="['/projects', projectId(), 'export']"
        [attr.aria-label]="ge.boqs.export"
      >
        <mat-icon>file_download</mat-icon>
      </a>
      <button actions mat-icon-button [matMenuTriggerFor]="menu" [attr.aria-label]="ge.common.actions">
        <mat-icon>more_vert</mat-icon>
      </button>
    </boq-app-bar>
    <mat-menu #menu="matMenu">
      <button mat-menu-item (click)="editProject()">
        <mat-icon>edit</mat-icon><span>{{ ge.projects.edit }}</span>
      </button>
      <button mat-menu-item (click)="deleteProject()">
        <mat-icon>delete</mat-icon><span>{{ ge.common.delete }}</span>
      </button>
    </mat-menu>

    <main class="boq-page">
      @if (project(); as p) {
        <mat-card appearance="outlined" class="info">
          <div class="info__row"><mat-icon>person</mat-icon><span>{{ p.client }}</span></div>
          <div class="info__row"><mat-icon>place</mat-icon><span>{{ p.location }}</span></div>
          @if (p.description) {
            <div class="info__row"><mat-icon>notes</mat-icon><span>{{ p.description }}</span></div>
          }
        </mat-card>

        <h2 class="section">{{ ge.boqs.title }}</h2>

        @if (boqs(); as list) {
          @if (list.length === 0) {
            <boq-empty-state
              icon="receipt_long"
              [title]="ge.boqs.emptyTitle"
              [message]="ge.boqs.emptyMessage"
              [actionLabel]="ge.boqs.emptyAction"
              (action)="createBoq()"
            />
          } @else {
            <div class="list">
              @for (b of list; track b.id) {
                <mat-card
                  class="boq"
                  appearance="outlined"
                  [routerLink]="['/projects', projectId(), 'boqs', b.id]"
                >
                  <div class="boq__head">
                    <span class="boq__title">{{ b.title }}</span>
                    <boq-payment-status [paid]="b.status === 'paid'" />
                  </div>
                  <div class="boq__foot">
                    <span class="boq-muted">{{ b.entryCount }} {{ ge.entries.title }}</span>
                    <span class="boq__total">{{ b.grandTotal | boqMoney }}</span>
                  </div>
                </mat-card>
              }
            </div>
          }
        } @else {
          <div class="loading"><mat-spinner diameter="36" /></div>
        }
      } @else {
        <div class="loading"><mat-spinner diameter="40" /></div>
      }
    </main>

    @if (project()) {
      <button class="boq-fab" mat-fab (click)="createBoq()" [attr.aria-label]="ge.boqs.new">
        <mat-icon>add</mat-icon>
      </button>
    }
  `,
  styles: [
    `
      .info {
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .info__row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .info__row mat-icon {
        color: var(--mat-sys-on-surface-variant);
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .section {
        margin: 24px 4px 12px;
        font-size: 1rem;
        font-weight: 600;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .boq {
        cursor: pointer;
        padding: 14px 16px;
      }
      .boq__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .boq__title {
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .boq__foot {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-top: 10px;
        font-size: 0.85rem;
      }
      .boq__total {
        font-size: 1.05rem;
        font-weight: 600;
      }
      .loading {
        display: flex;
        justify-content: center;
        padding: 40px;
      }
    `,
  ],
})
export class ProjectDetailComponent {
  readonly projectId = input.required<string>();

  private readonly projectRepo = inject(ProjectRepository);
  private readonly boqRepo = inject(BoqRepository);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  protected readonly ge = GE;
  protected readonly project = signal<Project | null>(null);
  /** Live BOQ list for this project (undefined while loading). */
  protected readonly boqs = toSignal(
    toObservable(this.projectId).pipe(switchMap((id) => this.boqRepo.watchByProject(id))),
  );

  constructor() {
    effect(() => {
      const id = this.projectId();
      void this.loadProject(id);
    });
  }

  protected createBoq(): void {
    void this.router.navigate(['/projects', this.projectId(), 'boqs', 'new']);
  }

  protected async editProject(): Promise<void> {
    const current = this.project();
    if (!current) return;
    const result = await openProjectForm(this.dialog, current);
    if (result) {
      this.project.set(await this.projectRepo.update(current.id, result));
    }
  }

  protected async deleteProject(): Promise<void> {
    const current = this.project();
    if (!current) return;
    const ok = await this.confirm.confirm({
      title: this.ge.projects.deleteTitle,
      message: this.ge.projects.deleteMessage,
      confirmText: this.ge.common.delete,
      danger: true,
    });
    if (ok) {
      await this.projectRepo.delete(current.id);
      void this.router.navigate(['/projects']);
    }
  }

  private async loadProject(id: string): Promise<void> {
    this.project.set(await this.projectRepo.get(id));
  }
}
