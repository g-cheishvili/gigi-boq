import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import { GE } from '@boq/i18n';

export interface BoqHeaderData {
  title: string;
  notes: string | null;
}
export interface BoqHeaderResult {
  title: string;
  notes: string | null;
}

@Component({
  selector: 'boq-header-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ ge.boqs.edit }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form" (ngSubmit)="submit()">
        <mat-form-field appearance="outline">
          <mat-label>{{ ge.boqs.name }}</mat-label>
          <input matInput formControlName="title" />
          @if (form.controls.title.touched && form.controls.title.hasError('required')) {
            <mat-error>{{ ge.boqs.errors.nameRequired }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ ge.boqs.notes }} ({{ ge.common.optional }})</mat-label>
          <textarea matInput formControlName="notes" rows="3"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ ge.common.cancel }}</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="submit()">
        {{ ge.common.save }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `.form { display:flex; flex-direction:column; gap:4px; padding-top:8px; min-width:min(420px,78vw); }
     mat-form-field { width:100%; }`,
  ],
})
export class BoqHeaderFormDialogComponent {
  protected readonly ge = GE;
  protected readonly data = inject<BoqHeaderData>(MAT_DIALOG_DATA);
  private readonly ref =
    inject<MatDialogRef<BoqHeaderFormDialogComponent, BoqHeaderResult>>(MatDialogRef);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    title: [this.data.title, [Validators.required, Validators.maxLength(200)]],
    notes: [this.data.notes ?? ''],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ref.close({ title: v.title.trim(), notes: v.notes.trim() || null });
  }
}

export function openBoqHeaderForm(
  dialog: MatDialog,
  data: BoqHeaderData,
): Promise<BoqHeaderResult | null> {
  const ref = dialog.open<BoqHeaderFormDialogComponent, BoqHeaderData, BoqHeaderResult>(
    BoqHeaderFormDialogComponent,
    { data, width: '480px', maxWidth: '94vw', autoFocus: 'first-tabbable' },
  );
  return firstValueFrom(ref.afterClosed()).then((r) => r ?? null);
}
