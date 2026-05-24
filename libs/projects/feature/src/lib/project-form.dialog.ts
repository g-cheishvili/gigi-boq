import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import { GE } from '@boq/i18n';
import { Project } from '@boq/projects-data-access';

export interface ProjectFormResult {
  name: string;
  client: string;
  location: string;
  description: string | null;
}

@Component({
  selector: 'boq-project-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ data ? ge.projects.edit : ge.projects.create }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form" (ngSubmit)="submit()">
        <mat-form-field appearance="outline">
          <mat-label>{{ ge.projects.name }}</mat-label>
          <input matInput formControlName="name" />
          @if (form.controls.name.touched && form.controls.name.hasError('required')) {
            <mat-error>{{ ge.projects.errors.nameRequired }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ ge.projects.client }}</mat-label>
          <input matInput formControlName="client" />
          @if (form.controls.client.touched && form.controls.client.hasError('required')) {
            <mat-error>{{ ge.projects.errors.clientRequired }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ ge.projects.location }}</mat-label>
          <input matInput formControlName="location" />
          @if (form.controls.location.touched && form.controls.location.hasError('required')) {
            <mat-error>{{ ge.projects.errors.locationRequired }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ ge.projects.description }} ({{ ge.common.optional }})</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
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
    `
      .form {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding-top: 8px;
        min-width: min(420px, 78vw);
      }
      mat-form-field {
        width: 100%;
      }
    `,
  ],
})
export class ProjectFormDialogComponent {
  protected readonly ge = GE;
  protected readonly data = inject<Project | null>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<ProjectFormDialogComponent, ProjectFormResult>>(MatDialogRef);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    name: [this.data?.name ?? '', [Validators.required, Validators.maxLength(160)]],
    client: [this.data?.client ?? '', [Validators.required, Validators.maxLength(160)]],
    location: [this.data?.location ?? '', [Validators.required, Validators.maxLength(160)]],
    description: [this.data?.description ?? ''],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ref.close({
      name: v.name.trim(),
      client: v.client.trim(),
      location: v.location.trim(),
      description: v.description.trim() || null,
    });
  }
}

/** Opens the create/edit dialog; resolves to the entered values or null. */
export function openProjectForm(
  dialog: MatDialog,
  project: Project | null,
): Promise<ProjectFormResult | null> {
  const ref = dialog.open<ProjectFormDialogComponent, Project | null, ProjectFormResult>(
    ProjectFormDialogComponent,
    { data: project, width: '480px', maxWidth: '94vw', autoFocus: 'first-tabbable' },
  );
  return firstValueFrom(ref.afterClosed()).then((result) => result ?? null);
}
