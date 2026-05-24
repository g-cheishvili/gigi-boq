import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { GE, LABOR_UNITS, MATERIAL_UNITS } from '@boq/i18n';
import { BoqComponent, ComponentKind } from '@boq/boq-data-access';
import { MoneyPipe } from '@boq/ui';

export interface ComponentFormData {
  kind: ComponentKind;
  component: BoqComponent | null;
}
export interface ComponentFormResult {
  name: string;
  unit: string | null;
  quantity: number;
  unitPrice: number;
}

@Component({
  selector: 'boq-component-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MoneyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ title }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form" (ngSubmit)="submit()">
        <mat-form-field appearance="outline">
          <mat-label>{{ ge.components.name }}</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ ge.components.unit }}</mat-label>
          <mat-select formControlName="unit">
            @for (u of units; track u.code) {
              <mat-option [value]="u.code">{{ u.name }} ({{ u.label }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="row">
          <mat-form-field appearance="outline">
            <mat-label>{{ ge.components.quantity }}</mat-label>
            <input matInput type="number" inputmode="decimal" formControlName="quantity" min="0" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ ge.components.unitPrice }}</mat-label>
            <input matInput type="number" inputmode="decimal" formControlName="unitPrice" min="0" />
          </mat-form-field>
        </div>

        <div class="total">
          <span class="boq-muted">{{ ge.components.total }}</span>
          <strong>{{ previewTotal() | boqMoney }}</strong>
        </div>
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
      .row {
        display: flex;
        gap: 12px;
      }
      .row mat-form-field {
        flex: 1 1 0;
      }
      .total {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        padding: 4px 4px 0;
        font-size: 1.05rem;
      }
    `,
  ],
})
export class ComponentFormDialogComponent {
  protected readonly ge = GE;
  protected readonly data = inject<ComponentFormData>(MAT_DIALOG_DATA);
  private readonly ref =
    inject<MatDialogRef<ComponentFormDialogComponent, ComponentFormResult>>(MatDialogRef);
  private readonly fb = inject(FormBuilder);

  protected readonly units = this.data.kind === 'material' ? MATERIAL_UNITS : LABOR_UNITS;

  protected readonly form = this.fb.nonNullable.group({
    name: [this.data.component?.name ?? '', [Validators.required, Validators.maxLength(200)]],
    unit: [this.data.component?.unit ?? this.units[0]?.code ?? '', [Validators.required]],
    quantity: [this.data.component?.quantity ?? 1, [Validators.required, Validators.min(0)]],
    unitPrice: [this.data.component?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
  });

  protected get title(): string {
    const isMaterial = this.data.kind === 'material';
    if (this.data.component) {
      return isMaterial ? this.ge.components.kindMaterial : this.ge.components.kindLabor;
    }
    return isMaterial ? this.ge.components.addMaterial : this.ge.components.addLabor;
  }

  protected previewTotal(): number {
    const v = this.form.getRawValue();
    return (Number(v.quantity) || 0) * (Number(v.unitPrice) || 0);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ref.close({
      name: v.name.trim(),
      unit: v.unit,
      quantity: Number(v.quantity) || 0,
      unitPrice: Number(v.unitPrice) || 0,
    });
  }
}

export function openComponentForm(
  dialog: MatDialog,
  kind: ComponentKind,
  component: BoqComponent | null,
): Promise<ComponentFormResult | null> {
  const ref = dialog.open<ComponentFormDialogComponent, ComponentFormData, ComponentFormResult>(
    ComponentFormDialogComponent,
    { data: { kind, component }, width: '460px', maxWidth: '94vw', autoFocus: 'first-tabbable' },
  );
  return firstValueFrom(ref.afterClosed()).then((r) => r ?? null);
}
