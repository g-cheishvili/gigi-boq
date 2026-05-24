import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GE } from '@boq/i18n';
import { BoqDetail, BoqRepository } from '@boq/boq-data-access';
import { Project, ProjectRepository } from '@boq/projects-data-access';
import { buildBoqWorkbook, downloadBlob } from '@boq/export';
import { AppBarComponent, CurrencyStore, EmptyStateComponent, MoneyPipe } from '@boq/ui';

@Component({
  selector: 'boq-export',
  standalone: true,
  imports: [
    AppBarComponent,
    EmptyStateComponent,
    MoneyPipe,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <boq-app-bar [title]="ge.exportXlsx.title" [backLink]="['/projects', projectId()]" />
    <main class="boq-page">
      @if (boqs(); as list) {
        @if (list.length === 0) {
          <boq-empty-state icon="file_download_off" [title]="ge.exportXlsx.empty" />
        } @else {
          <p class="prompt boq-muted">{{ ge.exportXlsx.selectPrompt }}</p>
          <mat-card appearance="outlined" class="selectall">
            <mat-checkbox
              [checked]="allSelected()"
              [indeterminate]="someSelected()"
              (change)="toggleAll($event.checked)"
            >
              {{ ge.exportXlsx.selectAll }}
            </mat-checkbox>
          </mat-card>
          <div class="list">
            @for (b of list; track b.id) {
              <mat-card appearance="outlined" class="row" (click)="toggle(b.id)">
                <mat-checkbox
                  [checked]="isSelected(b.id)"
                  (click)="$event.stopPropagation()"
                  (change)="toggle(b.id)"
                />
                <div class="row__text">
                  <div class="row__title">{{ b.title }}</div>
                  <div class="row__meta boq-muted">
                    {{ b.entryCount }} {{ ge.entries.title }} · {{ b.grandTotal | boqMoney }}
                  </div>
                </div>
              </mat-card>
            }
          </div>
        }
      } @else {
        <div class="loading"><mat-spinner diameter="40" /></div>
      }
    </main>

    @if (boqs()?.length) {
      <button
        class="boq-fab"
        mat-fab
        extended
        (click)="exportSelected()"
        [disabled]="selectedCount() === 0 || exporting()"
      >
        <mat-icon>file_download</mat-icon>{{ ge.exportXlsx.download }} ({{ selectedCount() }})
      </button>
    }
  `,
  styles: [
    `
      .prompt {
        margin: 0 4px 12px;
      }
      .selectall {
        padding: 8px 16px;
        margin-bottom: 12px;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        cursor: pointer;
      }
      .row__text {
        min-width: 0;
      }
      .row__title {
        font-weight: 500;
      }
      .row__meta {
        font-size: 0.82rem;
        margin-top: 2px;
      }
      .loading {
        display: flex;
        justify-content: center;
        padding: 48px;
      }
    `,
  ],
})
export class BoqExportComponent {
  readonly projectId = input.required<string>();

  private readonly boqRepo = inject(BoqRepository);
  private readonly projectRepo = inject(ProjectRepository);
  private readonly currencyStore = inject(CurrencyStore);
  private readonly snackbar = inject(MatSnackBar);

  protected readonly ge = GE;
  protected readonly boqs = toSignal(
    toObservable(this.projectId).pipe(switchMap((id) => this.boqRepo.watchByProject(id))),
  );
  protected readonly exporting = signal(false);
  private readonly project = signal<Project | null>(null);
  private readonly selected = signal(new Set<string>());
  private selectionSeeded = false;

  protected readonly selectedCount = computed(() => this.selected().size);
  protected readonly allSelected = computed(() => {
    const list = this.boqs();
    return !!list && list.length > 0 && list.every((b) => this.selected().has(b.id));
  });
  protected readonly someSelected = computed(
    () => this.selectedCount() > 0 && !this.allSelected(),
  );

  constructor() {
    effect(() => {
      const id = this.projectId();
      void this.loadProject(id);
    });
    // Default to selecting everything once the first list arrives.
    effect(() => {
      const list = this.boqs();
      if (list && !this.selectionSeeded) {
        this.selectionSeeded = true;
        this.selected.set(new Set(list.map((b) => b.id)));
      }
    });
  }

  protected isSelected(id: string): boolean {
    return this.selected().has(id);
  }

  protected toggle(id: string): void {
    this.selected.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected toggleAll(checked: boolean): void {
    const list = this.boqs() ?? [];
    this.selected.set(checked ? new Set(list.map((b) => b.id)) : new Set());
  }

  protected async exportSelected(): Promise<void> {
    const proj = this.project();
    const ids = [...this.selected()];
    if (!proj || ids.length === 0 || this.exporting()) {
      if (ids.length === 0) {
        this.snackbar.open(this.ge.exportXlsx.noSelection, undefined, { duration: 2500 });
      }
      return;
    }
    this.exporting.set(true);
    try {
      const details = (await Promise.all(ids.map((id) => this.boqRepo.getDetail(id)))).filter(
        (d): d is BoqDetail => d !== null,
      );
      const blob = await buildBoqWorkbook({
        project: { name: proj.name, client: proj.client, location: proj.location },
        boqs: details,
        currency: this.currencyStore.currency(),
      });
      const safeName = (proj.name || 'boq').replace(/[\\/:*?"<>|]+/g, '_');
      downloadBlob(blob, `${safeName}.xlsx`);
      this.snackbar.open(this.ge.exportXlsx.success, undefined, { duration: 2500 });
    } finally {
      this.exporting.set(false);
    }
  }

  private async loadProject(id: string): Promise<void> {
    this.project.set(await this.projectRepo.get(id));
  }
}
