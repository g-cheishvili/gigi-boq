import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SettingsRepository } from '@boq/settings-data-access';
import { SessionStore } from '@boq/firebase';
import { CurrencyStore } from '@boq/ui';

@Component({
  selector: 'boq-root',
  standalone: true,
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet />`,
})
export class App {
  private readonly session = inject(SessionStore);
  private readonly settings = inject(SettingsRepository);
  private readonly currency = inject(CurrencyStore);

  constructor() {
    // While signed in, keep the active currency in sync with the user's settings
    // (live across devices). Unsubscribes automatically on sign-out.
    effect((onCleanup) => {
      if (!this.session.isSignedIn()) return;
      const sub = this.settings.watch().subscribe((s) => this.currency.setCurrency(s.currency));
      onCleanup(() => sub.unsubscribe());
    });
  }
}
