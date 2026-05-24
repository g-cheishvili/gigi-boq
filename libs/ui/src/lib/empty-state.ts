import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Friendly empty-state block with an icon, message and optional CTA. */
@Component({
  selector: 'boq-empty-state',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty">
      <mat-icon class="empty__icon">{{ icon() }}</mat-icon>
      <h2 class="empty__title">{{ title() }}</h2>
      @if (message()) {
        <p class="empty__message">{{ message() }}</p>
      }
      @if (actionLabel()) {
        <button mat-flat-button color="primary" (click)="action.emit()">
          <mat-icon>add</mat-icon>
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 48px 24px;
        color: var(--mat-sys-on-surface-variant);
      }
      .empty__icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        opacity: 0.45;
        margin-bottom: 16px;
      }
      .empty__title {
        margin: 0 0 8px;
        font-size: 1.125rem;
        font-weight: 500;
        color: var(--mat-sys-on-surface);
      }
      .empty__message {
        margin: 0 0 24px;
        max-width: 34ch;
        line-height: 1.5;
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly icon = input('inbox');
  readonly title = input('');
  readonly message = input('');
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();
}
