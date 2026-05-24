import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
import { AppBarComponent, CurrencyStore } from '@boq/ui';

@Component({
  selector: 'boq-settings-page',
  standalone: true,
  imports: [
    AppBarComponent,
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
        <h2 class="block__title">{{ ge.settings.about }}</h2>
        <p class="boq-muted block__hint">
          <mat-icon class="inline-icon">save</mat-icon>{{ ge.settings.storageNote }}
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

  protected readonly ge = GE;
  protected readonly currencies = CURRENCIES;
  protected readonly materialUnits = MATERIAL_UNITS;
  protected readonly laborUnits = LABOR_UNITS;
  protected readonly currency = signal<CurrencyCode>(DEFAULT_CURRENCY);

  constructor() {
    void this.repo.get().then((s) => this.currency.set(s.currency));
  }

  protected async onCurrencyChange(code: CurrencyCode): Promise<void> {
    this.currency.set(code);
    await this.repo.update({ currency: code });
    this.currencyStore.setCurrency(code);
    this.snackbar.open(this.ge.settings.saved, undefined, { duration: 2000 });
  }
}
