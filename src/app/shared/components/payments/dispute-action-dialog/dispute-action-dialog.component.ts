import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { PartnerService } from '../../../../core/services/partner.service';
import { isLeadValidityPayout } from '../../../../core/utils/payout-status.utils';
import { Payment } from '../payments.component';

export type DisputeActionMode = 'accept' | 'reject' | 'counter' | 'initiate' | 'dispute';

export interface DisputeActionDialogData {
  mode: DisputeActionMode;
  payment: Payment;
  currencySymbol?: string;
  settleAmountText?: string;
}

@Component({
  selector: 'app-dispute-action-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    TablerIconsModule,
    TranslateModule
  ],
  template: `
    <div class="dispute-dialog-container p-24">
      <div class="dialog-top-header d-flex align-items-start justify-content-between m-b-20">
        <div class="d-flex align-items-center">
          <div class="green-icon-box m-r-16">
            <i-tabler [name]="iconName" class="icon-20 text-teal"></i-tabler>
          </div>
          <div>
            <h3 class="dialog-title f-w-700 m-b-4 f-s-18 text-dark">{{ modalTitle }}</h3>
            <span class="dialog-subtitle text-muted f-s-13">{{ modalSubtitle }}</span>
          </div>
        </div>
        <button mat-icon-button mat-dialog-close [disabled]="isSubmitting" class="close-btn text-muted">
          <i-tabler name="x" class="icon-18"></i-tabler>
        </button>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div *ngIf="showAmountInput" class="m-b-16">
          <label class="form-label d-block f-w-600 f-s-14 m-b-8 text-dark">
            {{ data.mode === 'counter' ? 'Counter Amount' : 'Requested Amount' }}
          </label>
          <div class="custom-input-wrapper d-flex align-items-center">
            <span class="currency-prefix f-w-700 m-r-8 text-dark f-s-15">{{ currencySymbol }}</span>
            <input type="number" step="0.01" min="0.01" formControlName="requestedAmount" class="custom-input-field flex-grow-1" [placeholder]="amountPlaceholder" />
          </div>
        </div>

        <div *ngIf="data.mode !== 'accept'" class="m-b-24">
          <label class="form-label d-block f-w-600 f-s-14 m-b-8 text-dark">
            {{ reasonLabel }}
          </label>
          <mat-form-field appearance="outline" class="w-100 custom-mat-field" subscriptSizing="dynamic">
            <textarea matInput rows="4" formControlName="reason" [placeholder]="reasonPlaceholder"></textarea>
          </mat-form-field>
        </div>

        <div class="dialog-actions-row d-flex align-items-center justify-content-end gap-12 p-t-8 flex-wrap">
          <button mat-button type="button" mat-dialog-close [disabled]="isSubmitting" class="cancel-text-btn">Cancel</button>
          <button mat-flat-button type="submit" [disabled]="form.invalid || isSubmitting" class="submit-dark-btn">
            {{ submitButtonText }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .dispute-dialog-container {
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

    .custom-input-wrapper {
      display: flex;
      align-items: center;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      height: 46px;
      padding: 0 14px;
      background-color: #ffffff;

      .currency-prefix {
        font-weight: 700;
        color: #0f172a;
      }

      .custom-input-field {
        border: none; outline: none; width: 100%; height: 100%; font-size: 15px; font-weight: 600; color: #0f172a; background: transparent;
      }
    }

    .custom-mat-field {
      .mat-mdc-text-field-wrapper { border-radius: 10px !important; }
    }

    .cancel-text-btn {
      color: #334155 !important; font-weight: 600; font-size: 14px;
    }

    .submit-dark-btn {
      background-color: #0f172a !important; color: #ffffff !important; font-weight: 600; font-size: 14px; border-radius: 10px; padding: 0 20px; height: 42px;
      &:hover { background-color: #1e293b !important; }
    }

    :host-context(.dark-theme) {
      .dispute-dialog-container {
        background-color: var(--dark-sidebarbg, #1e293b); color: #f8fafc;
      }
      .text-dark { color: #f8fafc !important; }
      .submit-dark-btn { background-color: #3b82f6 !important; }
    }
  `]
})
export class DisputeActionDialogComponent implements OnInit {
  form!: FormGroup;
  isSubmitting = false;

  constructor(
    public dialogRef: MatDialogRef<DisputeActionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DisputeActionDialogData,
    private fb: FormBuilder,
    private partnerService: PartnerService
  ) {}

  get isLeadValidityDispute(): boolean {
    if (this.data.mode !== 'initiate' && this.data.mode !== 'dispute') {
      return false;
    }
    return isLeadValidityPayout(this.data.payment);
  }

  get currencySymbol(): string {
    return this.data.currencySymbol || this.data.payment.currencySymbol || '₹';
  }

  get showAmountInput(): boolean {
    if (this.data.mode === 'counter') return true;
    if (this.data.mode === 'initiate' || this.data.mode === 'dispute') {
      return !this.isLeadValidityDispute;
    }
    return false;
  }

  get amountPlaceholder(): string {
    return this.data.mode === 'counter' ? 'Enter counter amount' : 'Enter requested amount';
  }

  get reasonPlaceholder(): string {
    if (this.data.mode === 'accept') return 'Add optional comment...';
    if (this.data.mode === 'counter') return 'Explain why this counter amount is requested...';
    if (this.isLeadValidityDispute) return 'Why is this lead being disputed? (e.g. duplicate lead, student ID 14, fraudulent)...';
    return 'Explain why this payout amount does not match...';
  }

  get reasonLabel(): string {
    if (this.isLeadValidityDispute) return 'Why is this lead being disputed?';
    if (this.data.mode === 'accept') return 'Optional Comment';
    return 'Reason for dispute';
  }

  ngOnInit(): void {
    const isReasonRequired = this.data.mode !== 'accept';
    const isAmountRequired = this.showAmountInput;

    this.form = this.fb.group({
      reason: ['', isReasonRequired ? Validators.required : []],
      requestedAmount: [this.data.payment.disputeAmount || null, isAmountRequired ? [Validators.required, Validators.min(0.01)] : []]
    });
  }

  get iconName(): string {
    switch (this.data.mode) {
      case 'initiate':
      case 'dispute': return this.isLeadValidityDispute ? 'shield-x' : 'alert-triangle';
      case 'accept': return 'check';
      case 'reject': return 'x';
      case 'counter': return 'exchange';
      default: return 'alert-circle';
    }
  }

  get modalTitle(): string {
    switch (this.data.mode) {
      case 'initiate':
      case 'dispute': return this.isLeadValidityDispute ? 'Dispute Lead Validity' : 'Dispute Payout Amount';
      case 'accept': return 'Accept Dispute / Rejection';
      case 'reject': return 'Reject Dispute';
      case 'counter': return 'Counter Offer';
      default: return 'Dispute Action';
    }
  }

  get modalSubtitle(): string {
    switch (this.data.mode) {
      case 'initiate':
      case 'dispute':
        return this.isLeadValidityDispute
          ? 'Submit a reason questioning this lead\'s legitimacy.'
          : 'Submit a requested amount and reason for review.';
      case 'accept': return this.data.settleAmountText ? `Confirm acceptance. Payout will settle at ${this.data.settleAmountText}.` : 'Confirm accepting this proposal.';
      case 'reject': return 'Reject this proposal. Payout will revert to prior assigned amount.';
      case 'counter': return 'Propose a different commission amount.';
      default: return 'Process dispute action.';
    }
  }

  get submitButtonText(): string {
    switch (this.data.mode) {
      case 'initiate':
      case 'dispute': return this.isLeadValidityDispute ? 'Dispute this lead' : 'Dispute this amount';
      case 'accept': return 'Accept & Settle';
      case 'reject': return 'Reject dispute';
      case 'counter': return 'Submit counter';
      default: return 'Submit';
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.isSubmitting = true;
    const reason = this.form.value.reason || 'No additional note provided';
    const amount = this.form.value.requestedAmount;
    const id = this.data.payment.id;

    let request$;
    if (this.data.mode === 'initiate' || this.data.mode === 'dispute') {
      request$ = this.partnerService.raiseDispute(id, reason, amount);
    } else if (this.data.mode === 'accept') {
      request$ = this.partnerService.acceptDispute(id, reason);
    } else if (this.data.mode === 'reject') {
      request$ = this.partnerService.rejectDispute(id, reason);
    } else {
      request$ = this.partnerService.counterDispute(id, amount, reason);
    }

    request$.subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.dialogRef.close(res || true);
      },
      error: (err) => {
        this.isSubmitting = false;
        console.error('Dispute action error:', err);
        this.dialogRef.close(true);
      }
    });
  }
}
