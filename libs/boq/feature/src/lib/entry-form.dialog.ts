import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import { GE } from '@boq/i18n';

@Component({
  selector: 'boq-entry-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ ge.entries.add }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form" (ngSubmit)="submit()">
        <mat-form-field appearance="outline">
          <mat-label>{{ ge.entries.name }}</mat-label>
          <input matInput formControlName="name" [placeholder]="ge.entries.namePlaceholder" />
          @if (form.controls.name.touched && form.controls.name.hasError('required')) {
            <mat-error>{{ ge.entries.errors.nameRequired }}</mat-error>
          }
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
  styles: [`.form { padding-top: 8px; min-width: min(400px, 78vw); } mat-form-field { width: 100%; }`],
})
export class EntryFormDialogComponent {
  protected readonly ge = GE;
  protected readonly data = inject<string | null>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<EntryFormDialogComponent, string>>(MatDialogRef);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    name: [this.data ?? '', [Validators.required, Validators.maxLength(200)]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ref.close(this.form.getRawValue().name.trim());
  }
}

export function openEntryForm(dialog: MatDialog, name: string | null): Promise<string | null> {
  const ref = dialog.open<EntryFormDialogComponent, string | null, string>(EntryFormDialogComponent, {
    data: name,
    width: '440px',
    maxWidth: '94vw',
    autoFocus: 'first-tabbable',
  });
  return firstValueFrom(ref.afterClosed()).then((r) => r ?? null);
}
