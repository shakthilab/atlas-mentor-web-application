import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatStepperModule } from '@angular/material/stepper';
import { TablerIconsModule } from 'angular-tabler-icons';
import { MasterDataService, Branch, MobileCountryCode } from '../../../../core/services/master-data.service';
import { ReferralService } from '../../../../core/services/referral.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CurrencyOption, mapApiCurrenciesToOptions, mapMobileCountryCodesToCurrencies } from '../../../../core/utils/currency.utils';

@Component({
  selector: 'app-add-referral-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatStepperModule,
    TablerIconsModule
  ],
  template: `
    <div class="dialog-container">
      <!-- Header -->
      <div class="d-flex align-items-center justify-content-between p-x-24 p-t-20 p-b-12 header-container">
        <div class="d-flex align-items-center">
          <div class="header-icon-box m-r-16 d-flex align-items-center justify-content-center bg-light-primary text-primary rounded">
            <i-tabler [name]="isEditMode ? 'edit' : 'user-plus'" class="icon-24"></i-tabler>
          </div>
          <div>
            <h2 class="mat-headline-6 f-w-600 m-b-0">{{ isEditMode ? 'Edit Referral' : 'Add New Referral' }}</h2>
            <span class="f-s-12 text-muted">{{ isEditMode ? 'Update referral partner details.' : 'Complete the steps to register a new referral partner.' }}</span>
          </div>
        </div>
        <button mat-icon-button (click)="closeDialog()" class="text-muted close-btn" type="button">
          <i-tabler name="x" class="icon-20"></i-tabler>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- Stepper Container -->
      <mat-dialog-content class="stepper-content p-0 m-0">
        <mat-stepper #stepper [linear]="true" class="custom-stepper" animationDuration="200ms">
          
          <!-- STEP 1: Personal Details -->
          <mat-step [stepControl]="step1Form" label="Personal Details">
            <form [formGroup]="step1Form" class="step-form-content p-24">
              <div class="m-b-16">
                <h6 class="mat-subtitle-2 f-w-600 m-b-12 text-primary d-flex align-items-center">
                  <i-tabler name="user" class="icon-16 m-r-8"></i-tabler> Personal Information
                </h6>
              </div>

              <div class="row">
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    First Name <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <input matInput formControlName="firstName" placeholder="e.g., John" />
                    <mat-error *ngIf="step1Form.get('firstName')?.hasError('required')">First name is required</mat-error>
                  </mat-form-field>
                </div>
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">Last Name</mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <input matInput formControlName="lastName" placeholder="e.g., Doe" />
                  </mat-form-field>
                </div>
              </div>

              <div class="m-b-12">
                <mat-label class="f-w-600 m-b-6 d-block text-dark">
                  Email Address <span class="text-danger">*</span>
                </mat-label>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                  <input matInput formControlName="email" type="email" placeholder="john@example.com" />
                  <mat-error *ngIf="step1Form.get('email')?.hasError('required')">Email is required</mat-error>
                  <mat-error *ngIf="step1Form.get('email')?.hasError('email')">Enter a valid email address</mat-error>
                </mat-form-field>
              </div>

              <div class="m-b-12">
                <mat-label class="f-w-600 m-b-6 d-block text-dark">
                  Phone Number <span class="text-danger">*</span>
                </mat-label>
                <div class="phone-input-group">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="mcc-select theme-input">
                    <mat-select formControlName="mobileCountryCodeId">
                      <mat-select-trigger>
                        <div class="d-flex align-items-center" *ngIf="getSelectedMcc()">
                          <img [src]="getSelectedMcc()?.flagUrl" width="18" class="m-r-6 shadow-sm" style="border-radius:2px" alt="" />
                          {{ getSelectedMcc()?.mobileCode }}
                        </div>
                      </mat-select-trigger>
                      <mat-option *ngFor="let mcc of mobileCountryCodes" [value]="mcc.id">
                        <div class="d-flex align-items-center">
                          <img [src]="mcc.flagUrl" width="18" class="m-r-8 shadow-sm" style="border-radius:2px" alt="" />
                          {{ mcc.mobileCode }} ({{ mcc.countryName }})
                        </div>
                      </mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="phone-number w-100 theme-input">
                    <input matInput formControlName="phone" placeholder="Phone number" [maxlength]="getSelectedMcc()?.mobileNumberLength || 15" (keypress)="allowOnlyNumbers($event)" />
                    <mat-error *ngIf="step1Form.get('phone')?.hasError('required')">Phone is required</mat-error>
                    <mat-error *ngIf="step1Form.get('phone')?.hasError('minlength') || step1Form.get('phone')?.hasError('maxlength')">
                      Phone number must be {{ getSelectedMcc()?.mobileNumberLength }} digits
                    </mat-error>
                  </mat-form-field>
                </div>
              </div>

              <!-- Step 1 Footer Navigation -->
              <div class="step-footer-actions d-flex align-items-center justify-content-between m-t-24">
                <button mat-stroked-button type="button" (click)="closeDialog()">Cancel</button>
                <button mat-flat-button color="primary" type="button" (click)="validateAndNext(stepper, 1)">
                  Next: Assignment <i-tabler name="arrow-right" class="icon-16 m-l-6"></i-tabler>
                </button>
              </div>
            </form>
          </mat-step>

          <!-- STEP 2: Assignment Details & Type -->
          <mat-step [stepControl]="step2Form" label="Assignment & Type">
            <form [formGroup]="step2Form" class="step-form-content p-24">
              <div class="m-b-16">
                <h6 class="mat-subtitle-2 f-w-600 m-b-12 text-primary d-flex align-items-center">
                  <i-tabler name="settings" class="icon-16 m-r-8"></i-tabler> Referral Type & Branch Assignment
                </h6>
              </div>

              <div class="row">
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    Referral Type <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <mat-select formControlName="referralType" placeholder="Select Type">
                      <mat-option *ngFor="let type of referralTypes" [value]="type">
                        {{ formatType(type) }}
                      </mat-option>
                    </mat-select>
                    <mat-error *ngIf="step2Form.get('referralType')?.hasError('required')">Referral type is required</mat-error>
                  </mat-form-field>
                </div>
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    Branch <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <mat-select formControlName="branchId" placeholder="Select Branch">
                      <mat-option *ngFor="let branch of branches" [value]="branch.id">
                        {{ branch.name }}
                      </mat-option>
                    </mat-select>
                    <mat-error *ngIf="step2Form.get('branchId')?.hasError('required')">Branch is required</mat-error>
                  </mat-form-field>
                </div>
              </div>

              <div class="m-b-12">
                <div class="d-flex align-items-center justify-content-between m-b-6 flex-wrap gap-8">
                  <mat-label class="f-w-600 text-dark">Assign To</mat-label>
                  <div class="d-flex align-items-center gap-8">
                    <span class="f-s-12 text-muted">Role:</span>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic" class="role-filter theme-input">
                      <mat-select [(value)]="selectedRoleId" (selectionChange)="onRoleFilterChange()" placeholder="Role">
                        <mat-option *ngFor="let role of employeeRoles" [value]="role.id">{{ role.name | titlecase }}</mat-option>
                      </mat-select>
                    </mat-form-field>
                  </div>
                </div>

                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                  <mat-select formControlName="assignedToIds" placeholder="Select Assignees" multiple>
                    <mat-option *ngIf="isLoadingAssignees" disabled>
                      <span class="text-muted f-s-13">Loading assignees...</span>
                    </mat-option>
                    <mat-option *ngIf="!isLoadingAssignees && assignees.length === 0 && step2Form.get('branchId')?.value" disabled>
                      <span class="text-muted f-s-13">No employees found for this branch</span>
                    </mat-option>
                    <mat-option *ngFor="let emp of assignees" [value]="emp.id">
                      {{ emp.firstName }} {{ emp.lastName }}
                    </mat-option>
                  </mat-select>
                  <mat-hint *ngIf="!step2Form.get('branchId')?.value" class="text-muted">Select a branch first to load assignees</mat-hint>
                </mat-form-field>
              </div>

              <!-- Step 2 Footer Navigation -->
              <div class="step-footer-actions d-flex align-items-center justify-content-between m-t-24">
                <button mat-stroked-button type="button" matStepperPrevious>
                  <i-tabler name="arrow-left" class="icon-16 m-r-6"></i-tabler> Back
                </button>

                <button *ngIf="isEditMode" mat-flat-button color="primary" type="button" (click)="onSubmit()" [disabled]="isSubmitting">
                  <i-tabler *ngIf="isSubmitting" name="loader" class="icon-18 m-r-8 spinning"></i-tabler>
                  Save Changes
                </button>

                <button *ngIf="!isEditMode" mat-flat-button color="primary" type="button" (click)="validateAndNext(stepper, 2)">
                  Next: University Rates <i-tabler name="arrow-right" class="icon-16 m-l-6"></i-tabler>
                </button>
              </div>
            </form>
          </mat-step>

          <!-- STEP 3: University Rates (Create mode only) -->
          <mat-step *ngIf="!isEditMode" [stepControl]="step3Form" label="University Rates">
            <form [formGroup]="step3Form" class="step-form-content p-24">
              <div class="m-b-16">
                <h6 class="mat-subtitle-2 f-w-600 m-b-6 text-primary d-flex align-items-center">
                  <i-tabler name="building" class="icon-16 m-r-8"></i-tabler> University Rates <span class="text-danger m-l-4">*</span>
                </h6>
                <span class="f-s-12 text-muted d-block">At least one required — a partner can only submit leads for universities they have an agreed package rate for.</span>
              </div>

              <div formArrayName="universityRates">
                <div *ngFor="let rateGroup of universityRates.controls; let i = index" [formGroupName]="i" class="rate-row m-b-16">
                  <div class="row align-items-center">
                    <div class="col-sm-5 col-12 m-b-12">
                      <mat-label class="f-w-600 m-b-6 d-block text-dark">
                        University <span class="text-danger">*</span>
                      </mat-label>
                      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                        <mat-select formControlName="universityId" placeholder="Select university">
                          <mat-option *ngFor="let u of universities" [value]="u.id" [disabled]="isUniversityTakenElsewhere(u.id, i)">{{ u.name }}</mat-option>
                        </mat-select>
                        <mat-error *ngIf="rateGroup.get('universityId')?.hasError('required')">Required</mat-error>
                      </mat-form-field>
                    </div>
                    <div class="col-sm-3 col-6 m-b-12">
                      <mat-label class="f-w-600 m-b-6 d-block text-dark">
                        Currency <span class="text-danger">*</span>
                      </mat-label>
                      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                        <mat-select formControlName="currencyCode" placeholder="Currency">
                          <mat-option *ngFor="let c of currencyOptions" [value]="c.code">{{ c.symbol }} {{ c.code }}</mat-option>
                        </mat-select>
                      </mat-form-field>
                    </div>
                    <div class="col-sm-3 col-5 m-b-12">
                      <mat-label class="f-w-600 m-b-6 d-block text-dark">
                        Amount <span class="text-danger">*</span>
                      </mat-label>
                      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                        <input matInput type="number" min="0.01" step="0.01" formControlName="packageAmount" placeholder="5000" />
                        <mat-error *ngIf="rateGroup.get('packageAmount')?.hasError('required')">Required</mat-error>
                      </mat-form-field>
                    </div>
                    <div class="col-sm-1 col-1 m-b-12 d-flex align-items-center justify-content-center">
                      <button mat-icon-button type="button" class="text-danger" [disabled]="universityRates.length <= 1" (click)="removeUniversityRateRow(i)" title="Remove">
                        <i-tabler name="trash" class="icon-18"></i-tabler>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <button mat-stroked-button type="button" class="m-b-16" (click)="addUniversityRateRow()">
                <i-tabler name="plus" class="icon-16 m-r-4"></i-tabler> Add another university
              </button>

              <!-- Step 3 Footer Navigation -->
              <div class="step-footer-actions d-flex align-items-center justify-content-between m-t-24">
                <button mat-stroked-button type="button" matStepperPrevious>
                  <i-tabler name="arrow-left" class="icon-16 m-r-6"></i-tabler> Back
                </button>

                <button mat-flat-button color="primary" type="button" (click)="onSubmit()" [disabled]="isSubmitting" class="d-flex align-items-center">
                  <i-tabler *ngIf="isSubmitting" name="loader" class="icon-18 m-r-8 spinning"></i-tabler>
                  Create Referral
                </button>
              </div>
            </form>
          </mat-step>

        </mat-stepper>
      </mat-dialog-content>
    </div>
  `,
  styles: [`
    .dialog-container {
      width: 100%;
      min-width: 100%;
      display: flex;
      flex-direction: column;
      max-height: 90vh;
      box-sizing: border-box;
    }

    .header-container { flex-shrink: 0; }
    .header-icon-box { width: 44px; height: 44px; flex-shrink: 0; }
    .bg-light-primary { background-color: rgba(var(--brand-primary-rgb),0.1) !important; }
    .close-btn { opacity: 0.7; &:hover { opacity: 1; } }

    .stepper-content {
      flex: 1 1 auto;
      max-height: calc(90vh - 120px);
      overflow-y: auto !important;
    }

    .step-form-content { box-sizing: border-box; }

    .row { display: flex; flex-wrap: wrap; margin-right: -10px; margin-left: -10px; }
    .col-sm-6 {
      flex: 0 0 50%; max-width: 50%; padding-right: 10px; padding-left: 10px;
      @media (max-width: 576px) { flex: 0 0 100%; max-width: 100%; }
    }
    .col-sm-5 { flex: 0 0 41.66%; max-width: 41.66%; padding: 0 10px; @media (max-width: 576px) { flex: 0 0 100%; max-width: 100%; } }
    .col-sm-3 { flex: 0 0 25%; max-width: 25%; padding: 0 10px; @media (max-width: 576px) { flex: 0 0 48%; max-width: 48%; } }
    .col-sm-1 { flex: 0 0 8.33%; max-width: 8.33%; padding: 0 2px; @media (max-width: 576px) { flex: 0 0 10%; max-width: 10%; } }

    .rate-row { padding: 12px; border: 1px solid rgba(0,0,0,0.08); border-radius: 8px; background: rgba(0,0,0,0.015); }

    .phone-input-group {
      display: flex; flex-wrap: wrap; gap: 10px;
      .mcc-select { width: 120px; flex-shrink: 0; @media (max-width: 480px) { width: 100%; } }
      .phone-number { flex: 1 1 160px; min-width: 160px; @media (max-width: 480px) { min-width: 100%; } }
    }

    .role-filter { width: 120px; }
    .text-danger { color: #ef4444 !important; font-weight: 700; }
    .step-footer-actions { border-top: 1px solid rgba(0,0,0,0.06); padding-top: 16px; }

    ::ng-deep .custom-stepper {
      background: transparent !important;
      .mat-horizontal-stepper-header-container {
        border-bottom: 1px solid rgba(0,0,0,0.08);
        background: rgba(0,0,0,0.01);
        overflow-x: auto;
      }
      .mat-stepper-horizontal-line { border-top-color: rgba(0,0,0,0.1) !important; }
    }

    ::ng-deep .theme-input .mat-mdc-text-field-wrapper { background-color: transparent !important; }
    ::ng-deep .theme-input .mdc-notched-outline__leading,
    ::ng-deep .theme-input .mdc-notched-outline__notch,
    ::ng-deep .theme-input .mdc-notched-outline__trailing { border-color: #e2e8f0 !important; border-width: 1px !important; }
    ::ng-deep .theme-input.mat-focused .mdc-notched-outline__leading,
    ::ng-deep .theme-input.mat-focused .mdc-notched-outline__notch,
    ::ng-deep .theme-input.mat-focused .mdc-notched-outline__trailing { border-color: var(--brand-primary) !important; border-width: 2px !important; }

    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }

    .m-b-0 { margin-bottom: 0; } .m-b-6 { margin-bottom: 6px; } .m-b-12 { margin-bottom: 12px; } .m-b-16 { margin-bottom: 16px; }
    .m-t-24 { margin-top: 24px; } .m-r-6 { margin-right: 6px; } .m-r-8 { margin-right: 8px; } .m-r-16 { margin-right: 16px; }
    .m-l-4 { margin-left: 4px; } .m-l-6 { margin-left: 6px; }
    .p-0 { padding: 0 !important; } .m-0 { margin: 0 !important; }
    .p-x-24 { padding-left: 24px; padding-right: 24px; } .p-t-20 { padding-top: 20px; }
    .p-b-12 { padding-bottom: 12px; } .p-24 { padding: 24px; }
    .gap-8 { gap: 8px; } .gap-12 { gap: 12px; } .text-primary { color: #2D2E32 !important; }

    @media (max-width: 576px) {
      .stepper-content { max-height: calc(100vh - 100px); }
      .p-x-24 { padding-left: 14px; padding-right: 14px; }
      .p-24 { padding: 14px; }
      .phone-input-group { .mcc-select { width: 105px; } }
    }

    :host-context(.dark-theme) {
      .dialog-container { background-color: var(--dark-sidebarbg, #1e293b); }
      .text-dark { color: #f8fafc !important; }
      .rate-row { border-color: rgba(255,255,255,0.1); background: rgba(255,255,255,0.02); }
      ::ng-deep .theme-input .mdc-notched-outline__leading,
      ::ng-deep .theme-input .mdc-notched-outline__notch,
      ::ng-deep .theme-input .mdc-notched-outline__trailing { border-color: var(--dark-formborderColor, #334155) !important; }
      ::ng-deep .theme-input input, ::ng-deep .theme-input .mat-mdc-select-value-text { color: #f8fafc !important; }
      ::ng-deep .custom-stepper .mat-horizontal-stepper-header-container {
        border-bottom-color: rgba(255,255,255,0.1);
        background: rgba(255,255,255,0.02);
      }
    }
  `]
})
export class AddReferralDialogComponent implements OnInit {
  step1Form: FormGroup;
  step2Form: FormGroup;
  step3Form: FormGroup;
  referralForm: FormGroup;

  referralTypes: string[] = [];
  branches: Branch[] = [];
  mobileCountryCodes: MobileCountryCode[] = [];
  assignees: any[] = [];
  employeeRoles: any[] = [];
  selectedRoleId: number | null = null;
  isSubmitting = false;
  isEditMode = false;
  isLoadingAssignees = false;
  private isInitializing = false;
  private initialAssignedToIds: number[] = [];

  universities: { id: number; name: string }[] = [];
  currencyOptions: CurrencyOption[] = [];

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<AddReferralDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private masterDataService: MasterDataService,
    private referralService: ReferralService,
    private notificationService: NotificationService
  ) {
    this.step1Form = this.fb.group({
      firstName: ['', Validators.required],
      lastName: [''],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      mobileCountryCodeId: ['', Validators.required]
    });

    this.step2Form = this.fb.group({
      referralType: ['', Validators.required],
      branchId: ['', Validators.required],
      assignedToIds: [[]]
    });

    this.step3Form = this.fb.group({
      universityRates: this.fb.array([this.buildRateRow()])
    });

    this.referralForm = this.fb.group({
      step1: this.step1Form,
      step2: this.step2Form,
      step3: this.step3Form
    });
  }

  get universityRates(): FormArray {
    return this.step3Form.get('universityRates') as FormArray;
  }

  private buildRateRow(): FormGroup {
    return this.fb.group({
      universityId: [null, Validators.required],
      currencyCode: ['INR'],
      packageAmount: [null, [Validators.required, Validators.min(0.01)]]
    });
  }

  addUniversityRateRow(): void {
    this.universityRates.push(this.buildRateRow());
  }

  removeUniversityRateRow(index: number): void {
    if (this.universityRates.length > 1) {
      this.universityRates.removeAt(index);
    }
  }

  isUniversityTakenElsewhere(universityId: number, rowIndex: number): boolean {
    return this.universityRates.controls.some((ctrl, i) =>
      i !== rowIndex && ctrl.get('universityId')?.value === universityId);
  }

  ngOnInit(): void {
    if (this.data?.id) {
      this.isEditMode = true;
      this.isInitializing = true;
      const assignedIds = (this.data.assignedToUsers || []).map((u: any) => Number(u.id || u));
      this.initialAssignedToIds = assignedIds;
      
      this.step1Form.patchValue({
        firstName: this.data.firstName || '',
        lastName: this.data.lastName || '',
        email: this.data.email || '',
        phone: this.data.phone || '',
        mobileCountryCodeId: this.data.mobileCountryCodeId || ''
      });

      this.step2Form.patchValue({
        referralType: this.data.referralType || '',
        branchId: this.data.branchId || '',
        assignedToIds: assignedIds
      });

      this.isInitializing = false;
    }

    this.loadMasterData();

    this.step2Form.get('branchId')?.valueChanges.subscribe(branchId => {
      if (!this.isInitializing) {
        this.assignees = [];
        this.step2Form.patchValue({ assignedToIds: [] }, { emitEvent: false });
      }
      if (branchId) this.loadAssignees(branchId);
    });

    this.step1Form.get('mobileCountryCodeId')?.valueChanges.subscribe(mccId => {
      const mcc = this.mobileCountryCodes.find(m => m.id === mccId);
      if (mcc && mcc.mobileNumberLength) {
        this.step1Form.get('phone')?.setValidators([
          Validators.required,
          Validators.minLength(mcc.mobileNumberLength),
          Validators.maxLength(mcc.mobileNumberLength)
        ]);
        this.step1Form.get('phone')?.updateValueAndValidity();
      }
    });
  }

  loadMasterData(): void {
    this.referralService.getReferralTypes().subscribe({
      next: types => { this.referralTypes = types || []; },
      error: () => console.error('Failed to load referral types')
    });

    this.masterDataService.getBranches(true).subscribe({
      next: res => { if (res?.data) this.branches = res.data; },
      error: () => console.error('Failed to load branches')
    });

    this.masterDataService.getMobileCountryCodes().subscribe({
      next: res => {
        if (res?.data) {
          this.mobileCountryCodes = res.data;
          if (!this.step1Form.get('mobileCountryCodeId')?.value) {
            const def = this.mobileCountryCodes.find(m => m.mobileCode === '+91') || this.mobileCountryCodes[0];
            if (def) this.step1Form.patchValue({ mobileCountryCodeId: def.id });
          }
        }
      },
      error: () => console.error('Failed to load country codes')
    });

    this.masterDataService.getRoles().subscribe({
      next: res => {
        if (res?.data) {
          this.employeeRoles = res.data.filter((r: any) => !['ADMIN','STUDENT','REFERRAL','COMPANY'].includes(r.name?.toUpperCase()));
          const mgr = this.employeeRoles.find(r => r.name?.toUpperCase() === 'MANAGER');
          if (mgr) {
            this.selectedRoleId = mgr.id;
            const branch = this.step2Form.get('branchId')?.value;
            if (branch) this.loadAssignees(branch);
          }
        }
      },
      error: () => console.error('Failed to load roles')
    });

    if (!this.isEditMode) {
      this.masterDataService.getUniversities().subscribe({
        next: res => { this.universities = res?.data || []; },
        error: () => console.error('Failed to load universities')
      });

      this.masterDataService.getCurrencies().subscribe({
        next: currencies => {
          this.currencyOptions = Array.isArray(currencies) && currencies.length > 0
            ? mapApiCurrenciesToOptions(currencies)
            : [];
          if (this.currencyOptions.length === 0) {
            this.masterDataService.getMobileCountryCodes().subscribe({
              next: res => { if (res?.data) this.currencyOptions = mapMobileCountryCodesToCurrencies(res.data); },
              error: () => {}
            });
          }
        },
        error: () => console.error('Failed to load currencies')
      });
    }
  }

  loadAssignees(branchId: number): void {
    if (!this.selectedRoleId) return;
    this.isLoadingAssignees = true;
    this.masterDataService.getManagersByBranch(branchId, [this.selectedRoleId]).subscribe({
      next: res => {
        this.isLoadingAssignees = false;
        const data = res?.data?.content || res?.data || res?.content || [];
        this.assignees = Array.isArray(data) ? data : [];
        if (this.isEditMode && this.initialAssignedToIds.length > 0) {
          this.step2Form.patchValue({ assignedToIds: this.initialAssignedToIds }, { emitEvent: false });
        }
      },
      error: () => { this.isLoadingAssignees = false; this.assignees = []; }
    });
  }

  onRoleFilterChange(): void {
    const branch = this.step2Form.get('branchId')?.value;
    if (branch) {
      this.assignees = [];
      this.step2Form.patchValue({ assignedToIds: [] }, { emitEvent: false });
      this.loadAssignees(branch);
    }
  }

  validateAndNext(stepper: any, stepNumber: number): void {
    const targetForm = stepNumber === 1 ? this.step1Form : this.step2Form;
    targetForm.markAllAsTouched();

    if (targetForm.valid) {
      stepper.next();
    } else {
      this.notificationService.showErrorToast('Please complete all required fields for this step.', 'Validation Error');
    }
  }

  formatType(type: string): string {
    return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }

  getSelectedMcc(): MobileCountryCode | undefined {
    const id = this.step1Form.get('mobileCountryCodeId')?.value;
    return this.mobileCountryCodes.find(m => m.id === id);
  }

  allowOnlyNumbers(event: KeyboardEvent): boolean {
    const c = event.which ?? event.keyCode;
    return !(c > 31 && (c < 48 || c > 57));
  }

  closeDialog(result?: any): void { this.dialogRef.close(result); }

  onSubmit(): void {
    const isValid = this.isEditMode 
      ? (this.step1Form.valid && this.step2Form.valid)
      : (this.step1Form.valid && this.step2Form.valid && this.step3Form.valid);

    if (!isValid) {
      this.step1Form.markAllAsTouched();
      this.step2Form.markAllAsTouched();
      if (!this.isEditMode) this.step3Form.markAllAsTouched();
      this.notificationService.showErrorToast('Please fill all required fields.', 'Validation Error');
      return;
    }

    this.isSubmitting = true;
    const v1 = this.step1Form.value;
    const v2 = this.step2Form.value;

    const payload: any = {
      ...v1,
      ...v2,
      name: `${v1.firstName} ${v1.lastName}`.trim(),
      assignedToIds: v2.assignedToIds || []
    };

    if (!this.isEditMode) {
      payload.universityRates = (this.universityRates.value || []).map((r: any) => {
        const currency = this.currencyOptions.find(c => c.code === r.currencyCode);
        return {
          universityId: r.universityId,
          packageAmount: r.packageAmount,
          currencyCode: r.currencyCode,
          currencySymbol: currency?.symbol || '₹'
        };
      });
    }

    const call$ = this.isEditMode
      ? this.referralService.updateReferral(this.data.id, payload)
      : this.referralService.createReferral(payload);

    call$.subscribe({
      next: () => {
        this.isSubmitting = false;
        const msg = this.isEditMode ? 'Referral updated successfully.' : 'Referral created successfully.';
        this.notificationService.showSuccessToast(msg, 'Success');
        this.closeDialog(true);
      },
      error: err => {
        this.isSubmitting = false;
        console.error(err);
        this.notificationService.showErrorToast(this.isEditMode ? 'Failed to update referral.' : 'Failed to create referral.', 'Error');
      }
    });
  }
}
