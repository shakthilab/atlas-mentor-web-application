import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TablerIconsModule } from 'angular-tabler-icons';
import { MasterDataService } from '../../../../core/services/master-data.service';
import { CurrencyOption, mapApiCurrenciesToOptions, mapMobileCountryCodesToCurrencies } from '../../../../core/utils/currency.utils';

export interface AddUniversityRateDialogData {
  // Present in edit mode — the university becomes read-only (a rate's university is fixed for
  // its lifetime; move a rate by deleting it and adding another). Absent in add mode.
  existingRate?: { id: number; universityId: number; universityName: string; packageAmount: number; currencyCode: string; currencySymbol: string };
  // Universities already rated for this partner (add mode only) — excluded from the picker so
  // the same university can't be added twice; edit those in place instead.
  excludeUniversityIds?: number[];
}

/**
 * One (university, rate) row — used both standalone (D2's "Add University Rate" / "Edit" actions)
 * and, via addAnotherRow-driven repetition in the caller, as each row of the repeatable section
 * on the partner creation form (D1). Always shows the FULL university list, unfiltered — this is
 * Admin establishing a new rate, not a partner selecting from what's already agreed.
 */
@Component({
  selector: 'app-add-university-rate-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, TablerIconsModule],
  template: `
    <div class="dialog-container">
      <div class="d-flex align-items-center justify-content-between p-x-24 p-t-24 p-b-16">
        <div class="d-flex align-items-center">
          <div class="header-icon-box m-r-16 d-flex align-items-center justify-content-center bg-light-primary text-primary rounded">
            <i-tabler [name]="isEditMode ? 'edit' : 'building'" class="icon-24"></i-tabler>
          </div>
          <div>
            <h2 class="mat-headline-6 f-w-600 m-b-4">{{ isEditMode ? 'Edit University Rate' : 'Add University Rate' }}</h2>
            <span class="f-s-14 text-muted">{{ isEditMode ? 'Update the agreed package amount.' : 'Set a package rate for a new university.' }}</span>
          </div>
        </div>
        <button mat-icon-button (click)="dialogRef.close()" class="text-muted">
          <i-tabler name="x" class="icon-20"></i-tabler>
        </button>
      </div>

      <mat-dialog-content class="p-x-24 p-t-8 p-b-24 mat-typography">
        <form [formGroup]="rateForm">
          <div class="m-b-16">
            <mat-label class="f-w-600 m-b-8 d-block text-dark">University *</mat-label>
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
              <mat-select formControlName="universityId" placeholder="Select university">
                <mat-option *ngIf="universitiesLoading" disabled>Loading...</mat-option>
                <mat-option *ngFor="let u of universities" [value]="u.id">{{ u.name }}</mat-option>
              </mat-select>
              <mat-error *ngIf="rateForm.get('universityId')?.hasError('required')">University is required</mat-error>
            </mat-form-field>
          </div>

          <div class="row">
            <div class="col-sm-6 m-b-16">
              <mat-label class="f-w-600 m-b-8 d-block text-dark">Currency *</mat-label>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                <mat-select formControlName="currencyCode" placeholder="Currency">
                  <mat-option *ngFor="let c of currencyOptions" [value]="c.code">{{ c.symbol }} {{ c.code }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="col-sm-6 m-b-16">
              <mat-label class="f-w-600 m-b-8 d-block text-dark">Package Amount *</mat-label>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                <input matInput type="number" min="0.01" step="0.01" formControlName="packageAmount" placeholder="e.g., 5000" />
                <mat-error *ngIf="rateForm.get('packageAmount')?.hasError('required')">Amount is required</mat-error>
                <mat-error *ngIf="rateForm.get('packageAmount')?.hasError('min')">Amount must be greater than zero</mat-error>
              </mat-form-field>
            </div>
          </div>
        </form>
      </mat-dialog-content>

      <mat-dialog-actions class="p-x-24 p-b-24 d-flex justify-content-end gap-12" align="end">
        <button mat-stroked-button (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="primary" (click)="onSubmit()">{{ isEditMode ? 'Save Changes' : 'Add Rate' }}</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container { width: 100%; min-width: 460px; max-width: 560px; @media (max-width: 560px) { min-width: unset; width: 100%; } }
    .header-icon-box { width: 48px; height: 48px; }
    .bg-light-primary { background-color: rgba(45,46,50,0.1) !important; }
    .row { display: flex; flex-wrap: wrap; margin: 0 -8px; }
    .col-sm-6 { flex: 0 0 50%; max-width: 50%; padding: 0 8px; @media (max-width: 480px) { flex: 0 0 100%; max-width: 100%; } }
    .m-b-4 { margin-bottom: 4px; } .m-b-8 { margin-bottom: 8px; } .m-b-16 { margin-bottom: 16px; }
    .p-x-24 { padding: 0 24px; } .p-t-8 { padding-top: 8px; } .p-t-24 { padding-top: 24px; } .p-b-16 { padding-bottom: 16px; } .p-b-24 { padding-bottom: 24px; }
    .gap-12 { gap: 12px; } .text-primary { color: #2D2E32 !important; }
    ::ng-deep .theme-input .mat-mdc-text-field-wrapper { background-color: transparent !important; }
    :host-context(.dark-theme) { .text-dark { color: #f8fafc !important; } }
  `]
})
export class AddUniversityRateDialogComponent implements OnInit {
  rateForm: FormGroup;
  universities: { id: number; name: string }[] = [];
  universitiesLoading = false;
  currencyOptions: CurrencyOption[] = [];
  isEditMode = false;

  constructor(
    public dialogRef: MatDialogRef<AddUniversityRateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: AddUniversityRateDialogData,
    private fb: FormBuilder,
    private masterDataService: MasterDataService
  ) {
    this.isEditMode = !!data?.existingRate;
    this.rateForm = this.fb.group({
      universityId: [data?.existingRate?.universityId || null, Validators.required],
      currencyCode: [data?.existingRate?.currencyCode || 'INR', Validators.required],
      packageAmount: [data?.existingRate?.packageAmount || null, [Validators.required, Validators.min(0.01)]]
    });
    if (this.isEditMode) {
      // A rate's university is fixed for its lifetime — see the class doc.
      this.rateForm.get('universityId')?.disable();
    }
  }

  ngOnInit(): void {
    this.loadUniversities();
    this.loadCurrencies();
  }

  loadUniversities(): void {
    this.universitiesLoading = true;
    this.masterDataService.getUniversities().subscribe({
      next: res => {
        this.universitiesLoading = false;
        const all = res?.data || [];
        const excluded = new Set(this.data?.excludeUniversityIds || []);
        this.universities = all.filter((u: any) => !excluded.has(u.id));
      },
      error: () => { this.universitiesLoading = false; this.universities = []; }
    });
  }

  loadCurrencies(): void {
    this.masterDataService.getCurrencies().subscribe({
      next: currencies => {
        if (Array.isArray(currencies) && currencies.length > 0) {
          this.currencyOptions = mapApiCurrenciesToOptions(currencies);
        } else {
          this.fallbackToCountryCodes();
        }
      },
      error: () => this.fallbackToCountryCodes()
    });
  }

  private fallbackToCountryCodes(): void {
    this.masterDataService.getMobileCountryCodes().subscribe({
      next: res => { if (res?.data) this.currencyOptions = mapMobileCountryCodesToCurrencies(res.data); },
      error: () => {}
    });
  }

  onSubmit(): void {
    if (this.rateForm.invalid) {
      this.rateForm.markAllAsTouched();
      return;
    }
    const raw = this.rateForm.getRawValue();
    const currency = this.currencyOptions.find(c => c.code === raw.currencyCode);
    this.dialogRef.close({
      universityId: raw.universityId,
      packageAmount: raw.packageAmount,
      currencyCode: raw.currencyCode,
      currencySymbol: currency?.symbol || '₹'
    });
  }
}
