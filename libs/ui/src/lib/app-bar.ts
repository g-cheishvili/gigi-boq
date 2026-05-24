import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';

/**
 * Sticky top app bar for feature screens: optional back button, title, and a
 * projected `[actions]` slot for trailing buttons.
 */
@Component({
  selector: 'boq-app-bar',
  standalone: true,
  imports: [RouterLink, MatToolbarModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-toolbar color="primary" class="bar">
      @if (backLink() !== null) {
        <a mat-icon-button [routerLink]="backLink()" aria-label="უკან">
          <mat-icon>arrow_back</mat-icon>
        </a>
      }
      <span class="bar__title">{{ title() }}</span>
      <span class="bar__spacer"></span>
      <ng-content select="[actions]" />
    </mat-toolbar>
  `,
  styles: [
    `
      .bar {
        position: sticky;
        top: 0;
        z-index: 10;
        gap: 4px;
      }
      .bar__title {
        font-size: 1.125rem;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .bar__spacer {
        flex: 1 1 auto;
      }
    `,
  ],
})
export class AppBarComponent {
  readonly title = input('');
  readonly backLink = input<string | unknown[] | null>(null);
}
