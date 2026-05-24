import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GE } from '@boq/i18n';

/**
 * Pill showing a BOQ's payment status. Takes a plain `paid` boolean (not the
 * data-access enum) to keep the UI library free of data-access dependencies.
 */
@Component({
  selector: 'boq-payment-status',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [class.badge--paid]="paid()">
      <mat-icon class="badge__icon">{{ paid() ? 'lock' : 'lock_open' }}</mat-icon>
      {{ paid() ? ge.boqs.statusPaid : ge.boqs.statusUnpaid }}
    </span>
  `,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 10px 2px 8px;
        border-radius: 999px;
        font-size: 0.8125rem;
        font-weight: 500;
        white-space: nowrap;
        background: var(--mat-sys-secondary-container);
        color: var(--mat-sys-on-secondary-container);
      }
      .badge--paid {
        background: var(--mat-sys-tertiary-container);
        color: var(--mat-sys-on-tertiary-container);
      }
      .badge__icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }
    `,
  ],
})
export class PaymentStatusComponent {
  readonly paid = input(false);
  protected readonly ge = GE;
}
