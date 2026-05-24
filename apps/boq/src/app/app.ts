import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SettingsRepository } from '@boq/settings-data-access';
import { CurrencyStore } from '@boq/ui';

@Component({
  selector: 'boq-root',
  standalone: true,
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet />`,
})
export class App {
  private readonly settings = inject(SettingsRepository);
  private readonly currency = inject(CurrencyStore);

  constructor() {
    // Storage is ready (app initializer) by the time the root renders; seed the
    // active currency so money formatting is correct from the first paint.
    this.settings
      .get()
      .then((s) => this.currency.setCurrency(s.currency))
      .catch(() => undefined);
  }
}
