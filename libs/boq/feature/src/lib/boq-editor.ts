import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { GE, unitLabel } from '@boq/i18n';
import {
  BoqComponent,
  BoqDetail,
  BoqEntry,
  BoqRepository,
  ComponentKind,
} from '@boq/boq-data-access';
import { AppBarComponent, ConfirmService, EmptyStateComponent, MoneyPipe } from '@boq/ui';
import { openComponentForm } from './component-form.dialog';
import { openEntryForm } from './entry-form.dialog';
import { openBoqHeaderForm } from './boq-header-form.dialog';

@Component({
  selector: 'boq-editor',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    AppBarComponent,
    EmptyStateComponent,
    MoneyPipe,
    MatButtonModule,
    MatDividerModule,
    MatExpansionModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <boq-app-bar [title]="boq()?.title ?? ge.boqs.title" [backLink]="['/projects', projectId()]">
      @if (boq()) {
        <ng-container actions>
          <a
            mat-icon-button
            [routerLink]="['/projects', projectId(), 'boqs', boqId(), 'print']"
            [attr.aria-label]="ge.boqs.print"
          >
            <mat-icon>print</mat-icon>
          </a>
          <a
            mat-icon-button
            [routerLink]="['/projects', projectId(), 'export']"
            [attr.aria-label]="ge.boqs.export"
          >
            <mat-icon>file_download</mat-icon>
          </a>
          <button mat-icon-button [matMenuTriggerFor]="menu" [attr.aria-label]="ge.common.actions">
            <mat-icon>more_vert</mat-icon>
          </button>
        </ng-container>
      }
    </boq-app-bar>
    <mat-menu #menu="matMenu">
      @if (!readonly()) {
        <button mat-menu-item (click)="editHeader()">
          <mat-icon>edit</mat-icon><span>{{ ge.boqs.edit }}</span>
        </button>
        <button mat-menu-item (click)="markPaid()">
          <mat-icon>lock</mat-icon><span>{{ ge.boqs.markPaid }}</span>
        </button>
      } @else {
        <button mat-menu-item (click)="revert()">
          <mat-icon>lock_open</mat-icon><span>{{ ge.boqs.revert }}</span>
        </button>
      }
      <button mat-menu-item (click)="deleteBoq()">
        <mat-icon>delete</mat-icon><span>{{ ge.common.delete }}</span>
      </button>
    </mat-menu>

    <main class="boq-page">
      @if (boq(); as b) {
        @if (readonly()) {
          <div class="locked">
            <mat-icon>lock</mat-icon>
            <span>{{ ge.boqs.lockedBanner }}</span>
          </div>
        }
        @if (b.notes) {
          <p class="notes boq-muted">{{ b.notes }}</p>
        }

        @if (b.entries.length === 0) {
          <boq-empty-state
            icon="playlist_add"
            [title]="ge.entries.emptyTitle"
            [message]="ge.entries.emptyMessage"
            [actionLabel]="readonly() ? null : ge.entries.add"
            (action)="addEntry()"
          />
        } @else {
          <mat-accordion multi>
            @for (entry of b.entries; track entry.id) {
              <mat-expansion-panel
                [expanded]="isExpanded(entry.id)"
                (opened)="setExpanded(entry.id, true)"
                (closed)="setExpanded(entry.id, false)"
              >
                <mat-expansion-panel-header>
                  <mat-panel-title>{{ entry.name }}</mat-panel-title>
                  <mat-panel-description class="subtotal">{{
                    entry.subtotal | boqMoney
                  }}</mat-panel-description>
                </mat-expansion-panel-header>

                <section class="comp-section">
                  <header class="comp-section__head">
                    <span><mat-icon>inventory_2</mat-icon>{{ ge.components.materials }}</span>
                    @if (!readonly()) {
                      <button mat-button (click)="addComponent(entry, 'material')">
                        <mat-icon>add</mat-icon>{{ ge.components.addMaterial }}
                      </button>
                    }
                  </header>
                  @for (c of materials(entry); track c.id) {
                    <ng-container
                      [ngTemplateOutlet]="compRow"
                      [ngTemplateOutletContext]="{ $implicit: c }"
                    />
                  } @empty {
                    <p class="comp-empty boq-muted">{{ ge.components.noMaterials }}</p>
                  }
                </section>

                <section class="comp-section">
                  <header class="comp-section__head">
                    <span><mat-icon>engineering</mat-icon>{{ ge.components.labor }}</span>
                    @if (!readonly()) {
                      <button mat-button (click)="addComponent(entry, 'labor')">
                        <mat-icon>add</mat-icon>{{ ge.components.addLabor }}
                      </button>
                    }
                  </header>
                  @for (c of labor(entry); track c.id) {
                    <ng-container
                      [ngTemplateOutlet]="compRow"
                      [ngTemplateOutletContext]="{ $implicit: c }"
                    />
                  } @empty {
                    <p class="comp-empty boq-muted">{{ ge.components.noLabor }}</p>
                  }
                </section>

                @if (!readonly()) {
                  <mat-divider />
                  <div class="entry-actions">
                    <button mat-button (click)="editEntry(entry)">
                      <mat-icon>edit</mat-icon>{{ ge.common.edit }}
                    </button>
                    <button mat-button (click)="removeEntry(entry)">
                      <mat-icon>delete</mat-icon>{{ ge.common.delete }}
                    </button>
                  </div>
                }
              </mat-expansion-panel>
            }
          </mat-accordion>

          @if (!readonly()) {
            <button mat-stroked-button class="add-entry" (click)="addEntry()">
              <mat-icon>add</mat-icon>{{ ge.entries.add }}
            </button>
          }
        }
      } @else {
        <div class="loading"><mat-spinner diameter="40" /></div>
      }
    </main>

    @if (boq(); as b) {
      <div class="grand-total boq-no-print">
        <span>{{ ge.boqs.grandTotal }}</span>
        <strong>{{ b.grandTotal | boqMoney }}</strong>
      </div>
    }

    <ng-template #compRow let-c>
      <div class="comp">
        <div class="comp__main">
          <div class="comp__name">{{ c.name }}</div>
          <div class="comp__calc boq-muted">
            {{ c.quantity }} {{ unitLabel(c.unit) }} × {{ c.unitPrice | boqMoney }}
          </div>
        </div>
        <div class="comp__total">{{ c.total | boqMoney }}</div>
        @if (!readonly()) {
          <button mat-icon-button (click)="editComponent(c)" [attr.aria-label]="ge.common.edit">
            <mat-icon>edit</mat-icon>
          </button>
          <button mat-icon-button (click)="removeComponent(c)" [attr.aria-label]="ge.common.delete">
            <mat-icon>delete</mat-icon>
          </button>
        }
      </div>
    </ng-template>
  `,
  styles: [
    `
      .locked {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        border-radius: 10px;
        margin-bottom: 16px;
        background: var(--mat-sys-tertiary-container);
        color: var(--mat-sys-on-tertiary-container);
      }
      .notes {
        margin: 0 4px 16px;
        white-space: pre-line;
      }
      .subtotal {
        font-weight: 600;
        justify-content: flex-end;
      }
      .comp-section {
        margin: 6px 0 10px;
      }
      .comp-section__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: 500;
        font-size: 0.9rem;
        min-height: 36px;
      }
      .comp-section__head mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        vertical-align: text-bottom;
        margin-right: 6px;
      }
      .comp {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 0;
      }
      .comp__main {
        flex: 1 1 auto;
        min-width: 0;
      }
      .comp__name {
        font-size: 0.95rem;
      }
      .comp__calc {
        font-size: 0.8rem;
      }
      .comp__total {
        font-weight: 500;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .comp-empty {
        font-size: 0.85rem;
        padding: 2px 0 6px;
      }
      .entry-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 6px;
      }
      .add-entry {
        width: 100%;
        margin-top: 16px;
      }
      .grand-total {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 15;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px max(16px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom))
          max(16px, env(safe-area-inset-left));
        background: var(--mat-sys-primary);
        color: var(--mat-sys-on-primary);
        font-size: 1rem;
        box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.18);
      }
      .grand-total strong {
        font-size: 1.25rem;
        font-variant-numeric: tabular-nums;
      }
      .loading {
        display: flex;
        justify-content: center;
        padding: 48px;
      }
    `,
  ],
})
export class BoqEditorComponent {
  readonly projectId = input.required<string>();
  readonly boqId = input.required<string>();

  private readonly repo = inject(BoqRepository);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  protected readonly ge = GE;
  protected readonly unitLabel = unitLabel;
  protected readonly boq = signal<BoqDetail | null>(null);
  protected readonly readonly = computed(() => this.boq()?.status === 'paid');
  private readonly expandedIds = signal(new Set<string>());

  constructor() {
    effect(() => {
      const id = this.boqId();
      void this.reload(id);
    });
  }

  protected materials(entry: BoqEntry): BoqComponent[] {
    return entry.components.filter((c) => c.kind === 'material');
  }
  protected labor(entry: BoqEntry): BoqComponent[] {
    return entry.components.filter((c) => c.kind === 'labor');
  }

  protected isExpanded(id: string): boolean {
    return this.expandedIds().has(id);
  }
  protected setExpanded(id: string, open: boolean): void {
    this.expandedIds.update((set) => {
      const next = new Set(set);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  protected async addEntry(): Promise<void> {
    if (this.readonly()) return;
    const name = await openEntryForm(this.dialog, null);
    if (!name) return;
    const entry = await this.repo.addEntry({ boqId: this.boqId(), name });
    this.setExpanded(entry.id, true);
    await this.reload();
  }

  protected async editEntry(entry: BoqEntry): Promise<void> {
    if (this.readonly()) return;
    const name = await openEntryForm(this.dialog, entry.name);
    if (name) {
      await this.repo.updateEntry(entry.id, { name });
      await this.reload();
    }
  }

  protected async removeEntry(entry: BoqEntry): Promise<void> {
    if (this.readonly()) return;
    const ok = await this.confirm.confirm({
      title: this.ge.entries.deleteTitle,
      message: this.ge.entries.deleteMessage,
      confirmText: this.ge.common.delete,
      danger: true,
    });
    if (ok) {
      await this.repo.removeEntry(entry.id);
      await this.reload();
    }
  }

  protected async addComponent(entry: BoqEntry, kind: ComponentKind): Promise<void> {
    if (this.readonly()) return;
    const result = await openComponentForm(this.dialog, kind, null);
    if (result) {
      await this.repo.addComponent({ entryId: entry.id, kind, ...result });
      await this.reload();
    }
  }

  protected async editComponent(component: BoqComponent): Promise<void> {
    if (this.readonly()) return;
    const result = await openComponentForm(this.dialog, component.kind, component);
    if (result) {
      await this.repo.updateComponent(component.id, result);
      await this.reload();
    }
  }

  protected async removeComponent(component: BoqComponent): Promise<void> {
    if (this.readonly()) return;
    const ok = await this.confirm.confirm({
      title: this.ge.components.deleteTitle,
      message: this.ge.components.deleteMessage,
      confirmText: this.ge.common.delete,
      danger: true,
    });
    if (ok) {
      await this.repo.removeComponent(component.id);
      await this.reload();
    }
  }

  protected async editHeader(): Promise<void> {
    const current = this.boq();
    if (!current || this.readonly()) return;
    const result = await openBoqHeaderForm(this.dialog, {
      title: current.title,
      notes: current.notes,
    });
    if (result) {
      await this.repo.update(current.id, result);
      await this.reload();
    }
  }

  protected async deleteBoq(): Promise<void> {
    const current = this.boq();
    if (!current) return;
    const ok = await this.confirm.confirm({
      title: this.ge.boqs.deleteTitle,
      message: this.ge.boqs.deleteMessage,
      confirmText: this.ge.common.delete,
      danger: true,
    });
    if (ok) {
      await this.repo.delete(current.id);
      void this.router.navigate(['/projects', this.projectId()]);
    }
  }

  protected async markPaid(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.ge.boqs.markPaidTitle,
      message: this.ge.boqs.markPaidMessage,
      confirmText: this.ge.boqs.markPaidConfirm,
    });
    if (ok) {
      await this.repo.setStatus(this.boqId(), 'paid');
      await this.reload();
    }
  }

  protected async revert(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.ge.boqs.revertTitle,
      message: this.ge.boqs.revertMessage,
      confirmText: this.ge.boqs.revertConfirm,
    });
    if (ok) {
      await this.repo.setStatus(this.boqId(), 'unpaid');
      await this.reload();
    }
  }

  private async reload(id: string = this.boqId()): Promise<void> {
    this.boq.set(await this.repo.getDetail(id));
  }
}
