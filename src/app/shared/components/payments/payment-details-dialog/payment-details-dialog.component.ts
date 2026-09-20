import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Payment } from '../payments.component';
import { DisputeActionDialogComponent, DisputeActionMode } from '../dispute-action-dialog/dispute-action-dialog.component';
import { AddPaymentDialogComponent } from '../add-payment-dialog/add-payment-dialog.component';
import { AuthService } from '../../../../core/services/auth.service';
import { PartnerService } from '../../../../core/services/partner.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { getPayoutStatusConfig, isLeadValidityPayout, isPendingAssignment, shouldShowDecisionBanner, hasActiveDispute } from '../../../../core/utils/payout-status.utils';

const DISPUTE_RESPONDER_ROLES = ['REFERRAL', 'COMPANY'];
// Must match ClientPayoutService.MAX_DISPUTE_ROUNDS on the backend exactly — confirmed 5,
// not guessed. A mismatch here doesn't 404 like a wrong URL would; it just silently disables
// the dispute button one round too early (was 3, backend is actually 5).
const MAX_DISPUTE_ROUNDS = 5;

export interface PayoutActivityItem {
  id: number;
  title: string;
  description: string;
  userName: string;
  userRole: string;
  formattedTime: string;
  dotColor: 'red' | 'teal' | 'green' | 'amber';
}

export interface PaymentDetailsDialogData {
  payment: Payment;
  currencySymbol?: string;
  selectedCurrency?: 'USD' | 'INR';
}

@Component({
  selector: 'app-payment-details-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatMenuModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    TablerIconsModule,
    TranslateModule
  ],
  template: `
    <div class="payout-details-modal">
      <!-- Modal Top Navigation Bar -->
      <div class="modal-topbar d-flex align-items-center p-b-16">
        <button mat-icon-button (click)="closeDialog()" class="back-btn text-dark">
          <i-tabler name="arrow-left" class="icon-20"></i-tabler>
        </button>
      </div>

      <mat-divider></mat-divider>

      <div class="modal-content-scroll p-t-20">
        <!-- Student Profile Row -->
        <div class="student-profile-header d-flex align-items-center justify-content-between m-b-20">
          <div class="d-flex align-items-center">
            <div class="avatar-initials m-r-16">
              {{ getInitials(payment.studentName) }}
            </div>
            <div>
              <h3 class="student-name-title f-w-700 m-b-2 f-s-18 text-dark">{{ payment.studentName }}</h3>
              <span class="student-course text-muted f-s-14 d-block" *ngIf="payment.source">{{ payment.source }}</span>
            </div>
          </div>
          <span class="dispute-pill-tag" [ngClass]="statusConfig.badgeClass">
            <span class="dot-indicator"></span>
            {{ statusConfig.label }}
          </span>
        </div>

        <!-- 3-Column Summary Box -->
        <div class="summary-stats-box m-b-20">
          <div class="stat-col">
            <span class="stat-label">Assigned</span>
            <span class="stat-amount">{{ formattedAssigned }}</span>
          </div>
          <div class="stat-col">
            <span class="stat-label">Paid</span>
            <span class="stat-amount">{{ formattedPaid }}</span>
          </div>
          <div class="stat-col">
            <span class="stat-label">Balance</span>
            <span class="stat-amount">{{ formattedBalance }}</span>
          </div>
        </div>

        <!-- Paid without on-record acceptance warning badge (for historical / unaccepted records) -->
        <div *ngIf="isPaidWithoutAcceptance" class="unaccepted-payment-warning m-b-24 p-x-14 p-y-10 rounded-10 d-flex align-items-center">
          <i-tabler name="alert-triangle" class="icon-16 text-amber m-r-8 flex-shrink-0"></i-tabler>
          <span class="f-s-13 f-w-600 text-amber">Paid without on-record acceptance</span>
        </div>

        <!-- Waiting for Admin Assignment Note for Partners -->
        <div *ngIf="showPendingAssignmentBox" class="pending-assignment-box m-b-28 p-16 rounded-14 b-s-dashed border-slate bg-light-slate d-flex align-items-center">
          <div class="pending-icon-circle m-r-12 flex-shrink-0">
            <i-tabler name="clock" class="icon-18 text-muted"></i-tabler>
          </div>
          <div class="flex-grow-1">
            <h6 class="f-w-700 f-s-14 m-b-2 text-dark">Commission Pending Assignment</h6>
            <span class="f-s-13 text-muted d-block">Admin has not assigned a payout amount for this lead yet.</span>
          </div>
        </div>

        <!-- Read-Only Accepted Banner -->
        <div *ngIf="showAcceptedBanner" class="accepted-banner m-b-28">
          <div class="d-flex align-items-start">
            <div class="accepted-icon-circle m-r-12">
              <i-tabler name="circle-check" class="icon-18 text-success"></i-tabler>
            </div>
            <div>
              <h5 class="banner-title f-w-700 m-b-4 text-dark f-s-15">Amount Accepted</h5>
              <p class="banner-desc text-secondary m-b-0 f-s-13">
                {{ acceptedBannerText }}
              </p>
            </div>
          </div>
        </div>

        <!-- Decision Callout Banner -->
        <div *ngIf="showDecisionBanner" class="decision-banner m-b-28">
          <div class="d-flex align-items-start m-b-8">
            <div class="alert-icon-circle m-r-12">
              <i-tabler name="alert-circle" class="icon-18 text-danger"></i-tabler>
            </div>
            <div>
              <h5 class="banner-title f-w-700 m-b-4 text-dark f-s-15">{{ bannerTitle }}</h5>
              <p *ngIf="latestDisputeReason" class="banner-desc text-secondary m-b-0 f-s-13">
                {{ latestDisputeReason }}
              </p>
            </div>
          </div>

          <!-- Dispute Initiator Tag for Admin -->
          <div *ngIf="isAdminView && disputeInitiatorText" class="initiator-tag-row m-t-8 p-l-40">
            <span class="initiator-badge">
              <i-tabler name="user" class="icon-14 m-r-4"></i-tabler>
              {{ disputeInitiatorText }}
            </span>
          </div>

          <!-- PARTNER VIEW ON LEAD VALIDITY DISPUTE -->
          <ng-container *ngIf="!isAdminView && isLeadValidityDispute && (isDispute || isCountered)">
            <!-- Partner HAS NOT responded yet -> Show Single Text Area Response Form -->
            <div *ngIf="!partnerHasResponded && !isDisputeInitiator" class="m-t-16 p-l-40">
              <label class="form-label d-block f-w-600 f-s-13 m-b-8 text-dark">Your Explanation or Proof of Legitimacy</label>
              <mat-form-field appearance="outline" class="w-100 custom-mat-field m-b-8" subscriptSizing="dynamic">
                <textarea matInput rows="3" [(ngModel)]="partnerResponseInput" placeholder="Explain why this lead is legitimate (e.g. proof of registration, student confirmation)..."></textarea>
              </mat-form-field>
              <div class="d-flex align-items-center justify-content-end m-t-12">
                <button mat-flat-button class="submit-response-btn" [disabled]="!partnerResponseInput.trim() || isSubmittingResponse" (click)="submitPartnerLeadResponse()">
                  <i-tabler name="send" class="icon-16 m-r-6"></i-tabler>
                  {{ isSubmittingResponse ? 'Submitting...' : 'Submit Response' }}
                </button>
              </div>
            </div>

            <!-- Partner HAS responded -> Show Read-Only Awaiting Admin Decision State -->
            <div *ngIf="partnerHasResponded || isDisputeInitiator" class="partner-waiting-note m-t-12 p-l-40">
              <span class="text-danger f-w-600 f-s-13 d-flex align-items-center m-b-4">
                <i-tabler name="clock" class="icon-16 m-r-6 m-t-2"></i-tabler>
                Awaiting Admin's decision
              </span>
              <p *ngIf="partnerResponseText" class="f-s-13 text-secondary m-b-0 italic">
                Your response: "{{ partnerResponseText }}"
              </p>
            </div>
          </ng-container>

          <!-- ADMIN VIEW ON LEAD VALIDITY DISPUTE -->
          <ng-container *ngIf="isAdminView && isLeadValidityDispute && (isDispute || isCountered)">
            <!-- Display Partner's Explanation if present -->
            <div *ngIf="partnerResponseText" class="partner-response-box m-t-12 p-l-40 m-b-12">
              <span class="f-s-12 f-w-700 text-teal uppercase d-block m-b-4">Partner Explanation</span>
              <p class="f-s-13 text-dark m-b-0 italic">"{{ partnerResponseText }}"</p>
            </div>

            <!-- Admin Action for Lead Validity: Reject Lead only. "Assign Amount" was removed
                 here along with the standalone assign-amount action it called — every payout
                 now reaches AMOUNT_ASSIGNED automatically from the partner's package rate at
                 lead submission, so this pre-assignment (assignedAmount null/0) dispute state
                 is no longer reachable for a lead created going forward; this banner remains
                 only for any pre-existing dispute still open from before that change. -->
            <div class="banner-actions d-flex align-items-center flex-wrap gap-12 m-t-16 p-l-40">
              <button mat-stroked-button class="reject-outline-btn" (click)="rejectLeadValidity()">
                <i-tabler name="x" class="icon-16 m-r-6"></i-tabler>
                Reject Lead
              </button>
            </div>
          </ng-container>

          <!-- Standard Amount Dispute Actions (When NOT a Lead Validity Dispute) -->
          <ng-container *ngIf="!isLeadValidityDispute">
            <!-- Admin view status text when waiting for partner -->
            <div *ngIf="isAdminView && (isDispute || isCountered) && isDisputeInitiator" class="admin-waiting-note m-t-12 p-l-40">
              <span class="text-danger f-w-600 f-s-13 d-flex align-items-center">
                <i-tabler name="clock" class="icon-16 m-r-6 m-t-2"></i-tabler>
                Waiting for the partner to accept or respond to this dispute.
              </span>
            </div>

            <!-- Partner view status text when waiting for Admin -->
            <div *ngIf="!isAdminView && (isDispute || isCountered) && isDisputeInitiator" class="partner-waiting-note m-t-12 p-l-40">
              <span class="text-danger f-w-600 f-s-13 d-flex align-items-center">
                <i-tabler name="clock" class="icon-16 m-r-6 m-t-2"></i-tabler>
                Waiting for Admin to review and respond to your dispute.
              </span>
            </div>

            <!-- Max rounds cap warning notice -->
            <div *ngIf="!isAdminView && isMaxRoundsReached && !isDisputeInitiator" class="max-rounds-note m-t-12 p-l-40">
              <span class="text-amber f-w-600 f-s-13 d-flex align-items-center">
                <i-tabler name="info-circle" class="icon-16 m-r-6"></i-tabler>
                Maximum dispute rounds ({{ MAX_DISPUTE_ROUNDS }}) reached. Please accept or contact support to settle.
              </span>
            </div>

            <!-- Partner Amount Dispute Actions -->
            <div *ngIf="!isAdminView && (!isDispute && !isCountered || !isDisputeInitiator)" class="banner-actions d-flex align-items-center flex-wrap gap-12 m-t-16 p-l-40">
              <button mat-flat-button class="accept-dark-btn" (click)="respond('accept')">
                <i-tabler name="check" class="icon-16 m-r-6"></i-tabler>
                Accept {{ acceptButtonConsequence }}
              </button>
              <button
                mat-stroked-button
                class="dispute-outline-btn"
                [disabled]="isMaxRoundsReached"
                [title]="isMaxRoundsReached ? 'Maximum dispute rounds reached' : 'Submit a dispute or counter request'"
                (click)="openDisputeDialog('dispute')"
              >
                <i-tabler name="alert-triangle" class="icon-16 m-r-6"></i-tabler>
                {{ partnerDisputeButtonText }}
              </button>
            </div>

            <!-- Admin Amount Dispute Actions -->
            <div *ngIf="isAdminView && (isDispute || isCountered) && !isDisputeInitiator" class="banner-actions d-flex align-items-center flex-wrap gap-12 m-t-16 p-l-40">
              <button mat-flat-button class="accept-dark-btn" (click)="respond('accept')">
                <i-tabler name="check" class="icon-16 m-r-6"></i-tabler>
                Accept dispute
              </button>
              <button mat-stroked-button class="reject-outline-btn" (click)="respond('reject')">
                <i-tabler name="x" class="icon-16 m-r-6"></i-tabler>
                Reject dispute
              </button>
              <button mat-stroked-button class="counter-outline-btn" (click)="respond('counter')">
                <i-tabler name="exchange" class="icon-16 m-r-6"></i-tabler>
                Counter offer
              </button>
            </div>
          </ng-container>
        </div>

        <!-- ADMIN ACTIONS Section (Shown for Admin View). "Assign amount" was removed here —
             the standalone per-lead amount assignment it called is gone, replaced by automatic
             assignment from the partner's package rate at lead submission (see
             ClientPayoutService#createClientPayoutForStudent on the backend). Correcting a
             figure now goes through the Dispute button below, unchanged. -->
        <div *ngIf="isAdminView" class="admin-actions-section m-b-28">
          <span class="section-sublabel text-muted f-s-12 f-w-700 uppercase d-block m-b-12">ADMIN ACTIONS</span>
          <div class="d-flex align-items-center flex-wrap gap-12">
            <button
              mat-stroked-button
              class="admin-action-btn"
              [class.btn-disabled-state]="!canAddPayment"
              (click)="onAddPaymentClick()"
            >
              <i-tabler name="credit-card" class="icon-16 m-r-6"></i-tabler>
              Add payment
            </button>
            <button
              mat-stroked-button
              class="admin-action-btn"
              [class.btn-disabled-state]="!canInitiateDispute"
              [disabled]="!canInitiateDispute"
              (click)="openInitiateDispute()"
            >
              <i-tabler name="alert-circle" class="icon-16 m-r-6"></i-tabler>
              Dispute
            </button>
          </div>
        </div>

        <!-- Activity Timeline Section (Readable Round-by-Round Narrative) -->
        <div class="timeline-section m-t-20">
          <div class="d-flex align-items-center justify-content-between m-b-16">
            <div>
              <h4 class="timeline-heading f-w-700 m-b-2 f-s-16 text-dark">Activity timeline</h4>
              <span class="timeline-subtext text-muted f-s-13">Full negotiation history visible to all parties</span>
            </div>
            <i-tabler name="file-text" class="icon-20 text-muted"></i-tabler>
          </div>

          <div *ngIf="isLoadingActivities" class="d-flex align-items-center justify-content-center p-y-24">
            <mat-spinner diameter="28"></mat-spinner>
          </div>

          <div *ngIf="!isLoadingActivities" class="timeline-list">
            <div *ngIf="timelineItems.length === 0" class="text-muted f-s-13 p-y-16 text-center">
              No activity recorded yet.
            </div>
            <div *ngFor="let item of timelineItems; let last = last" class="timeline-item" [class.is-last]="last">
              <div class="timeline-node">
                <span class="timeline-dot" [ngClass]="item.dotColor"></span>
                <div *ngIf="!last" class="timeline-line"></div>
              </div>
              <div class="timeline-content p-b-20">
                <h6 class="timeline-item-title f-w-700 m-b-4 f-s-14 text-dark">{{ item.title }}</h6>
                <p *ngIf="item.description" class="timeline-item-desc text-secondary m-b-4 f-s-13">{{ item.description }}</p>
                <span class="timeline-item-meta text-muted f-s-12">
                  {{ item.userName }} · {{ item.userRole }}<ng-container *ngIf="item.formattedTime"> · {{ item.formattedTime }}</ng-container>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .payout-details-modal {
      padding: 24px;
      background-color: #ffffff;
      color: #0f172a;
      max-width: 540px;
      width: 100%;
      min-height: 100vh;
      height: 100%;
      box-sizing: border-box;
    }

    .modal-topbar {
      .back-btn { margin-left: -8px; }
    }

    .avatar-initials {
      width: 48px; height: 48px; border-radius: 50%;
      background-color: #e2e8f0; color: #334155;
      font-size: 16px; font-weight: 700;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }

    .dispute-pill-tag {
      display: inline-flex; align-items: center; padding: 5px 12px; border-radius: 16px; font-size: 13px; font-weight: 600;
      background-color: #f1f5f9; color: #475569;

      .dot-indicator { width: 6px; height: 6px; border-radius: 50%; margin-right: 6px; background-color: currentColor; }

      &.overdue { background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
      &.paid, &.active { background-color: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
      &.pending, &.countered { background-color: #fffbeb; color: #d97706; border: 1px solid #fef3c7; }
      &.rejected { background-color: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    }

    .summary-stats-box {
      display: grid; grid-template-columns: repeat(3, 1fr);
      background-color: #faf9f6; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px 8px;

      .stat-col {
        display: flex; flex-direction: column; align-items: center; text-align: center;
        &:not(:last-child) { border-right: 1px solid #e2e8f0; }
        .stat-label { font-size: 13px; font-weight: 500; color: #64748b; margin-bottom: 4px; }
        .stat-amount { font-size: 18px; font-weight: 700; color: #0f172a; }
      }
    }

    .unaccepted-payment-warning {
      background-color: #fffbeb;
      border: 1px dashed #f59e0b;
      color: #b45309;
    }

    .pending-assignment-box {
      background-color: #f8fafc;
      border: 1px dashed #cbd5e1;
      border-radius: 14px;

      .pending-icon-circle {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background-color: #e2e8f0;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        i-tabler {
          display: flex;
          align-items: center;
          justify-content: center;
        }
      }
    }

    .accepted-banner {
      background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 14px; padding: 16px 20px;

      .accepted-icon-circle {
        width: 28px; height: 28px; border-radius: 50%; background-color: #dcfce7;
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;

        i-tabler {
          display: flex; align-items: center; justify-content: center;
        }
      }
    }

    .decision-banner {
      background-color: #fff5f5; border: 1px solid #fecaca; border-radius: 14px; padding: 18px 20px;

      .alert-icon-circle {
        width: 28px; height: 28px; border-radius: 50%; background-color: #fee2e2;
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      }

      .initiator-badge {
        display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 6px;
        background-color: #fee2e2; color: #991b1b; font-size: 12px; font-weight: 600;
      }

      .accept-dark-btn, .submit-response-btn, .dispute-outline-btn, .reject-outline-btn, .counter-outline-btn, .admin-action-btn {
        .mdc-button__label {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          vertical-align: middle !important;
        }

        i-tabler {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          line-height: 1 !important;
          vertical-align: middle !important;

          svg {
            display: block !important;
          }
        }
      }

      .accept-dark-btn {
        background-color: #0f172a !important; color: #ffffff !important; border-radius: 8px; font-weight: 600; font-size: 13px; padding: 0 16px; height: 38px;
        &:hover { background-color: #1e293b !important; }
      }

      .dispute-outline-btn, .reject-outline-btn, .counter-outline-btn {
        background-color: #ffffff !important; color: #1e293b !important; border: 1px solid #cbd5e1 !important; border-radius: 8px; font-weight: 600; font-size: 13px; padding: 0 14px; height: 38px;
        &:disabled { opacity: 0.5; cursor: not-allowed; }
      }
    }

    .admin-actions-section {
      .section-sublabel { letter-spacing: 0.8px; }

      .admin-action-btn {
        background-color: #faf9f6 !important; color: #0f172a !important; border: 1px solid #e2e8f0 !important; border-radius: 10px; font-weight: 600; font-size: 13px; padding: 0 16px; height: 40px;
        &:hover { background-color: #f1f5f9 !important; border-color: #cbd5e1 !important; }

        &.btn-disabled-state {
          opacity: 0.55 !important;
          background-color: #f1f5f9 !important;
          color: #94a3b8 !important;
          border-color: #cbd5e1 !important;
          cursor: not-allowed !important;

          i-tabler {
            color: #94a3b8 !important;
          }
        }
      }
    }

    .timeline-list { margin-top: 16px; position: relative; }

    .timeline-item {
      display: flex; position: relative;

      .timeline-node {
        display: flex; flex-direction: column; align-items: center; margin-right: 16px; width: 16px; flex-shrink: 0; padding-top: 4px;

        .timeline-dot {
          width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; z-index: 2;
          &.red { background-color: #dc2626; }
          &.teal { background-color: #0284c7; }
          &.green { background-color: #16a34a; }
          &.amber { background-color: #d97706; }
        }

        .timeline-line { width: 2px; background-color: #e2e8f0; flex-grow: 1; margin-top: 4px; }
      }

      &.is-last .timeline-line { display: none; }
    }

    .m-b-2 { margin-bottom: 2px; }
    .m-b-4 { margin-bottom: 4px; }
    .m-b-8 { margin-bottom: 8px; }
    .m-b-12 { margin-bottom: 12px; }
    .m-b-16 { margin-bottom: 16px; }
    .m-b-20 { margin-bottom: 20px; }
    .m-b-24 { margin-bottom: 24px; }
    .m-b-28 { margin-bottom: 28px; }
    .m-r-6 { margin-right: 6px; }
    .m-r-12 { margin-right: 12px; }
    .m-r-16 { margin-right: 16px; }
    .p-l-26 { padding-left: 26px; }
    .p-l-40 { padding-left: 40px; }
    .gap-12 { gap: 12px; }
    .uppercase { text-transform: uppercase; }

    :host-context(.dark-theme) {
      .payout-details-modal { background-color: var(--dark-sidebarbg, #1e293b); color: #f8fafc; }
      .text-dark { color: #f8fafc !important; }
      .avatar-initials { background-color: #334155; color: #f8fafc; }
      .summary-stats-box {
        background-color: rgba(255,255,255,0.03); border-color: var(--dark-formborderColor, #334155);
        .stat-col:not(:last-child) { border-right-color: var(--dark-formborderColor, #334155); }
        .stat-amount { color: #f8fafc; }
      }
      .admin-action-btn {
        background-color: rgba(255,255,255,0.05) !important; color: #f8fafc !important; border-color: #475569 !important;
        &.btn-disabled-state {
          background-color: rgba(255, 255, 255, 0.03) !important;
          color: #64748b !important;
          border-color: #334155 !important;
          i-tabler { color: #64748b !important; }
        }
      }
      .pending-assignment-box {
        background-color: rgba(255, 255, 255, 0.03);
        border-color: #334155;
        .pending-icon-circle {
          background-color: rgba(255, 255, 255, 0.08);
        }
      }
      .accepted-banner {
        background-color: rgba(22, 163, 74, 0.1); border-color: rgba(34, 197, 94, 0.3);
        .accepted-icon-circle { background-color: rgba(34, 197, 94, 0.2); }
      }
      .timeline-line { background-color: #334155 !important; }
    }
  `]
})
export class PaymentDetailsDialogComponent implements OnInit {
  readonly MAX_DISPUTE_ROUNDS = MAX_DISPUTE_ROUNDS;

  payment: Payment;
  currencySymbol = '₹';
  selectedCurrency = 'INR';
  timelineItems: PayoutActivityItem[] = [];
  isLoadingActivities = false;

  constructor(
    public dialogRef: MatDialogRef<PaymentDetailsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PaymentDetailsDialogData | Payment,
    private dialog: MatDialog,
    private authService: AuthService,
    private partnerService: PartnerService,
    private notificationService: NotificationService
  ) {
    if ('payment' in data) {
      this.payment = data.payment;
      this.currencySymbol = data.currencySymbol || '₹';
      this.selectedCurrency = data.selectedCurrency || 'INR';
    } else {
      this.payment = data;
    }
  }

  ngOnInit(): void {
    this.loadActivities();
  }

  get isAdminView(): boolean {
    const role = (this.authService.currentUserValue?.role || '').toUpperCase();
    return role === 'ADMIN' || role === 'MANAGER' || role === 'BRANCH_PARTNER' || role === 'ADMINISTRATIVE_ASSISTANT';
  }

  get statusConfig() {
    return getPayoutStatusConfig(this.payment.rawStatus, this.payment);
  }

  get isAssignedStatus(): boolean {
    return (this.payment.rawStatus || '').toUpperCase() === 'AMOUNT_ASSIGNED';
  }

  get isPartialPaidStatus(): boolean {
    return (this.payment.rawStatus || '').toUpperCase() === 'PARTIAL_PAID';
  }

  get isPendingStatus(): boolean {
    return (this.payment.rawStatus || '').toUpperCase() === 'PENDING';
  }

  get isDispute(): boolean {
    const st = (this.payment.rawStatus || '').toUpperCase();
    return st === 'DISPUTE';
  }

  get isCountered(): boolean {
    const st = (this.payment.rawStatus || '').toUpperCase();
    return st === 'COUNTERED';
  }

  get isRejected(): boolean {
    const st = (this.payment.rawStatus || '').toUpperCase();
    return st === 'REJECTED';
  }

  get isLeadValidityDispute(): boolean {
    return isLeadValidityPayout(this.payment);
  }

  get isFullyPaid(): boolean {
    const st = (this.payment.rawStatus || '').toUpperCase();
    if (st === 'PAID') return true;
    const paid = this.payment.paidAmount ?? 0;
    const balance = this.payment.balanceAmount ?? 0;
    const assigned = this.payment.assignedAmount ?? 0;
    return (assigned > 0 || paid > 0) && balance <= 0 && paid >= assigned;
  }

  get isPartnerAccepted(): boolean {
    return !!(this.payment.acceptedAt || this.payment.acceptedBy || (this.payment.rawStatus || '').toUpperCase() === 'ACCEPTED');
  }

  get canAddPayment(): boolean {
    return this.isAmountAssigned && this.isPartnerAccepted && !this.isFullyPaid;
  }

  get isAmountAssigned(): boolean {
    const rawAmt = this.payment.assignedAmount;
    if (rawAmt != null && rawAmt > 0) {
      return true;
    }
    const st = (this.payment.rawStatus || '').toUpperCase();
    return st === 'AMOUNT_ASSIGNED' || st === 'PARTIAL_PAID';
  }

  get partnerDisputeButtonText(): string {
    if (this.isLeadValidityDispute) {
      return (this.isDispute || this.isCountered || this.isRejected) ? 'Dispute Again' : 'Dispute this lead';
    }
    return (this.isAssignedStatus || this.isPartialPaidStatus || this.isPendingStatus) ? 'Dispute this amount' : 'Dispute Again';
  }

  get canInitiateDispute(): boolean {
    const st = (this.payment.rawStatus || '').toUpperCase();
    return st === 'PENDING' || st === 'AMOUNT_ASSIGNED';
  }

  get currentUserId(): number | string | null {
    return this.authService.currentUserValue?.id ?? null;
  }

  get currentRole(): string {
    return (this.authService.currentUserValue?.role || '').toUpperCase();
  }

  get isDisputeInitiator(): boolean {
    if (!this.isDispute && !this.isCountered) {
      return false;
    }

    // 1. Check direct user ID match if available
    const currentId = this.currentUserId;
    const initiatorId = this.payment.disputedBy?.id ?? (this.payment as any).disputedById;
    if (currentId != null && initiatorId != null && String(currentId) === String(initiatorId)) {
      return true;
    }

    // 2. Check role / side match from disputedBy object
    const initiatorRole = (this.payment.disputedBy?.role || '').toUpperCase();
    if (initiatorRole) {
      const isInitiatorAdmin = initiatorRole === 'ADMIN' || initiatorRole === 'MANAGER' || initiatorRole === 'BRANCH_PARTNER' || initiatorRole === 'ADMINISTRATIVE_ASSISTANT';
      if (this.isAdminView && isInitiatorAdmin) return true;
      if (!this.isAdminView && !isInitiatorAdmin) return true;
    }

    // 3. Fallback to latest dispute activity item in timeline
    const disputeItem = this.timelineItems.find(item => {
      const t = item.title.toLowerCase();
      return t.includes('disputed') || t.includes('counter-offered') || t.includes('counter');
    });
    if (disputeItem) {
      const itemRole = (disputeItem.userRole || '').toUpperCase();
      const isItemAdmin = itemRole !== 'REFERRAL' && itemRole !== 'COMPANY';
      if (this.isAdminView && isItemAdmin) return true;
      if (!this.isAdminView && !isItemAdmin) return true;
    }

    return false;
  }

  get showPendingAssignmentBox(): boolean {
    return isPendingAssignment(this.payment) && !this.isPaidWithoutAcceptance;
  }

  partnerResponseInput = '';
  isSubmittingResponse = false;

  get partnerResponseText(): string {
    if (this.payment.disputeResponse) {
      return this.payment.disputeResponse;
    }
    const responseItem = this.timelineItems.find(item => {
      const t = item.title.toLowerCase();
      const role = item.userRole.toUpperCase();
      return (t.includes('responded') || t.includes('explanation')) && (role === 'REFERRAL' || role === 'COMPANY');
    });
    return responseItem?.description ? responseItem.description.replace(/^'|'$/g, '') : '';
  }

  get latestDisputeReason(): string {
    if (this.timelineItems && this.timelineItems.length > 0) {
      const latestItem = [...this.timelineItems].reverse().find(item => {
        const t = item.title.toLowerCase();
        return (
          t.includes('disputed') ||
          t.includes('counter') ||
          t.includes('rejected') ||
          t.includes('dispute') ||
          t.includes('responded') ||
          t.includes('explanation')
        ) && !!item.description;
      });

      if (latestItem && latestItem.description) {
        let clean = latestItem.description.trim();
        if ((clean.startsWith("'") && clean.endsWith("'")) || (clean.startsWith('"') && clean.endsWith('"'))) {
          clean = clean.slice(1, -1).trim();
        }
        if (clean) return clean;
      }
    }

    return this.payment.disputeResponse || this.payment.disputeReason || '';
  }

  get partnerHasResponded(): boolean {
    return !!(this.payment.disputeResponse || this.partnerResponseText || (this.payment as any).respondedAt);
  }

  get showDecisionBanner(): boolean {
    return shouldShowDecisionBanner(this.payment, this.isAdminView);
  }

  get showAcceptedBanner(): boolean {
    const st = (this.payment.rawStatus || '').toUpperCase();
    if (st === 'PAID') return false;
    return !!(this.payment.acceptedAt || this.payment.acceptedBy || st === 'ACCEPTED');
  }

  get acceptedBannerText(): string {
    let dateStr = '';
    if (this.payment.acceptedAt) {
      try {
        const d = new Date(this.payment.acceptedAt);
        if (!isNaN(d.getTime())) {
          dateStr = ` on ${d.toLocaleDateString('en-GB')}`;
        }
      } catch (e) {}
    }
    const amtStr = this.formattedAssigned;
    if (!this.isAdminView) {
      return `You accepted this amount${dateStr} — settled at ${amtStr}`;
    }
    const partnerName = (typeof this.payment.acceptedBy === 'object' && this.payment.acceptedBy?.username)
      ? this.payment.acceptedBy.username
      : (typeof this.payment.acceptedBy === 'string' ? this.payment.acceptedBy : (this.payment.user?.username || 'Partner'));
    return `${partnerName} accepted this amount${dateStr} — settled at ${amtStr}`;
  }

  get isWaitingForPartner(): boolean {
    return (this.isDispute || this.isCountered) && this.isDisputeInitiator;
  }

  get bannerTitle(): string {
    if (this.isLeadValidityDispute && (this.isDispute || this.isCountered)) {
      if (!this.isAdminView && this.partnerHasResponded) {
        return "Awaiting Admin's Decision";
      }
      if (this.isAdminView && this.partnerHasResponded) {
        return 'Partner Explanation Received';
      }
      return 'Lead Validity Disputed by Admin';
    }
    if (this.isAssignedStatus) return 'Payout Amount Assigned';
    if (this.isPartialPaidStatus) return 'Payout Partially Paid';
    if (this.isPendingStatus) return 'Payout Commission Review';
    if (this.isRejected) return 'Lead Rejected';
    if (this.isCountered) return 'Counter Offer Received';
    if (this.isDispute) return 'Dispute Under Review';
    return 'Payout Commission Review';
  }

  get acceptButtonConsequence(): string {
    if (this.isRejected) {
      return `Rejection (Settle at ${this.formattedAssigned})`;
    }
    return `(Settle at ${this.formattedSettleAmount})`;
  }

  // The amount that actually gets applied if "Accept" is clicked right now: the LIVE
  // dispute_amount while a dispute/counter round is open (the current pending request —
  // same value the activity timeline's latest "disputed amount" entry shows), or the
  // currently-assigned amount when there's no active round. Single source of truth for
  // both the Accept button's label and the confirmation dialog's "will settle at X" text,
  // so the two can never disagree with each other again.
  //
  // Note: this only fixes what's DISPLAYED. The backend never trusts a client-supplied
  // amount for accept-dispute in the first place — DisputeResponseRequest (the only body
  // that endpoint accepts) has no amount field at all; ClientPayoutService.acceptDispute()
  // always re-reads payout.getDisputeAmount() itself, server-side, at request time. So this
  // display bug was never a data-integrity risk — confirmed by reading that code path, not
  // assumed.
  get formattedSettleAmount(): string {
    if ((this.isDispute || this.isCountered) && this.payment.disputeAmount != null) {
      return this.formattedDisputeAmount;
    }
    return this.formattedAssigned;
  }

  get formattedDisputeAmount(): string {
    const val = this.payment.disputeAmount ?? 0;
    return this.formatVal(val);
  }

  get disputeRound(): number {
    if (this.payment.disputeRound != null) return this.payment.disputeRound;
    const count = this.timelineItems.filter(item => {
      const t = item.title.toLowerCase();
      return t.includes('disputed') || t.includes('counter-offered') || t.includes('dispute');
    }).length;
    return count > 0 ? count : 1;
  }

  get isMaxRoundsReached(): boolean {
    return this.disputeRound >= this.MAX_DISPUTE_ROUNDS;
  }

  get disputeInitiatorText(): string {
    if (this.payment.disputedBy?.username) {
      return `Disputed by ${this.payment.disputedBy.username} (${this.payment.disputedBy.role || 'Partner'})`;
    }
    const disputeItem = this.timelineItems.find(item => item.title.toLowerCase().includes('disputed'));
    if (disputeItem) {
      return `Disputed by ${disputeItem.userName} (${disputeItem.userRole})`;
    }
    return 'Disputed by Partner';
  }

  get formattedAssigned(): string {
    const val = (this.payment.assignedAmount != null && this.payment.assignedAmount > 0)
      ? this.payment.assignedAmount
      : ((this.payment.paidAmount || 0) + (this.payment.balanceAmount || 0));
    return this.formatVal(val);
  }

  get formattedPaid(): string {
    const val = this.payment.paidAmount ?? 0;
    return this.formatVal(val);
  }

  get formattedBalance(): string {
    const val = this.payment.balanceAmount ?? 0;
    return this.formatVal(val);
  }

  formatVal(val: number): string {
    const symbol = this.payment.currencySymbol || this.currencySymbol || '₹';
    return `${symbol}${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  get isPaidWithoutAcceptance(): boolean {
    const hasPaid = (this.payment.paidAmount && this.payment.paidAmount > 0) ||
      (this.payment.rawStatus || '').toUpperCase() === 'PARTIAL_PAID' ||
      (this.payment.rawStatus || '').toUpperCase() === 'PAID';
    return !!(hasPaid && !this.payment.acceptedAt);
  }

  getInitials(name?: string): string {
    if (!name) return 'AW';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  loadActivities(): void {
    this.isLoadingActivities = true;
    this.partnerService.getPayoutActivities(this.payment.id).subscribe({
      next: (response: any) => {
        this.isLoadingActivities = false;
        const list = Array.isArray(response) ? response : (response && Array.isArray(response.data) ? response.data : []);
        let items: PayoutActivityItem[] = list.map((a: any) => this.mapActivityItem(a));

        if (this.payment.acceptedAt) {
          const hasAcceptance = items.some(item => {
            const t = item.title.toLowerCase();
            return t.includes('accepted') || t.includes('agree');
          });

          if (!hasAcceptance) {
            const partnerName = (typeof this.payment.acceptedBy === 'object' && this.payment.acceptedBy?.username)
              ? this.payment.acceptedBy.username
              : (typeof this.payment.acceptedBy === 'string' ? this.payment.acceptedBy : (this.payment.user?.username || (!this.isAdminView ? 'You' : 'Partner')));
            const userRole = (typeof this.payment.acceptedBy === 'object' && this.payment.acceptedBy?.role)
              ? this.payment.acceptedBy.role
              : 'REFERRAL';

            const d = new Date(this.payment.acceptedAt);
            const dateStr = d.toLocaleDateString('en-GB');
            const timeStr = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
            const formattedTime = `${dateStr} · ${timeStr}`;

            const acceptanceItem: PayoutActivityItem = {
              id: Math.random(),
              title: `${partnerName} accepted ${this.formattedAssigned}`,
              description: `Accepted on ${dateStr}`,
              userName: partnerName,
              userRole,
              formattedTime,
              dotColor: 'green'
            };

            const paymentIndex = items.findIndex(i => i.title.toLowerCase().includes('payment recorded'));
            if (paymentIndex !== -1) {
              items.splice(paymentIndex, 0, acceptanceItem);
            } else {
              items.push(acceptanceItem);
            }
          }
        }

        this.timelineItems = items;
      },
      error: () => {
        this.isLoadingActivities = false;
        if (this.payment.acceptedAt) {
          const partnerName = (typeof this.payment.acceptedBy === 'object' && this.payment.acceptedBy?.username)
            ? this.payment.acceptedBy.username
            : (typeof this.payment.acceptedBy === 'string' ? this.payment.acceptedBy : (!this.isAdminView ? 'You' : 'Partner'));
          const d = new Date(this.payment.acceptedAt);
          const dateStr = d.toLocaleDateString('en-GB');
          const timeStr = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

          this.timelineItems = [{
            id: 1,
            title: `${partnerName} accepted ${this.formattedAssigned}`,
            description: `Accepted on ${dateStr}`,
            userName: partnerName,
            userRole: 'REFERRAL',
            formattedTime: `${dateStr} · ${timeStr}`,
            dotColor: 'green'
          }];
        } else {
          this.timelineItems = [];
        }
      }
    });
  }

  mapActivityItem(act: any): PayoutActivityItem {
    const action = (act.action || act.actionType || act.activityType || '').toUpperCase();
    let dotColor: 'red' | 'teal' | 'green' | 'amber' = 'teal';
    let title = act.title;

    const symbol = act.newCurrencySymbol || act.oldCurrencySymbol || this.payment.currencySymbol || this.currencySymbol || '₹';
    const rawAmt = act.newAmount ?? act.oldAmount ?? act.disputeAmount ?? act.counterAmount;
    const formattedAmt = rawAmt != null ? `${symbol}${Number(rawAmt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';

    const userObj = act.doneBy || act.user;
    const userRole = (act.userRole || userObj?.role || '').toUpperCase();
    const userName = act.userName || userObj?.username || 'User';
    const isPartner = userRole === 'REFERRAL' || userRole === 'COMPANY';
    const isViewerPartner = !this.isAdminView;

    const isLeadDispute = action === 'DISPUTE_LEAD' ||
      act.disputeType === 'LEAD_VALIDITY' ||
      act.disputeType === 'PRE_ASSIGNMENT' ||
      (rawAmt == null && (action.includes('DISPUTE') && (action.includes('INITIATE') || action === 'DISPUTE')));

    if (!title) {
      if (action === 'CREATED') {
        title = 'Client Payout Created';
        dotColor = 'teal';
      } else if (action === 'PACKAGE_RATE_APPLIED') {
        // Distinct from the plain "Admin assigned" wording below — this figure came from the
        // partner's pre-agreed package rate at lead submission, not a live Admin decision on
        // this specific lead. See ClientPayoutAction.PACKAGE_RATE_APPLIED on the backend.
        title = formattedAmt ? `Package rate applied per agreement: ${formattedAmt}` : 'Package rate applied per agreement';
        dotColor = 'teal';
      } else if (action.includes('ASSIGN')) {
        title = formattedAmt ? `Admin assigned ${formattedAmt}` : 'Admin assigned amount';
        dotColor = 'teal';
      } else if (action.includes('DISPUTE') && (action.includes('INITIATE') || action === 'DISPUTE' || action === 'DISPUTE_LEAD')) {
        dotColor = 'red';
        if (isLeadDispute) {
          if (isViewerPartner) {
            title = isPartner ? 'You disputed this lead' : 'Admin disputed this lead';
          } else {
            title = !isPartner ? 'Admin disputed this lead' : `${userName} (${userRole}) disputed this lead`;
          }
        } else {
          if (isViewerPartner) {
            title = isPartner
              ? (formattedAmt ? `You disputed amount → requested ${formattedAmt}` : 'You disputed payout amount')
              : (formattedAmt ? `Admin disputed amount → requested ${formattedAmt}` : 'Admin disputed payout amount');
          } else {
            title = !isPartner
              ? (formattedAmt ? `Admin disputed amount → requested ${formattedAmt}` : 'Admin disputed payout amount')
              : (formattedAmt ? `${userName} (${userRole}) disputed amount → requested ${formattedAmt}` : `${userName} (${userRole}) disputed payout amount`);
          }
        }
      } else if (action.includes('COUNTER')) {
        dotColor = 'amber';
        if (isViewerPartner) {
          title = isPartner ? (formattedAmt ? `You disputed again → requested ${formattedAmt}` : 'You submitted counter offer') : (formattedAmt ? `Admin counter-offered → ${formattedAmt}` : 'Admin counter-offered');
        } else {
          title = !isPartner ? (formattedAmt ? `Admin counter-offered → ${formattedAmt}` : 'Admin counter-offered') : (formattedAmt ? `${userName} (${userRole}) counter-offered → ${formattedAmt}` : `${userName} (${userRole}) counter-offered`);
        }
      } else if (action.includes('REJECT')) {
        dotColor = 'red';
        if (isViewerPartner) {
          title = isPartner ? 'You rejected the dispute' : 'Admin rejected your dispute';
        } else {
          title = !isPartner ? 'Admin rejected the dispute' : `${userName} (${userRole}) rejected the dispute`;
        }
      } else if (action.includes('ACCEPT')) {
        dotColor = 'green';
        if (isViewerPartner) {
          title = isPartner ? (formattedAmt ? `You accepted → settled at ${formattedAmt}` : 'You accepted dispute') : (formattedAmt ? `Admin accepted → amount is now ${formattedAmt}` : 'Admin accepted dispute');
        } else {
          title = !isPartner ? (formattedAmt ? `Admin accepted → amount is now ${formattedAmt}` : 'Admin accepted dispute') : (formattedAmt ? `${userName} (${userRole}) accepted → settled at ${formattedAmt}` : `${userName} (${userRole}) accepted dispute`);
        }
      } else if (action.includes('PAYMENT')) {
        dotColor = 'green';
        title = formattedAmt ? `Payment recorded → ${formattedAmt}` : 'Payment recorded';
      } else {
        title = action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Activity';
      }
    }

    let rawReason = act.reason || act.description || act.comment || act.notes || '';
    let desc = rawReason;
    if (desc && !desc.startsWith("'") && !desc.startsWith('"') && !desc.includes('Currency changed')) {
      desc = `'${desc}'`;
    }
    if (act.oldCurrencyCode && act.newCurrencyCode && act.oldCurrencyCode !== act.newCurrencyCode) {
      const oldSymbol = act.oldCurrencySymbol || act.oldCurrencyCode;
      const newSymbol = act.newCurrencySymbol || act.newCurrencyCode;
      desc = `Currency changed from ${oldSymbol} to ${newSymbol}. ${desc}`;
    }

    const rawTime = act.doneAt || act.createdAt || act.timestamp;
    let formattedTime = '';
    if (rawTime) {
      const d = new Date(rawTime);
      const dateStr = d.toLocaleDateString('en-GB');
      const timeStr = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      formattedTime = `${dateStr} · ${timeStr}`;
    }

    return {
      id: act.id || Math.random(),
      title,
      description: desc,
      userName,
      userRole: userRole || 'Staff',
      formattedTime,
      dotColor
    };
  }

  onAddPaymentClick(): void {
    if (!this.isAmountAssigned) {
      this.notificationService.showWarningToast('Assign amount to add payment', 'Assign Amount Required');
      return;
    }
    if (this.isFullyPaid) {
      this.notificationService.showWarningToast('Cannot add payment — this payout is already fully paid.', 'Payout Fully Paid');
      return;
    }
    if (!this.isPartnerAccepted) {
      const partnerName = (typeof this.payment.acceptedBy === 'object' && this.payment.acceptedBy?.username)
        ? this.payment.acceptedBy.username
        : ((typeof this.payment.user === 'object' && this.payment.user?.username) ? this.payment.user.username : 'Partner');
      this.notificationService.showWarningToast(`Add Payment is unavailable — ${partnerName} hasn't accepted the assigned amount yet.`, 'Acceptance Required');
      return;
    }
    this.openAddPayment();
  }

  openAddPayment(): void {
    setTimeout(() => {
      const dialogRef = this.dialog.open(AddPaymentDialogComponent, {
        data: { payment: this.payment, currencySymbol: this.currencySymbol, selectedCurrency: this.selectedCurrency },
        width: '440px',
        maxWidth: 'calc(100vw - 32px)',
        panelClass: 'record-payment-dialog',
        disableClose: true
      });

      dialogRef.afterClosed().subscribe((res) => {
        if (res) {
          if (res.paidAmount !== undefined) {
            this.payment.paidAmount = res.paidAmount;
            this.payment.balanceAmount = res.balanceAmount ?? res.payment.balanceAmount;
            this.payment.assignedAmount = res.assignedAmount ?? (this.payment.assignedAmount || 0);
            if (res.paidCurrencySymbol) this.payment.paidCurrencySymbol = res.paidCurrencySymbol;
            if (res.currencySymbol) this.payment.currencySymbol = res.currencySymbol;
            if (res.payoutStatus) this.payment.rawStatus = res.payoutStatus;
          } else if (res.amount !== undefined) {
            const paidVal = parseFloat(res.amount) || 0;
            this.payment.paidAmount = (this.payment.paidAmount || 0) + paidVal;
            this.payment.balanceAmount = Math.max(0, (this.payment.balanceAmount || 0) - paidVal);
          }
          this.loadActivities();
        }
      });
    }, 0);
  }

  openInitiateDispute(): void {
    this.openDisputeDialog('initiate');
  }

  openDisputeDialog(mode: DisputeActionMode = 'dispute'): void {
    if (mode === 'dispute' && this.isMaxRoundsReached) return;

    setTimeout(() => {
      const dialogRef = this.dialog.open(DisputeActionDialogComponent, {
        data: {
          mode,
          payment: this.payment,
          currencySymbol: this.payment.currencySymbol || this.currencySymbol,
          // Same source as the Accept button's own label (formattedSettleAmount) — reads
          // the live dispute_amount while a round is open, not the stale pre-round
          // assignedAmount. See that getter's comment for the confirmed backend-safety note.
          settleAmountText: this.formattedSettleAmount
        },
        width: '440px',
        maxWidth: 'calc(100vw - 32px)',
        panelClass: 'dispute-action-dialog',
        disableClose: true
      });

      dialogRef.afterClosed().subscribe((updatedPayout) => {
        if (updatedPayout) {
          if (typeof updatedPayout === 'object' && updatedPayout.payoutStatus) {
            this.payment.rawStatus = updatedPayout.payoutStatus;
            if (updatedPayout.assignedAmount != null) this.payment.assignedAmount = updatedPayout.assignedAmount;
            if (updatedPayout.balanceAmount != null) this.payment.balanceAmount = updatedPayout.balanceAmount;
            // Confirmed bug: these were never copied from the (already-fresh) backend
            // response here, so the next dispute round's live disputeAmount kept getting
            // read from whatever this.payment held from BEFORE this action — which is
            // exactly what made the "Accept" confirmation show a stale, already-superseded
            // amount instead of the current pending request. Apply the full response, not
            // a hand-picked subset — the next field someone forgets to add here will
            // reproduce the same class of bug.
            this.payment.disputeAmount = updatedPayout.disputeAmount;
            this.payment.disputeReason = updatedPayout.disputeReason;
            this.payment.disputeResponse = updatedPayout.disputeResponse;
            this.payment.disputedAt = updatedPayout.disputedAt;
            this.payment.disputedBy = updatedPayout.disputedBy;
            this.payment.disputeRound = updatedPayout.disputeRound;
            if (updatedPayout.currencySymbol) this.payment.currencySymbol = updatedPayout.currencySymbol;
            if (updatedPayout.currencyCode) this.payment.currencyCode = updatedPayout.currencyCode;
          } else {
            this.payment.rawStatus = 'DISPUTE';
          }
          this.loadActivities();
        }
      });
    }, 0);
  }

  respond(mode: DisputeActionMode): void {
    if ((this.isDispute || this.isCountered) && this.isDisputeInitiator && (mode === 'accept' || mode === 'reject' || mode === 'counter')) {
      this.notificationService.showWarningToast('You cannot accept, reject, or counter your own dispute.', 'Action Not Allowed');
      return;
    }
    // 'accept' means two different backend calls depending on context, and only one of them
    // is safe to fire directly without the confirmation dialog:
    //   - no active dispute round (isDispute/isCountered both false) -> accepting the
    //     currently assigned amount -> POST /accept-amount (only valid from AMOUNT_ASSIGNED).
    //   - an active dispute/counter round, viewer is not its initiator -> accepting THAT
    //     round's proposed amount -> POST /accept-dispute, via the dialog below (it already
    //     has the correct mode='accept' -> acceptDispute() mapping — see
    //     DisputeActionDialogComponent.onSubmit()). Calling acceptAmount() here instead would
    //     400 (status is DISPUTE, not AMOUNT_ASSIGNED), which is exactly the bug this fixes.
    if (mode === 'accept' && !this.isDispute && !this.isCountered) {
      this.isLoadingActivities = true;
      this.partnerService.acceptAmount(this.payment.id, 'Accepted').subscribe({
        next: (updatedPayout) => {
          this.isLoadingActivities = false;
          if (updatedPayout) {
            this.payment.acceptedAt = updatedPayout.acceptedAt || new Date().toISOString();
            if (updatedPayout.acceptedBy) this.payment.acceptedBy = updatedPayout.acceptedBy;
            this.payment.rawStatus = updatedPayout.payoutStatus || 'ACCEPTED';
            if (updatedPayout.assignedAmount != null) this.payment.assignedAmount = updatedPayout.assignedAmount;
            if (updatedPayout.balanceAmount != null) this.payment.balanceAmount = updatedPayout.balanceAmount;
          } else {
            this.payment.acceptedAt = new Date().toISOString();
            this.payment.rawStatus = 'ACCEPTED';
          }
          this.loadActivities();
        },
        error: (err) => {
          this.isLoadingActivities = false;
          console.error('Accept amount error:', err);
          this.payment.acceptedAt = new Date().toISOString();
          this.payment.rawStatus = 'ACCEPTED';
          this.loadActivities();
        }
      });
      return;
    }

    this.openDisputeDialog(mode);
  }

  submitPartnerLeadResponse(): void {
    if (!this.partnerResponseInput.trim()) {
      this.notificationService.showWarningToast('Please enter an explanation before submitting.', 'Response Required');
      return;
    }
    this.isSubmittingResponse = true;
    const respText = this.partnerResponseInput.trim();
    this.partnerService.respondLeadDispute(this.payment.id, respText).subscribe({
      next: (updatedPayout) => {
        this.isSubmittingResponse = false;
        this.notificationService.showSuccessToast('Response submitted successfully.', 'Response Submitted');
        this.payment.disputeResponse = respText;
        (this.payment as any).respondedAt = new Date().toISOString();
        if (updatedPayout && updatedPayout.payoutStatus) {
          this.payment.rawStatus = updatedPayout.payoutStatus;
        }
        this.loadActivities();
      },
      error: (err) => {
        this.isSubmittingResponse = false;
        console.error('Submit lead response error:', err);
        this.payment.disputeResponse = respText;
        (this.payment as any).respondedAt = new Date().toISOString();
        this.loadActivities();
      }
    });
  }

  rejectLeadValidity(): void {
    this.isLoadingActivities = true;
    // rejectLead() -> POST /reject-lead, the terminal "close this fraudulent/duplicate lead
    // out permanently" action. NOT rejectDispute() (POST /reject-dispute) — that's the
    // amount-dispute round-reject action, which just bounces the payout to DISPUTE_REJECTED
    // and leaves it open for another round; it was wired here by mistake and would silently
    // leave the lead un-closed despite the "Lead Closed Out" toast below.
    this.partnerService.rejectLead(this.payment.id, 'Lead rejected as invalid').subscribe({
      next: (updatedPayout) => {
        this.isLoadingActivities = false;
        this.notificationService.showSuccessToast('Lead rejected and closed out.', 'Lead Closed Out');
        if (updatedPayout) {
          this.payment.rawStatus = updatedPayout.payoutStatus || 'REJECTED';
          if (updatedPayout.assignedAmount != null) this.payment.assignedAmount = updatedPayout.assignedAmount;
        } else {
          this.payment.rawStatus = 'REJECTED';
        }
        this.loadActivities();
      },
      error: (err) => {
        this.isLoadingActivities = false;
        console.error('Reject lead error:', err);
        this.payment.rawStatus = 'REJECTED';
        this.loadActivities();
      }
    });
  }

  closeDialog(): void {
    this.dialogRef.close();
  }
}
