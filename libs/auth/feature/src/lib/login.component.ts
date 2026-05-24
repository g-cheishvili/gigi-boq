import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { GE } from '@boq/i18n';
import { AuthService } from '@boq/firebase';

@Component({
  selector: 'boq-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="login">
      <mat-card class="card" appearance="outlined">
        <h1 class="title">{{ ge.app.title }}</h1>
        <p class="sub boq-muted">{{ ge.auth.subtitle }}</p>

        <button mat-stroked-button class="google" (click)="google()" [disabled]="busy()">
          <mat-icon>account_circle</mat-icon>{{ ge.auth.google }}
        </button>

        <div class="divider"><span>{{ ge.auth.or }}</span></div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>{{ ge.auth.email }}</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ ge.auth.password }}</mat-label>
            <input
              matInput
              type="password"
              formControlName="password"
              [autocomplete]="mode() === 'register' ? 'new-password' : 'current-password'"
            />
          </mat-form-field>

          @if (error()) {
            <p class="error">{{ error() }}</p>
          }

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || busy()">
            {{ mode() === 'register' ? ge.auth.register : ge.auth.signIn }}
          </button>
        </form>

        <button mat-button class="toggle" (click)="toggleMode()" [disabled]="busy()">
          {{ mode() === 'register' ? ge.auth.haveAccount : ge.auth.needAccount }}
        </button>
      </mat-card>
    </main>
  `,
  styles: [
    `
      .login {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .card {
        width: 100%;
        max-width: 380px;
        padding: 24px;
        display: flex;
        flex-direction: column;
      }
      .title {
        margin: 0;
        font-size: 1.5rem;
        text-align: center;
      }
      .sub {
        margin: 6px 0 20px;
        text-align: center;
        font-size: 0.9rem;
      }
      .google {
        width: 100%;
      }
      .divider {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 18px 0;
        color: var(--mat-sys-on-surface-variant);
        font-size: 0.85rem;
      }
      .divider::before,
      .divider::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--mat-sys-outline-variant);
      }
      form {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      mat-form-field {
        width: 100%;
      }
      form button {
        width: 100%;
        margin-top: 4px;
      }
      .error {
        color: var(--mat-sys-error);
        font-size: 0.85rem;
        margin: 0 0 8px;
      }
      .toggle {
        margin-top: 12px;
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly ge = GE;
  protected readonly mode = signal<'signin' | 'register'>('signin');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected toggleMode(): void {
    this.mode.update((m) => (m === 'signin' ? 'register' : 'signin'));
    this.error.set(null);
  }

  protected google(): void {
    void this.run(() => this.auth.signInWithGoogle());
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    void this.run(() =>
      this.mode() === 'register'
        ? this.auth.register(email, password)
        : this.auth.signInWithEmail(email, password),
    );
  }

  private async run(action: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await action();
      await this.router.navigateByUrl('/projects');
    } catch {
      this.error.set(this.ge.auth.failed);
    } finally {
      this.busy.set(false);
    }
  }
}
