import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { GE, unitLabel } from '@boq/i18n';
import { BoqDetail, BoqRepository } from '@boq/boq-data-access';
import { Project, ProjectRepository } from '@boq/projects-data-access';
import { MoneyPipe } from '@boq/ui';

@Component({
  selector: 'boq-print',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MoneyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar boq-no-print">
      <a mat-icon-button [routerLink]="['/projects', projectId(), 'boqs', boqId()]" [attr.aria-label]="ge.nav.back">
        <mat-icon>arrow_back</mat-icon>
      </a>
      <span class="boq-spacer"></span>
      <button mat-flat-button color="primary" (click)="print()">
        <mat-icon>print</mat-icon>{{ ge.print.print }}
      </button>
    </div>

    @if (boq(); as b) {
      <article class="sheet">
        <header class="sheet__head">
          <h1>{{ b.title }}</h1>
          <div class="meta">
            <div><span>{{ ge.print.projectLabel }}:</span> {{ project()?.name }}</div>
            <div><span>{{ ge.print.clientLabel }}:</span> {{ project()?.client }}</div>
            <div><span>{{ ge.print.locationLabel }}:</span> {{ project()?.location }}</div>
            <div>
              <span>{{ ge.print.statusLabel }}:</span>
              {{ b.status === 'paid' ? ge.boqs.statusPaid : ge.boqs.statusUnpaid }}
            </div>
            <div><span>{{ ge.print.dateLabel }}:</span> {{ today }}</div>
          </div>
        </header>

        <table class="sheet__table">
          <thead>
            <tr>
              <th>{{ ge.print.entryCol }}</th>
              <th>{{ ge.print.kindCol }}</th>
              <th>{{ ge.print.unitCol }}</th>
              <th class="num">{{ ge.print.qtyCol }}</th>
              <th class="num">{{ ge.print.priceCol }}</th>
              <th class="num">{{ ge.print.totalCol }}</th>
            </tr>
          </thead>
          <tbody>
            @for (entry of b.entries; track entry.id) {
              <tr class="entry-row">
                <td colspan="5">{{ entry.name }}</td>
                <td class="num">{{ entry.subtotal | boqMoney }}</td>
              </tr>
              @for (c of entry.components; track c.id) {
                <tr>
                  <td class="indent">{{ c.name }}</td>
                  <td>{{ c.kind === 'material' ? ge.components.kindMaterial : ge.components.kindLabor }}</td>
                  <td>{{ unitLabel(c.unit) }}</td>
                  <td class="num">{{ c.quantity }}</td>
                  <td class="num">{{ c.unitPrice | boqMoney }}</td>
                  <td class="num">{{ c.total | boqMoney }}</td>
                </tr>
              } @empty {
                <tr class="empty-row">
                  <td colspan="6">—</td>
                </tr>
              }
            }
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5">{{ ge.print.grandTotal }}</td>
              <td class="num">{{ b.grandTotal | boqMoney }}</td>
            </tr>
          </tfoot>
        </table>
      </article>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        background: var(--mat-sys-surface-container-low);
        min-height: 100vh;
      }
      .toolbar {
        display: flex;
        align-items: center;
        padding: 8px 16px;
        position: sticky;
        top: 0;
        background: var(--mat-sys-surface);
        z-index: 5;
      }
      .sheet {
        max-width: 820px;
        margin: 16px auto;
        padding: 28px;
        background: #fff;
        color: #000;
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.15);
      }
      .sheet__head h1 {
        margin: 0 0 12px;
        font-size: 1.4rem;
      }
      .meta {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 2px 24px;
        font-size: 0.9rem;
        margin-bottom: 18px;
      }
      .meta span {
        color: #555;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.85rem;
      }
      th,
      td {
        border: 1px solid #999;
        padding: 5px 7px;
        text-align: left;
        vertical-align: top;
      }
      th {
        background: #eee;
      }
      th.num,
      td.num {
        text-align: right;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .entry-row td {
        background: #f3f3f3;
        font-weight: 600;
      }
      .indent {
        padding-left: 18px;
      }
      .empty-row td {
        text-align: center;
        color: #777;
      }
      tfoot td {
        background: #e6e6e6;
        font-weight: 700;
        font-size: 0.95rem;
      }
      @media print {
        :host {
          background: #fff;
        }
        .sheet {
          max-width: none;
          margin: 0;
          padding: 0;
          box-shadow: none;
        }
        @page {
          margin: 14mm;
        }
      }
    `,
  ],
})
export class BoqPrintComponent {
  readonly projectId = input.required<string>();
  readonly boqId = input.required<string>();

  private readonly boqRepo = inject(BoqRepository);
  private readonly projectRepo = inject(ProjectRepository);

  protected readonly ge = GE;
  protected readonly unitLabel = unitLabel;
  protected readonly boq = signal<BoqDetail | null>(null);
  protected readonly project = signal<Project | null>(null);
  protected readonly today = new Intl.DateTimeFormat('ka-GE', { dateStyle: 'long' }).format(
    new Date(),
  );

  constructor() {
    effect(() => {
      const boqId = this.boqId();
      const projectId = this.projectId();
      void this.load(boqId, projectId);
    });
  }

  protected print(): void {
    window.print();
  }

  private async load(boqId: string, projectId: string): Promise<void> {
    const [boq, project] = await Promise.all([
      this.boqRepo.getDetail(boqId),
      this.projectRepo.get(projectId),
    ]);
    this.boq.set(boq);
    this.project.set(project);
  }
}
