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
import { MasterDataService, Branch, MobileCountryCode, Role } from '../../../../core/services/master-data.service';
import { CompanyService } from '../../../../core/services/company.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CurrencyOption, mapApiCurrenciesToOptions, mapMobileCountryCodesToCurrencies } from '../../../../core/utils/currency.utils';

@Component({
  selector: 'app-add-company-dialog',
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
      <!-- Top Header -->
      <div class="d-flex align-items-center justify-content-between p-x-24 p-t-20 p-b-12 header-container">
        <div class="d-flex align-items-center">
          <div class="header-icon-box m-r-16 d-flex align-items-center justify-content-center bg-light-primary text-primary rounded">
            <i-tabler [name]="isEditMode ? 'edit' : 'building'" class="icon-24"></i-tabler>
          </div>
          <div>
            <h2 class="mat-headline-6 f-w-600 m-b-0">{{ isEditMode ? 'Edit Company' : 'Add New Company' }}</h2>
            <span class="f-s-12 text-muted">{{ isEditMode ? 'Update company information and manager details.' : 'Complete the steps to register a new company.' }}</span>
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
          
          <!-- STEP 1: Company & Contact Information -->
          <mat-step [stepControl]="step1Form" label="Company & Contact">
            <form [formGroup]="step1Form" class="step-form-content p-24">
              
              <!-- Company Info Section -->
              <div class="m-b-16">
                <h6 class="mat-subtitle-2 f-w-600 m-b-12 text-primary d-flex align-items-center">
                  <i-tabler name="building" class="icon-16 m-r-8"></i-tabler> Company Information
                </h6>
              </div>

              <div class="row">
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    Company Name <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <input matInput formControlName="name" placeholder="e.g., Acme Corp" />
                    <mat-error *ngIf="step1Form.get('name')?.hasError('required')">Company name is required</mat-error>
                  </mat-form-field>
                </div>
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    Industry <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <input matInput formControlName="industry" placeholder="e.g., Information Technology" />
                    <mat-error *ngIf="step1Form.get('industry')?.hasError('required')">Industry is required</mat-error>
                  </mat-form-field>
                </div>
              </div>

              <div class="row">
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">Website</mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <input matInput formControlName="website" placeholder="e.g., www.acme.com" />
                  </mat-form-field>
                </div>
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    Address <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <input matInput formControlName="address" placeholder="e.g., 123 Main St, City" />
                    <mat-error *ngIf="step1Form.get('address')?.hasError('required')">Address is required</mat-error>
                  </mat-form-field>
                </div>
              </div>

              <mat-divider class="m-y-16"></mat-divider>

              <!-- Contact Person Details -->
              <div class="m-b-16">
                <h6 class="mat-subtitle-2 f-w-600 m-b-12 text-primary d-flex align-items-center">
                  <i-tabler name="user" class="icon-16 m-r-8"></i-tabler> Contact Person Details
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
                    <input matInput formControlName="lastName" placeholder="e.g., Smith" />
                  </mat-form-field>
                </div>
              </div>

              <div class="m-b-12">
                <mat-label class="f-w-600 m-b-6 d-block text-dark">
                  Email Address <span class="text-danger">*</span>
                </mat-label>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                  <input matInput formControlName="email" type="email" placeholder="john.smith@acme.com" />
                  <mat-error *ngIf="step1Form.get('email')?.hasError('required')">Email is required</mat-error>
                  <mat-error *ngIf="step1Form.get('email')?.hasError('email')">Please enter a valid email address</mat-error>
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
                          <img [src]="getSelectedMcc()?.flagUrl" width="18" class="m-r-6 shadow-sm" style="border-radius: 2px;" alt="flag" />
                          {{ getSelectedMcc()?.mobileCode }}
                        </div>
                      </mat-select-trigger>
                      <mat-option *ngFor="let mcc of mobileCountryCodes" [value]="mcc.id">
                        <div class="d-flex align-items-center">
                          <img [src]="mcc.flagUrl" width="18" class="m-r-8 shadow-sm" style="border-radius: 2px;" alt="flag" />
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

          <!-- STEP 2: Assignment Details -->
          <mat-step [stepControl]="step2Form" label="Assignment">
            <form [formGroup]="step2Form" class="step-form-content p-24">
              <div class="m-b-16">
                <h6 class="mat-subtitle-2 f-w-600 m-b-12 text-primary d-flex align-items-center">
                  <i-tabler name="settings" class="icon-16 m-r-8"></i-tabler> Branch & Manager Assignment
                </h6>
                <span class="f-s-12 text-muted">Assign a home branch and responsible manager for this company partner.</span>
              </div>

              <div class="row">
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
                
                <div class="col-sm-6 m-b-12">
                  <mat-label class="f-w-600 m-b-6 d-block text-dark">
                    Assigned Manager <span class="text-danger">*</span>
                  </mat-label>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 theme-input">
                    <mat-select formControlName="assignedTo" placeholder="Select Manager">
                      <mat-option [value]="null">None</mat-option>
                      <mat-option *ngFor="let mgr of managers" [value]="mgr.id">
                        {{ mgr.firstName }} {{ mgr.lastName }}
                      </mat-option>
                    </mat-select>
                    <mat-hint *ngIf="isLoadingManagers" class="text-muted">Loading managers...</mat-hint>
                    <mat-hint *ngIf="!isLoadingManagers && managers.length === 0 && step2Form.get('branchId')?.value">No managers found for this branch</mat-hint>
                    <mat-error *ngIf="step2Form.get('assignedTo')?.hasError('required')">Manager is required</mat-error>
                  </mat-form-field>
                </div>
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
                  Create Company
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
      background-color: var(--mat-dialog-container-color, #ffffff);
      color: var(--mat-dialog-container-text-color, #1e293b);
    }

    .header-container { flex-shrink: 0; }
    .header-icon-box { width: 44px; height: 44px; flex-shrink: 0; }
    .bg-light-primary { background-color: rgba(var(--brand-primary-rgb), 0.1) !important; }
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
      display: flex; flex-wrap: wrap; gap: 12px;
      .mcc-select { width: 130px; flex-shrink: 0; @media (max-width: 480px) { width: 100%; } }
      .phone-number { flex: 1 1 160px; min-width: 160px; @media (max-width: 480px) { min-width: 100%; } }
    }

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
    .m-y-16 { margin-top: 16px; margin-bottom: 16px; }
    .p-0 { padding: 0 !important; } .m-0 { margin: 0 !important; }
    .p-x-24 { padding-left: 24px; padding-right: 24px; } .p-t-20 { padding-top: 20px; }
    .p-b-12 { padding-bottom: 12px; } .p-24 { padding: 24px; }
    .text-primary { color: var(--brand-primary) !important; }

    @media (max-width: 576px) {
      .stepper-content { max-height: calc(100vh - 100px); }
      .p-x-24 { padding-left: 14px; padding-right: 14px; }
      .p-24 { padding: 14px; }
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
export class AddCompanyDialogComponent implements OnInit {
  step1Form: FormGroup;
  step2Form: FormGroup;
  step3Form: FormGroup;
  companyForm: FormGroup;

  branches: Branch[] = [];
  mobileCountryCodes: MobileCountryCode[] = [];
  managers: any[] = [];

  isSubmitting = false;
  isEditMode = false;
  isLoadingManagers = false;
  private managerRoleId: number | null = null;
  private initialAssignedToId: number | null = null;
  private isInitializing = false;

  universities: { id: number; name: string }[] = [];
  currencyOptions: CurrencyOption[] = [];

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<AddCompanyDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private masterDataService: MasterDataService,
    private companyService: CompanyService,
    private notificationService: NotificationService
  ) {
    this.step1Form = this.fb.group({
      name: ['', Validators.required],
      industry: ['', Validators.required],
      website: [''],
      address: ['', Validators.required],
      firstName: ['', Validators.required],
      lastName: [''],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      mobileCountryCodeId: ['', Validators.required]
    });

    this.step2Form = this.fb.group({
      branchId: ['', Validators.required],
      assignedTo: [null, Validators.required]
    });

    this.step3Form = this.fb.group({
      universityRates: this.fb.array([this.buildRateRow()])
    });

    this.companyForm = this.fb.group({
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
    if (this.data && this.data.id) {
      this.isEditMode = true;
      
      let firstName = this.data.firstName || '';
      let lastName = this.data.lastName || '';
      
      if (this.data.contactPerson && !firstName) {
        const parts = this.data.contactPerson.split(' ');
        firstName = parts[0] || '';
        lastName = parts.slice(1).join(' ') || '';
      }
      
      const assignedToId = typeof this.data.assignedTo === 'object' && this.data.assignedTo !== null 
        ? this.data.assignedTo.id 
        : this.data.assignedTo;
        
      const parsedAssignedToId = assignedToId ? Number(assignedToId) : null;
      this.initialAssignedToId = parsedAssignedToId;
      this.isInitializing = true;

      this.step1Form.patchValue({
        name: this.data.companyName || '',
        industry: this.data.industry || '',
        website: this.data.website || '',
        address: this.data.location || '',
        firstName: firstName,
        lastName: lastName,
        email: this.data.email || '',
        phone: this.data.phone || '',
        mobileCountryCodeId: this.data.mobileCountryCodeId || ''
      });

      this.step2Form.patchValue({
        branchId: this.data.branchId || '',
        assignedTo: parsedAssignedToId
      });
      
      this.isInitializing = false;
    }

    this.loadMasterData();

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

    this.step2Form.get('branchId')?.valueChanges.subscribe(branchId => {
      this.managers = [];
      if (!this.isInitializing) {
        this.step2Form.patchValue({ assignedTo: null }, { emitEvent: false });
      }
      if (branchId && this.managerRoleId) {
        this.loadManagers(branchId);
      }
    });
  }

  allowOnlyNumbers(event: KeyboardEvent): boolean {
    const charCode = (event.which) ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      return false;
    }
    return true;
  }

  loadMasterData(): void {
    this.masterDataService.getBranches(true).subscribe({
      next: (res) => {
        if (res?.data) this.branches = res.data;
      },
      error: () => console.error('Failed to load branches')
    });

    this.masterDataService.getMobileCountryCodes().subscribe({
      next: (res) => {
        if (res?.data) {
          this.mobileCountryCodes = res.data;
          if (!this.isEditMode || !this.step1Form.get('mobileCountryCodeId')?.value) {
            const defaultMcc = this.mobileCountryCodes.find(m => m.mobileCode === '+91') || this.mobileCountryCodes[0];
            if (defaultMcc) {
              this.step1Form.patchValue({ mobileCountryCodeId: defaultMcc.id });
            }
          }
        }
      },
      error: () => console.error('Failed to load mobile country codes')
    });

    this.masterDataService.getRoles().subscribe({
      next: (res) => {
        if (res?.data) {
          const managerRole = res.data.find(r => r.name?.toUpperCase() === 'MANAGER');
          if (managerRole) {
            this.managerRoleId = managerRole.id;
            const currentBranch = this.step2Form.get('branchId')?.value;
            if (currentBranch) {
              this.loadManagers(currentBranch);
            }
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

  getSelectedMcc(): MobileCountryCode | undefined {
    const id = this.step1Form.get('mobileCountryCodeId')?.value;
    return this.mobileCountryCodes.find(m => m.id === id);
  }

  loadManagers(branchId: number): void {
    if (!this.managerRoleId) return;
    this.isLoadingManagers = true;
    this.managers = [];

    this.masterDataService.getManagersByBranch(branchId, [this.managerRoleId]).subscribe({
      next: (res) => {
        this.isLoadingManagers = false;
        const data = res?.data?.content || res?.data || res?.content || [];
        this.managers = Array.isArray(data) ? data : [];
        if (this.isEditMode && this.initialAssignedToId) {
          this.step2Form.patchValue({ assignedTo: this.initialAssignedToId }, { emitEvent: false });
        }
      },
      error: () => {
        this.isLoadingManagers = false;
        this.managers = [];
        console.error('Failed to load managers');
      }
    });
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

  closeDialog(result?: any): void {
    this.dialogRef.close(result);
  }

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
    const step1Val = this.step1Form.value;
    const step2Val = this.step2Form.value;

    const payload: any = {
      ...step1Val,
      ...step2Val,
      contactPerson: `${step1Val.firstName} ${step1Val.lastName}`.trim()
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

    if (this.isEditMode) {
      this.companyService.updateCompany(this.data.id, payload).subscribe({
        next: (res) => {
          this.isSubmitting = false;
          this.notificationService.showSuccessToast('Company updated successfully.', 'Success');
          this.closeDialog(true);
        },
        error: (err) => {
          this.isSubmitting = false;
          console.error('Error updating company:', err);
          this.notificationService.showErrorToast('Failed to update company.', 'Error');
        }
      });
    } else {
      this.companyService.createCompany(payload).subscribe({
        next: (res) => {
          this.isSubmitting = false;
          this.notificationService.showSuccessToast('Company created successfully.', 'Success');
          this.closeDialog(true);
        },
        error: (err) => {
          this.isSubmitting = false;
          console.error('Error creating company:', err);
          this.notificationService.showErrorToast('Failed to create company.', 'Error');
        }
      });
    }
  }
}
