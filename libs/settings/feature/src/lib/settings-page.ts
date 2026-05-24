import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  CURRENCIES,
  CurrencyCode,
  DEFAULT_CURRENCY,
  GE,
  LABOR_UNITS,
  MATERIAL_UNITS,
} from '@boq/i18n';
import { SettingsRepository } from '@boq/settings-data-access';
import { AuthService, SessionStore } from '@boq/firebase';
import { AppBarComponent, CurrencyStore } from '@boq/ui';

@Component({
  selector: 'boq-settings-page',
  standalone: true,
  imports: [
    AppBarComponent,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatExpansionModule,
    MatIconModule,
    MatListModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <boq-app-bar [title]="ge.settings.title" backLink="/projects" />

    <main class="boq-page">
      <mat-card appearance="outlined" class="block account">
        <div class="account__info">
          <div class="boq-muted account__label">{{ ge.auth.signedInAs }}</div>
          <div class="account__email">{{ email() }}</div>
        </div>
        <button mat-stroked-button (click)="signOut()">
          <mat-icon>logout</mat-icon>{{ ge.auth.signOut }}
        </button>
      </mat-card>

      <mat-card appearance="outlined" class="block">
        <h2 class="block__title">{{ ge.settings.currency }}</h2>
        <p class="boq-muted block__hint">{{ ge.settings.currencyHint }}</p>
        <mat-button-toggle-group
          [value]="currency()"
          (change)="onCurrencyChange($event.value)"
          [hideSingleSelectionIndicator]="true"
          [attr.aria-label]="ge.settings.currency"
        >
          @for (c of currencies; track c.code) {
            <mat-button-toggle [value]="c.code">{{ c.symbol }} {{ c.name }}</mat-button-toggle>
          }
        </mat-button-toggle-group>
      </mat-card>

      <mat-card appearance="outlined" class="block">
        <h2 class="block__title">{{ ge.settings.materialUnits }}</h2>
        <p class="boq-muted block__hint">{{ ge.settings.unitsHint }}</p>
        <mat-accordion>
          <mat-expansion-panel>
            <mat-expansion-panel-header>{{ ge.settings.materialUnits }}</mat-expansion-panel-header>
            <mat-list>
              @for (u of materialUnits; track u.code) {
                <mat-list-item>
                  <span matListItemTitle>{{ u.name }}</span>
                  <span matListItemMeta class="code">{{ u.label }}</span>
                </mat-list-item>
              }
            </mat-list>
          </mat-expansion-panel>
          <mat-expansion-panel>
            <mat-expansion-panel-header>{{ ge.settings.laborUnits }}</mat-expansion-panel-header>
            <mat-list>
              @for (u of laborUnits; track u.code) {
                <mat-list-item>
                  <span matListItemTitle>{{ u.name }}</span>
                  <span matListItemMeta class="code">{{ u.label }}</span>
                </mat-list-item>
              }
            </mat-list>
          </mat-expansion-panel>
        </mat-accordion>
      </mat-card>

      <mat-card appearance="outlined" class="block">
        <p class="boq-muted block__hint">
          <mat-icon class="inline-icon">cloud_done</mat-icon>{{ ge.settings.storageNote }}
        </p>
      </mat-card>
    </main>
  `,
  styles: [
    `
      .block {
        padding: 16px;
        margin-bottom: 16px;
      }
      .account {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .account__label {
        font-size: 0.75rem;
      }
      .account__email {
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .block__title {
        margin: 0 0 4px;
        font-size: 1rem;
        font-weight: 600;
      }
      .block__hint {
        margin: 0 0 16px;
        font-size: 0.85rem;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .block:last-child .block__hint {
        margin: 0;
      }
      mat-button-toggle-group {
        width: 100%;
      }
      mat-button-toggle {
        flex: 1 1 0;
      }
      .code {
        color: var(--mat-sys-on-surface-variant);
        font-variant-numeric: tabular-nums;
      }
      .inline-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    `,
  ],
})
export class SettingsPageComponent {
  private readonly repo = inject(SettingsRepository);
  private readonly currencyStore = inject(CurrencyStore);
  private readonly snackbar = inject(MatSnackBar);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  protected readonly ge = GE;
  protected readonly currencies = CURRENCIES;
  protected readonly materialUnits = MATERIAL_UNITS;
  protected readonly laborUnits = LABOR_UNITS;
  protected readonly currency = toSignal(this.repo.watch().pipe(map((s) => s.currency)), {
    initialValue: DEFAULT_CURRENCY,
  });
  protected readonly email = computed(() => this.session.user()?.email ?? '');

  protected async onCurrencyChange(code: CurrencyCode): Promise<void> {
    this.currencyStore.setCurrency(code);
    await this.repo.update({ currency: code });
    this.snackbar.open(this.ge.settings.saved, undefined, { duration: 2000 });
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login');
  }
}
