import { Component, OnInit, Inject, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';
import { TablerIconsModule } from 'angular-tabler-icons';
import { MasterDataService } from '../../../../core/services/master-data.service';
import { PartnerService } from '../../../../core/services/partner.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CurrencyOption, DEFAULT_CURRENCIES, mapMobileCountryCodesToCurrencies, mapApiCurrenciesToOptions } from '../../../../core/utils/currency.utils';
import { Payment } from '../payments.component';

export interface RecordPaymentDialogData {
  payment?: Payment;
  currencySymbol?: string;
  selectedCurrency?: string;
}

@Component({
  selector: 'app-add-payment-dialog',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    TablerIconsModule
  ],
  template: `
    <div class="record-payment-container p-24">
      <div class="dialog-top-header d-flex align-items-start justify-content-between m-b-20">
        <div class="d-flex align-items-center">
          <div class="green-icon-box m-r-16">
            <i-tabler name="wallet" class="icon-20 text-teal"></i-tabler>
          </div>
          <div>
            <h3 class="dialog-title f-w-700 m-b-4 f-s-18 text-dark">Record a payment</h3>
            <span class="dialog-subtitle text-muted f-s-13">Add a partial or full payment against this payout.</span>
          </div>
        </div>
        <button mat-icon-button mat-dialog-close class="close-btn text-muted">
          <i-tabler name="x" class="icon-18"></i-tabler>
        </button>
      </div>

      <form [formGroup]="paymentForm" (ngSubmit)="onSubmit()">
        <div class="m-b-16">
          <label class="form-label d-block f-w-600 f-s-14 m-b-8 text-dark">Payment amount</label>
          <div class="custom-currency-input-wrapper">
            <mat-select formControlName="currency" class="currency-select-inline" panelClass="currency-dropdown-panel">
              <mat-select-trigger>
                <div class="d-flex align-items-center cursor-pointer">
                  <img [src]="getSelectedCurrency()?.flagUrl || 'https://flagcdn.com/w40/in.png'" width="20" height="14" class="m-r-6 flag-img" alt="flag" />
                  <span class="f-w-700 f-s-14 text-dark m-r-4">{{ getSelectedCurrency()?.symbol || '₹' }}</span>
                  <i-tabler name="chevron-down" class="icon-14 text-muted"></i-tabler>
                </div>
              </mat-select-trigger>
              <mat-option *ngFor="let option of currencyOptions" [value]="option.code">
                <div class="d-flex align-items-center justify-content-between w-100 option-item-row">
                  <div class="d-flex align-items-center flex-nowrap">
                    <img [src]="option.flagUrl || 'https://flagcdn.com/w40/in.png'" width="20" height="14" class="m-r-8 flag-img" alt="flag" />
                    <span class="f-w-700 m-r-8 text-dark f-s-14 symbol-col">{{ option.symbol }}</span>
                    <span class="f-s-13 f-w-600 m-r-6 code-col">{{ option.code }}</span>
                    <span class="f-s-12 text-muted country-col" *ngIf="option.countryName">— {{ option.countryName }}</span>
                  </div>
                </div>
              </mat-option>
            </mat-select>

            <div class="input-divider"></div>

            <input
              type="number"
              step="0.01"
              min="0"
              formControlName="amount"
              class="custom-input-field"
              placeholder="Enter payment amount"
            />
          </div>
        </div>

        <div class="m-b-16">
          <label class="form-label d-block f-w-600 f-s-14 m-b-8 text-dark">Payment method</label>
          <mat-form-field appearance="outline" class="w-100 custom-mat-field" subscriptSizing="dynamic">
            <mat-select formControlName="paymentMethod" placeholder="Bank transfer">
              <mat-option value="Bank transfer">Bank transfer</mat-option>
              <mat-option value="UPI">UPI</mat-option>
              <mat-option value="Cash">Cash</mat-option>
              <mat-option value="Cheque">Cheque</mat-option>
              <mat-option value="Wire transfer">Wire transfer</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <div class="m-b-24">
          <label class="form-label d-block f-w-600 f-s-14 m-b-8 text-dark">Reference number</label>
          <mat-form-field appearance="outline" class="w-100 custom-mat-field" subscriptSizing="dynamic">
            <input matInput formControlName="referenceNumber" placeholder="e.g. TRX-884219" />
          </mat-form-field>
        </div>

        <div class="dialog-actions-row d-flex align-items-center justify-content-end gap-12 p-t-8">
          <button mat-button type="button" mat-dialog-close class="cancel-text-btn">Cancel</button>
          <button mat-flat-button type="submit" [disabled]="paymentForm.invalid || isSubmitting" class="save-dark-btn">
            {{ isSubmitting ? 'Recording...' : 'Record payment' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .record-payment-container {
      background-color: #ffffff;
      color: #0f172a;
      border-radius: 16px;
      width: 100%;
      box-sizing: border-box;

      @media (max-width: 576px) {
        padding: 16px !important;
      }
    }

    .green-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background-color: #e6fffa;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .text-teal {
        color: #0d9488;
      }
    }

    .custom-currency-input-wrapper {
      display: flex;
      align-items: center;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      height: 48px;
      overflow: hidden;
      background-color: #ffffff;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
      width: 100%;

      &:focus-within {
        border-color: #0f172a;
        box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.08);
      }

      .currency-select-inline {
        width: auto;
        min-width: 76px;
        flex-shrink: 0;
        padding-left: 12px;
        padding-right: 4px;

        .mat-mdc-select-trigger {
          display: flex;
          align-items: center;
        }

        .mat-mdc-select-arrow-wrapper {
          display: none !important;
        }
      }

      .flag-img {
        width: 20px;
        height: 14px;
        border-radius: 2px;
        object-fit: cover;
        box-shadow: 0 1px 2px rgba(0,0,0,0.1);
        flex-shrink: 0;
      }

      .input-divider {
        width: 1px;
        height: 24px;
        background-color: #cbd5e1;
        flex-shrink: 0;
        margin: 0 4px;
      }

      .custom-input-field {
        border: none;
        outline: none;
        width: 100%;
        height: 100%;
        padding: 0 14px;
        font-size: 15px;
        font-weight: 600;
        color: #0f172a;
        background: transparent;
      }
    }

    .symbol-col {
      min-width: 20px;
      display: inline-block;
      text-align: center;
    }

    .code-col {
      min-width: 36px;
      display: inline-block;
    }

    .custom-mat-field {
      .mat-mdc-text-field-wrapper {
        border-radius: 10px !important;
      }
    }

    .cancel-text-btn {
      color: #334155 !important;
      font-weight: 600;
      font-size: 14px;
    }

    .save-dark-btn {
      background-color: #0f172a !important;
      color: #ffffff !important;
      font-weight: 600;
      font-size: 14px;
      border-radius: 10px;
      padding: 0 20px;
      height: 42px;

      &:hover {
        background-color: #1e293b !important;
      }
    }

    /* Professional Dropdown Panel Overlay */
    .currency-dropdown-panel {
      min-width: 280px !important;
      max-width: 360px !important;
      border-radius: 12px !important;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15) !important;
      margin-top: 4px !important;
      background-color: #ffffff !important;
      padding: 4px 0 !important;

      .mat-mdc-option {
        min-height: 44px !important;
        padding: 0 14px !important;
        border-radius: 8px !important;
        margin: 2px 6px !important;

        &:hover:not(.mdc-list-item--disabled) {
          background-color: #f1f5f9 !important;
        }

        &.mdc-list-item--selected:not(.mdc-list-item--disabled) {
          background-color: #e2e8f0 !important;
          color: #0f172a !important;
        }
      }
    }

    :host-context(.dark-theme) {
      .record-payment-container {
        background-color: var(--dark-sidebarbg, #1e293b);
        color: #f8fafc;
      }
      .text-dark { color: #f8fafc !important; }
      .custom-currency-input-wrapper {
        background-color: rgba(255,255,255,0.05);
        border-color: #475569;
        .input-divider { background-color: #475569; }
        .custom-input-field { color: #f8fafc; }
      }
      .save-dark-btn {
        background-color: #3b82f6 !important;
      }
    }
  `]
})
export class AddPaymentDialogComponent implements OnInit {
  paymentForm!: FormGroup;
  currencyOptions: CurrencyOption[] = DEFAULT_CURRENCIES;
  isSubmitting = false;

  constructor(
    public dialogRef: MatDialogRef<AddPaymentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: RecordPaymentDialogData,
    private fb: FormBuilder,
    private masterDataService: MasterDataService,
    private partnerService: PartnerService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    const defaultCurr = this.data?.selectedCurrency || 'INR';

    this.paymentForm = this.fb.group({
      currency: [defaultCurr, Validators.required],
      amount: [null, [Validators.required, Validators.min(0.01)]],
      paymentMethod: ['Bank transfer', Validators.required],
      referenceNumber: ['']
    });

    this.loadCurrencies();
  }

  loadCurrencies(): void {
    this.masterDataService.getCurrencies().subscribe({
      next: (currencies) => {
        if (Array.isArray(currencies) && currencies.length > 0) {
          this.currencyOptions = mapApiCurrenciesToOptions(currencies);
        } else {
          this.fallbackToCountryCodes();
        }
      },
      error: () => this.fallbackToCountryCodes()
    });
  }

  fallbackToCountryCodes(): void {
    this.masterDataService.getMobileCountryCodes().subscribe({
      next: (res) => {
        if (res && res.data) {
          this.currencyOptions = mapMobileCountryCodesToCurrencies(res.data);
        }
      },
      error: (err) => {
        console.warn('Could not fetch mobile country codes, using default currencies', err);
      }
    });
  }

  getSelectedCurrency(): CurrencyOption | undefined {
    const selectedCode = this.paymentForm?.get('currency')?.value || 'INR';
    return this.currencyOptions.find(c => c.code === selectedCode) || this.currencyOptions[0];
  }

  onSubmit(): void {
    if (this.paymentForm.valid) {
      const val = this.paymentForm.value;
      const selectedCurrencyObj = this.getSelectedCurrency();
      const payload = {
        amount: val.amount,
        currencyCode: val.currency,
        currencySymbol: selectedCurrencyObj?.symbol || '₹',
        paymentMethod: val.paymentMethod || 'Bank transfer',
        transactionReference: val.referenceNumber || undefined,
        notes: 'Payment recorded via Admin Payout Workspace'
      };

      if (this.data?.payment?.id) {
        this.isSubmitting = true;
        this.partnerService.addPayment(this.data.payment.id, payload).subscribe({
          next: (updatedPayout) => {
            this.isSubmitting = false;
            this.dialogRef.close(updatedPayout || { ...val, currencySymbol: selectedCurrencyObj?.symbol || '₹' });
          },
          error: (err) => {
            this.isSubmitting = false;
            console.error('API call failed:', err);
            const errorMsg = err?.error?.message || err?.message || 'Failed to record payment.';
            this.notificationService.showErrorToast(errorMsg, 'Payment Failed');
          }
        });
      } else {
        this.dialogRef.close({ ...val, currencySymbol: selectedCurrencyObj?.symbol || '₹' });
      }
    }
  }
}
