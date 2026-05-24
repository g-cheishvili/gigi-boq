import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { GE } from '@boq/i18n';
import { BoqRepository } from '@boq/boq-data-access';
import { AppBarComponent } from '@boq/ui';

@Component({
  selector: 'boq-create',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    AppBarComponent,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <boq-app-bar [title]="ge.boqs.create" [backLink]="['/projects', projectId()]" />
    <main class="boq-page">
      <mat-card appearance="outlined" class="card">
        <form [formGroup]="form" (ngSubmit)="save()">
          <mat-form-field appearance="outline">
            <mat-label>{{ ge.boqs.name }}</mat-label>
            <input matInput formControlName="title" />
            @if (form.controls.title.touched && form.controls.title.hasError('required')) {
              <mat-error>{{ ge.boqs.errors.nameRequired }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ ge.boqs.notes }} ({{ ge.common.optional }})</mat-label>
            <textarea matInput formControlName="notes" rows="4"></textarea>
          </mat-form-field>
          <div class="actions">
            <a mat-button [routerLink]="['/projects', projectId()]">{{ ge.common.cancel }}</a>
            <button mat-flat-button color="primary" [disabled]="form.invalid || saving()">
              {{ ge.common.create }}
            </button>
          </div>
        </form>
      </mat-card>
    </main>
  `,
  styles: [
    `
      .card {
        padding: 16px;
      }
      form {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      mat-form-field {
        width: 100%;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
    `,
  ],
})
export class BoqCreateComponent {
  readonly projectId = input.required<string>();

  private readonly repo = inject(BoqRepository);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly ge = GE;
  protected readonly saving = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    notes: [''],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const boq = await this.repo.create({
      projectId: this.projectId(),
      title: v.title.trim(),
      notes: v.notes.trim() || null,
    });
    await this.router.navigate(['/projects', this.projectId(), 'boqs', boq.id]);
  }
}
