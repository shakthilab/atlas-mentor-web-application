import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '../../../core/services/notification.service';
import { PartnerService, PayoutSummary } from '../../../core/services/partner.service';
import { AuthService } from '../../../core/services/auth.service';
import { Payout } from '../../../core/services/student.service';
import { PaymentDetailsDialogComponent } from './payment-details-dialog/payment-details-dialog.component';
import { AddPaymentDialogComponent } from './add-payment-dialog/add-payment-dialog.component';
import { TableColumn } from '../data-table/data-table.models';
import { createSearchPredicate, encodeSearch } from '../data-table/table-filter.util';
import { TranslateService } from '@ngx-translate/core';
import { getPayoutBadgeClass, getPayoutStageDisplay } from '../../../core/utils/payout-status.utils';

export interface Payment {
  id: number;
  studentName: string;
  studentAvatar: string;
  source: string;
  assigned: string;
  assignedAvatar: string;
  paid: string;
  balance: string;
  paidAmount?: number;
  balanceAmount?: number;
  assignedAmount?: number;
  currencyCode?: string;
  currencySymbol?: string;
  paidCurrencyCode?: string;
  paidCurrencySymbol?: string;
  studentStatus: 'active' | 'inactive';
  paymentStatus: 'paid' | 'pending' | 'overdue' | 'countered';
  approval: string;
  date: string;
  dateRaw?: string;
  // Raw payout status from the backend (PENDING/AMOUNT_ASSIGNED/.../DISPUTE/COUNTERED/
  // ACCEPTED/REJECTED) — kept alongside the display-mapped `paymentStatus` above because
  // dispute actions need to branch on the exact status, not the display bucket.
  rawStatus?: string;
  disputeReason?: string;
  disputeResponse?: string;
  disputeAmount?: number;
  disputedAt?: string;
  disputedBy?: { id: number; username: string; email: string; role: string };
  disputeRound?: number;
  acceptedAt?: string;
  acceptedBy?: any;
  user?: { id: number; username: string; email: string; role: string };
}

@Component({
  selector: 'app-payments',
  template: `
    <div class="page-head">
      <div>
        <div class="eyebrow">Management</div>
        <h1 class="page-title">Payments Directory</h1>
        <p class="page-sub">Monitor revenue, track payments, and manage outstanding balances.</p>
      </div>
    </div>
    <div class="table-container">
      <!-- Payouts Header & KPI Cards Section -->
      <div class="payouts-header-section m-b-24">
        <div class="payouts-title-row m-b-8">
          <h2 class="payouts-title m-b-0 d-inline-flex align-items-center flex-wrap gap-12">
            <span>{{ (isAdminView ? 'payments.adminPayoutsTitle' : 'payments.myPayouts') | translate }}</span>
            <span class="company-badge">{{ isAdminView ? ('payments.adminWorkspace' | translate) : entityName }}</span>
          </h2>
        </div>
        <p class="payouts-subtitle text-muted m-b-24">{{ (isAdminView ? 'payments.adminPayoutsSubtitle' : 'payments.payoutsSubtitle') | translate }}</p>

        <!-- KPI Cards Grid -->
        <div class="payouts-kpi-grid">
          <!-- Card 1: Total assigned -->
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">{{ 'payments.totalAssigned' | translate }}</span>
              <div class="kpi-icon-wrapper blue">
                <i-tabler name="currency-dollar" class="icon-18"></i-tabler>
              </div>
            </div>
            <div class="kpi-middle">
              <span class="kpi-value">{{ formatAmount(totalAssignedAmount) }}</span>
              <span class="kpi-trend trend-up">
                <i-tabler name="arrow-up-right" class="icon-14 m-r-2"></i-tabler>{{ totalAssignedTrend }}
              </span>
            </div>
            <div class="kpi-bottom">
              <span class="kpi-subtext">{{ 'payments.vsLastMonth' | translate }}</span>
            </div>
          </div>

          <!-- Card 2: Total paid -->
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">{{ 'payments.totalPaid' | translate }}</span>
              <div class="kpi-icon-wrapper green">
                <i-tabler name="report-money" class="icon-18"></i-tabler>
              </div>
            </div>
            <div class="kpi-middle">
              <span class="kpi-value">{{ formatAmount(totalPaidAmount) }}</span>
              <span class="kpi-trend trend-green">
                <i-tabler name="arrow-up-right" class="icon-14 m-r-2"></i-tabler>{{ totalPaidTrend }}
              </span>
            </div>
            <div class="kpi-bottom">
              <span class="kpi-subtext">{{ 'payments.vsLastMonth' | translate }}</span>
            </div>
          </div>

          <!-- Card 3: Total pending — shown to everyone (admin and partner alike). Exactly
               3 KPI cards total now; the earlier admin-only "Needs Attention"/dispute-count
               card is gone (nothing else in the app depended on it — see the report). -->
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">{{ 'payments.totalPending' | translate }}</span>
              <div class="kpi-icon-wrapper orange">
                <i-tabler name="clock" class="icon-18"></i-tabler>
              </div>
            </div>
            <div class="kpi-middle">
              <span class="kpi-value">{{ formatAmount(totalPendingAmount) }}</span>
              <span class="kpi-trend trend-amber">
                <i-tabler name="arrow-up-right" class="icon-14 m-r-2"></i-tabler>{{ pendingPayoutsCount }} payouts
              </span>
            </div>
            <div class="kpi-bottom">
              <span class="kpi-subtext">{{ 'payments.inProgress' | translate }}</span>
            </div>
          </div>
        </div>
      </div>

      <mat-card class="cardWithShadow">
        <mat-card-header class="d-flex align-items-center justify-content-between p-x-24 p-y-16">
          <mat-card-title>
            <h5 class="mat-headline-6 f-w-600 m-b-0">{{ 'payments.title' | translate }}</h5>
          </mat-card-title>
          <div class="header-actions d-flex align-items-center gap-12">
            <div class="search-box flex-1-auto">
              <i-tabler name="search" class="icon-16 search-icon"></i-tabler>
              <input (keyup)="applyFilter($event)" [placeholder]="'payments.searchPlaceholder' | translate" class="search-input" />
            </div>
            <div class="view-mode-toggle d-flex align-items-center">
              <button (click)="viewMode = 'table'" class="toggle-btn" [class.active]="viewMode === 'table'" [title]="'leads.listView' | translate">
                <i-tabler name="list" class="icon-18"></i-tabler>
              </button>
              <button (click)="viewMode = 'card'" class="toggle-btn" [class.active]="viewMode === 'card'" [title]="'leads.cardView' | translate">
                <i-tabler name="layout-grid" class="icon-18"></i-tabler>
              </button>
            </div>
          </div>
        </mat-card-header>

        <mat-card-content class="p-0">
          <!-- Loading State -->
          <div *ngIf="isLoading" class="d-flex align-items-center justify-content-center p-y-40">
            <mat-spinner diameter="40"></mat-spinner>
          </div>

          <!-- Error State -->
          <div *ngIf="!isLoading && hasError" class="d-flex flex-column justify-content-center align-items-center p-y-48 text-center">
            <i-tabler name="alert-circle" class="icon-48 text-danger m-b-8"></i-tabler>
            <h6 class="mat-subtitle-1 m-b-4">{{ 'payments.toast.loadFailed' | translate }}</h6>
            <button mat-stroked-button color="primary" class="m-t-8" (click)="loadPayments()">{{ 'common.tryAgain' | translate }}</button>
          </div>

          <!-- Empty State -->
          <div *ngIf="!isLoading && !hasError && (dataSource.data.length === 0 || dataSource.filteredData.length === 0)" class="d-flex flex-column align-items-center justify-content-center p-y-48 text-center">
            <i-tabler name="inbox" class="icon-48 text-muted m-b-8"></i-tabler>
            <h6 class="mat-subtitle-1 m-b-4 f-w-600">{{ 'payments.noDataFound' | translate }}</h6>
            <span class="f-s-14 text-muted">{{ 'payments.noPaymentsDesc' | translate }}</span>
          </div>

          <!-- Table View -->
          <div *ngIf="!isLoading && !hasError && dataSource.filteredData.length > 0 && viewMode === 'table'" class="view-container">
            <app-data-table
              [columns]="tableColumns"
              [mobileColumns]="['paid', 'balance', 'paymentStatus', 'approval', 'assigned', 'date']"
              [rows]="dataSource.filteredData"
              trackByKey="id"
              [clickableRows]="true"
              exportFileName="payments"
              noFilterResultsMessage="No payments on this page match the current filters."
              (rowClick)="viewDetails($event)"
            >
              <ng-template appCellDef="studentName" let-element="row">
                <div class="d-flex align-items-center">
                  <img [src]="element.studentAvatar" class="rounded-circle m-r-12 object-cover avatar-animated" width="40" height="40" />
                  <span class="f-w-600 d-block text-dark f-s-14">{{ element.studentName }}</span>
                </div>
              </ng-template>

              <ng-template appRowActions let-element="row">
                <button mat-icon-button [matMenuTriggerFor]="menu" class="text-muted" (click)="$event.stopPropagation()">
                  <i-tabler name="dots" class="icon-18"></i-tabler>
                </button>
                <mat-menu #menu="matMenu" class="cardWithShadow">
                  <button mat-menu-item (click)="viewDetails(element)">
                    <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                    <span>{{ 'leads.viewDetails' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="editPayment(element)">
                    <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                    <span>{{ 'payments.editPayment' | translate }}</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item class="text-danger" (click)="deletePayment(element)">
                    <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                    <span>{{ 'common.delete' | translate }}</span>
                  </button>
                </mat-menu>
              </ng-template>
            </app-data-table>
          </div>

          <!-- Card View -->
          <div *ngIf="!isLoading && !hasError && dataSource.filteredData.length > 0 && viewMode === 'card'" class="card-grid view-container p-24">
            <mat-card *ngFor="let element of dataSource.connect() | async" class="payment-card cardWithShadow cursor-pointer" (click)="viewDetails(element)">
              <mat-card-content class="p-16">
                <div class="d-flex align-items-center m-b-16">
                  <img [src]="element.studentAvatar" class="rounded-circle m-r-12 object-cover avatar-animated" width="48" height="48" />
                  <div class="min-w-0 flex-grow-1">
                    <h6 class="mat-subtitle-1 f-w-600 m-b-0 text-truncate">{{ element.studentName }}</h6>
                    <span class="status-badge" [ngClass]="element.studentStatus">{{ element.studentStatus | titlecase }}</span>
                  </div>
                  <div class="m-l-auto flex-shrink-0">
                    <button mat-icon-button [matMenuTriggerFor]="cardMenu" class="text-muted" (click)="$event.stopPropagation()">
                      <i-tabler name="dots-vertical" class="icon-18"></i-tabler>
                    </button>
                    <mat-menu #cardMenu="matMenu" class="cardWithShadow">
                      <button mat-menu-item (click)="viewDetails(element)">
                        <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                        <span>{{ 'leads.viewDetails' | translate }}</span>
                      </button>
                      <button mat-menu-item (click)="editPayment(element)">
                        <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                        <span>{{ 'payments.editPayment' | translate }}</span>
                      </button>
                      <mat-divider></mat-divider>
                      <button mat-menu-item class="text-danger" (click)="deletePayment(element)">
                        <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                        <span>{{ 'common.delete' | translate }}</span>
                      </button>
                    </mat-menu>
                  </div>
                </div>

                <div class="d-flex align-items-center justify-content-between m-b-12">
                  <span class="f-s-13 text-muted">{{ 'payments.colPaid' | translate }}: <span class="text-dark f-w-500">{{ formatAmount(element.paidAmount || 0) }}</span></span>
                  <span class="f-s-13 text-muted">{{ 'payments.colBalance' | translate }}: <span class="text-dark f-w-500">{{ formatAmount(element.balanceAmount || 0) }}</span></span>
                </div>

                <div class="d-flex align-items-center justify-content-between m-b-16">
                  <span class="status-badge" [ngClass]="element.paymentStatus">{{ element.paymentStatus | titlecase }}</span>
                  <span class="status-badge" [ngClass]="getApprovalBadgeClass(element)">{{ element.approval }}</span>
                </div>

                <mat-divider class="m-b-12"></mat-divider>
                <div class="d-flex align-items-center justify-content-between text-muted f-s-12">
                  <span class="d-flex align-items-center text-truncate me-2"><img [src]="element.assignedAvatar" class="rounded-circle m-r-4 object-cover flex-shrink-0" width="16" height="16" /> <span class="text-truncate">{{ element.assigned }}</span></span>
                  <span class="d-flex align-items-center flex-shrink-0 ms-auto"><i-tabler name="calendar" class="icon-14 m-r-4"></i-tabler> {{ element.date }}</span>
                </div>
              </mat-card-content>
            </mat-card>
          </div>

          <mat-paginator *ngIf="!isLoading && !hasError && dataSource.filteredData.length > 0"
                         [pageSize]="pageSize"
                         [pageSizeOptions]="[5, 10, 15]"
                         showFirstLastButtons
                         class="p-y-12">
          </mat-paginator>
        </mat-card-content>
      </mat-card>
    </div>

    <!-- Mobile FAB -->
    <button mat-fab color="primary" class="payment-mobile-fab" (click)="addPayment()" [attr.aria-label]="'payments.addPayment' | translate" title="Add Payment">
      <i-tabler name="plus" class="icon-24"></i-tabler>
    </button>
  `,
  styles: [`
    .page-head {
      padding: 24px 28px 0;
      max-width: 1680px;
      margin: 0 auto;

      @media (max-width: 1200px) {
        padding: 20px 20px 0;
      }

      @media (max-width: 768px) {
        padding: 16px 14px 0;
      }

      @media (max-width: 480px) {
        padding: 12px 10px 0;
      }

      .page-title {
        font-size: clamp(20px, 2.2vw, 28px);
        font-weight: 800;
        color: #1a1d23;
        line-height: 1.25;
        letter-spacing: -0.5px;
        margin-bottom: 4px;
      }

      .page-sub {
        font-size: 13px;
        color: #718096;
        margin-bottom: 0;
      }

      .eyebrow {
        font-size: 11px;
        font-weight: 700;
        color: #8a94a6;
        text-transform: uppercase;
        letter-spacing: 1.2px;
        margin-bottom: 4px;
      }
    }

    .table-container {
      padding: 20px 28px 48px;
      max-width: 1680px;
      margin: 0 auto;
      box-sizing: border-box;

      @media (max-width: 1200px) {
        padding: 16px 20px 40px;
      }

      @media (max-width: 768px) {
        padding: 14px 14px calc(84px + env(safe-area-inset-bottom, 0px));
      }

      @media (max-width: 480px) {
        padding: 10px 10px calc(80px + env(safe-area-inset-bottom, 0px));
      }
    }

    mat-card.cardWithShadow {
      border-radius: 16px;
      border: 1px solid var(--border, #e5e9f0);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.03);
      overflow: hidden;

      @media (max-width: 576px) {
        border-radius: 12px;
      }
    }

    mat-card-header {
      @media (max-width: 768px) {
        flex-direction: column !important;
        align-items: flex-start !important;
        gap: 14px;
        padding: 14px 16px !important;
      }

      @media (max-width: 480px) {
        padding: 12px 12px !important;
        gap: 12px;
      }
    }
    
    .header-actions {
      @media (max-width: 768px) {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      button.desktop-add-btn {
        white-space: nowrap;
        flex-shrink: 0;
        @media (max-width: 768px) {
          display: none !important;
        }
      }
    }

    .currency-toggle {
      background-color: #ffffff;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      overflow: hidden;
      display: flex;
      padding: 2px;
      gap: 2px;

      .currency-btn {
        padding: 6px 12px;
        font-size: 13px;
        font-weight: 600;
        color: #475569;
        background: transparent;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s ease;

        &.active {
          background-color: #0f172a;
          color: #ffffff;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        &:hover:not(.active) {
          background-color: #f1f5f9;
          color: #0f172a;
        }
      }
    }

    .view-container { animation: fadeIn 0.4s ease-in-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

    .avatar-animated {
      transition: transform 0.3s ease;
    }
    
    .payment-card:hover .avatar-animated {
      transform: scale(1.08) rotate(4deg);
      animation: gentle-bounce 1s infinite alternate ease-in-out;
    }
    
    @keyframes gentle-bounce {
      0% { transform: scale(1.08) rotate(3deg) translateY(0); }
      100% { transform: scale(1.08) rotate(5deg) translateY(-2px); }
    }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 20px;
      padding: 20px !important;
      
      @media (max-width: 768px) {
        gap: 14px;
        padding: 14px !important;
      }

      @media (max-width: 576px) {
        grid-template-columns: 1fr;
        gap: 12px;
        padding: 12px 8px !important;
      }
    }

    .payment-card {
      border-radius: 12px;
      border: 1px solid var(--border, #e5e9f0);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;
      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.06) !important;
      }
    }

    .view-mode-toggle {
      background-color: #ffffff;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      display: flex;
      overflow: hidden;
      flex-shrink: 0;
      
      .toggle-btn {
        width: 38px;
        height: 38px;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #64748b;
        background: transparent;
        border: none;
        cursor: pointer;
        transition: all 0.2s ease;
        
        &.active {
          background-color: var(--brand-primary, #14213D);
          color: #ffffff;
        }
        &:hover:not(.active) {
          background-color: #f1f5f9;
        }
      }
    }

    .status-badge {
      display: inline-flex; align-items: center; justify-content: center; padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 6px; text-transform: capitalize;
      &.active, &.paid, &.approved { background-color: rgba(19, 222, 185, 0.1); color: #13deb9; }
      &.pending, &.countered { background-color: rgba(255, 174, 31, 0.1); color: #ffae1f; }
      &.inactive, &.overdue, &.rejected { background-color: rgba(250, 137, 107, 0.1); color: #fa896b; }
    }

    .cursor-pointer { cursor: pointer; }

    .search-box {
      position: relative;
      display: flex;
      align-items: center;
      background-color: #f8fafc;
      border-radius: 8px;
      padding: 0 12px;
      border: 1px solid #e2e8f0;
      min-width: 0;
      flex: 1 1 auto;
      height: 38px;
      transition: all 0.2s ease-in-out;
      
      &:focus-within {
        background-color: #ffffff;
        border-color: var(--brand-primary, #14213D);
        box-shadow: 0 0 0 3px rgba(20, 33, 61, 0.08);
      }
      
      .search-icon {
        color: #64748b;
        margin-right: 8px;
        flex-shrink: 0;
      }
      
      .search-input {
        border: none;
        background: transparent;
        outline: none;
        width: 100%;
        font-size: 13px;
        color: #1e293b;
        
        &::placeholder {
          color: #94a3b8;
        }
      }
    }

    .flex-1-auto { flex: 1 1 auto; }
    .gap-12 { gap: 12px; }
    .m-r-12 { margin-right: 12px; }
    .m-r-8 { margin-right: 8px; }
    .m-r-4 { margin-right: 4px; }
    .p-0 { padding: 0 !important; }
    .object-cover { object-fit: cover; }

    /* Mobile FAB */
    .payment-mobile-fab {
      position: fixed;
      bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important;
      right: 16px !important;
      z-index: 1000;
      display: none !important;
      width: 48px !important;
      height: 48px !important;
      border-radius: 50% !important;
      background-color: var(--brand-primary, #14213D) !important;
      color: #ffffff !important;
      box-shadow: 0 4px 14px rgba(20, 33, 61, 0.35) !important;
      cursor: pointer;
      
      @media (max-width: 768px) {
        display: flex !important;
        align-items: center;
        justify-content: center;
      }

      i-tabler {
        width: 22px;
        height: 22px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }

    @keyframes fabIn {
      from { transform: scale(0.5); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    /* Top Payouts Section & KPI Cards */
    .payouts-header-section {
      margin-bottom: 24px;
    }

    .payouts-title {
      font-size: 26px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.5px;
      line-height: 1.2;
    }

    .company-badge {
      background-color: #f1f0ea;
      color: #475569;
      font-size: 13px;
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 16px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1.2;
      vertical-align: middle;
    }

    .payouts-subtitle {
      font-size: 14px;
      color: #64748b;
    }

    .payouts-kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;

      @media (max-width: 992px) {
        grid-template-columns: repeat(2, 1fr);
      }

      @media (max-width: 576px) {
        grid-template-columns: 1fr;
      }
    }

    .kpi-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 20px 24px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.02);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: transform 0.2s ease, box-shadow 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 16px rgba(0, 0, 0, 0.04);
      }
    }

    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }

    .kpi-label {
      font-size: 14px;
      font-weight: 500;
      color: #64748b;
    }

    .kpi-icon-wrapper {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      &.blue {
        border: 1.5px solid #0284c7;
        color: #0284c7;
      }

      &.green {
        border: 1.5px solid #10b981;
        color: #10b981;
      }

      &.orange {
        border: 1.5px solid #d97706;
        color: #d97706;
      }

      &.red {
        border: 1.5px solid #ef4444;
        color: #ef4444;
      }
    }

    .kpi-middle {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-bottom: 6px;
    }

    .kpi-value {
      font-size: 28px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.5px;
    }

    .kpi-trend {
      font-size: 13px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;

      &.trend-up {
        color: #0284c7;
      }
      &.trend-green {
        color: #10b981;
      }
      &.trend-amber {
        color: #d97706;
      }
      &.trend-red {
        color: #ef4444;
      }
    }

    .kpi-subtext {
      font-size: 12px;
      color: #94a3b8;
    }

    :host-context(.dark-theme) {
      .page-head {
        .page-title { color: #f8fafc; }
        .page-sub { color: #94a3b8; }
      }
      .payouts-title { color: #f8fafc; }
      .company-badge { background-color: var(--dark-hoverbgcolor); color: #cbd5e1; }
      .payouts-subtitle { color: #94a3b8; }
      .kpi-card {
        background-color: var(--dark-sidebarbg);
        border-color: var(--dark-formborderColor);
      }
      .kpi-label { color: #94a3b8; }
      .kpi-value { color: #f8fafc; }
      .kpi-subtext { color: #64748b; }
      .currency-toggle { background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); .currency-btn { color: #94a3b8; &.active { background-color: #38bdf8; color: #0f172a; } &:hover:not(.active) { background-color: var(--dark-hoverbgcolor); color: #f8fafc; } } }
      .search-box { background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); .search-input { color: #f8fafc; } }
      .view-mode-toggle { background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); .toggle-btn { color: #94a3b8; &.active { background-color: var(--brand-primary); color: #ffffff; } &:hover:not(.active) { background-color: var(--dark-hoverbgcolor); } } }
      .status-badge {
        &.active, &.paid, &.approved { background-color: rgba(19, 222, 185, 0.2); color: #80f1d4; }
        &.pending, &.countered { background-color: rgba(255, 174, 31, 0.2); color: #ffe082; }
        &.inactive, &.overdue, &.rejected { background-color: rgba(250, 137, 107, 0.2); color: #ffab91; }
      }
      mat-card.cardWithShadow, .payment-card {
        background-color: var(--dark-cardbg, #1e293b);
        border-color: var(--dark-border, #334155);
      }
    }
  `]
})
export class PaymentsComponent implements OnInit, AfterViewInit {
  viewMode: 'table' | 'card' = 'table';
  selectedCurrency: 'USD' | 'INR' = 'INR';
  dataSource = new MatTableDataSource<Payment>([]);
  rawPayouts: Payout[] = [];
  // Authoritative source for the 3 KPI cards — server-computed, role-scoped identically to
  // getPayouts(). Null until it loads; the KPI getters fall back to summing rawPayouts in
  // that case (and if the call fails) so the cards degrade gracefully instead of blanking.
  payoutSummary: PayoutSummary | null = null;

  isLoading = false;
  hasError = false;

  tableColumns: TableColumn<Payment>[] = [
    { key: 'studentName', header: 'Student Name', type: 'custom', exportValueFn: r => r.studentName, filter: { type: 'text', getValue: r => r.studentName } },
    { key: 'source', header: 'Source', type: 'text', valueFn: r => r.source, maxWidth: '110px', filter: { type: 'text' } },
    {
      key: 'assigned', header: 'Assigned By', type: 'avatar',
      avatarFn: r => r.assignedAvatar, valueFn: r => r.assigned,
      filter: { type: 'text' },
    },
    { key: 'paid', header: 'Paid', type: 'text', valueFn: r => r.paid, align: 'right', maxWidth: '90px', filter: { type: 'number-range', getValue: r => r.paidAmount } },
    { key: 'balance', header: 'Balance', type: 'text', valueFn: r => r.balance, align: 'right', maxWidth: '90px', filter: { type: 'number-range', getValue: r => r.balanceAmount } },
    {
      key: 'studentStatus', header: 'Student Status', type: 'pill',
      valueFn: r => this.titleCase(r.studentStatus),
      classFn: r => this.studentStatusPillClass(r.studentStatus),
      filter: {
        type: 'select',
        options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }],
        getValue: r => r.studentStatus,
      },
    },
    {
      key: 'paymentStatus', header: 'Payment Status', type: 'pill',
      valueFn: r => this.titleCase(r.paymentStatus),
      classFn: r => this.paymentStatusPillClass(r.paymentStatus),
      filter: {
        type: 'select',
        options: [
          { value: 'paid', label: 'Paid' },
          { value: 'pending', label: 'Pending' },
          { value: 'overdue', label: 'Overdue' },
          { value: 'countered', label: 'Countered' },
        ],
        getValue: r => r.paymentStatus,
      },
    },
    {
      key: 'approval', header: 'Approval', type: 'pill',
      valueFn: r => r.approval,
      classFn: r => this.approvalPillClass(this.getApprovalBadgeClass(r)),
      filter: {
        type: 'select',
        options: [
          { value: 'paid', label: 'Paid' },
          { value: 'active', label: 'Partially Paid' },
          { value: 'pending', label: 'Pending' },
          { value: 'countered', label: 'Countered' },
          { value: 'rejected', label: 'Rejected' },
        ],
        getValue: r => this.getApprovalBadgeClass(r),
      },
    },
    {
      key: 'date', header: 'Date', type: 'date', valueFn: r => r.date,
      filter: { type: 'date-range', getValue: r => (r.dateRaw ? new Date(r.dateRaw) : null) },
    },
    { key: 'actions', header: 'Actions', type: 'actions', align: 'right' },
  ];

  private searchText = '';

  totalElements = 0;
  pageSize = 10;
  searchQuery = '';

  get currencySymbol(): string {
    return this.selectedCurrency === 'INR' ? '₹' : '$';
  }

  // Amounts from the API are already in the account's base currency (INR) — no FX
  // conversion is applied here, just symbol + locale formatting.
  formatAmount(amount: number): string {
    return this.currencySymbol + (amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // mat-paginator only renders once there's data (it's behind *ngIf), so a plain
  // @ViewChild wouldn't be set yet by ngAfterViewInit on first load. A setter-based query
  // re-attaches it to the data source whenever the element appears.
  @ViewChild(MatPaginator) set paginator(mp: MatPaginator) {
    if (mp) {
      this.dataSource.paginator = mp;
    }
  }

  constructor(
    private notificationService: NotificationService,
    private partnerService: PartnerService,
    private authService: AuthService,
    private dialog: MatDialog,
    private translate: TranslateService
  ) {
    this.dataSource.filterPredicate = createSearchPredicate();
  }

  get isAdminView(): boolean {
    const role = (this.authService.currentUserValue?.role || '').toUpperCase();
    return role === 'ADMIN' || role === 'MANAGER' || role === 'BRANCH_PARTNER' || role === 'ADMINISTRATIVE_ASSISTANT';
  }

  get entityName(): string {
    const role = (this.authService.currentUserValue?.role || '').toUpperCase();
    if (role === 'COMPANY') return 'Company';
    if (role === 'REFERRAL') return 'Referral';
    return 'Partner';
  }

  // All 4 KPI figures prefer payoutSummary (server-computed, always the caller's full scoped
  // set) and fall back to summing rawPayouts (the currently-loaded list) only if the summary
  // call hasn't returned yet or failed. The two sources agree by construction — the backend
  // computes both from the identical scoped query — this is a display fallback, not a second
  // independent calculation.
  get totalAssignedAmount(): number {
    if (this.payoutSummary) return this.payoutSummary.totalAssigned;
    if (!this.rawPayouts || this.rawPayouts.length === 0) return 0;
    return this.rawPayouts.reduce((acc, p) => acc + (p.assignedAmount ?? ((p.paidAmount || 0) + (p.balanceAmount || 0))), 0);
  }

  get totalAssignedTrend(): string {
    return '0%';
  }

  get totalPaidAmount(): number {
    if (this.payoutSummary) return this.payoutSummary.totalPaid;
    if (!this.rawPayouts || this.rawPayouts.length === 0) return 0;
    return this.rawPayouts.reduce((acc, p) => acc + (p.paidAmount || 0), 0);
  }

  get totalPaidTrend(): string {
    return '0%';
  }

  // Total Assigned - Total Paid === Total Pending always holds: when payoutSummary is the
  // source, the backend derives all three from the same per-payout figures (see
  // ClientPayoutService.getPayoutSummary), not three independent sums; the rawPayouts
  // fallback below preserves the identity too, since balanceAmount is itself always
  // assignedAmount - paidAmount server-side (ClientPayout.getBalanceAmount()).
  get totalPendingAmount(): number {
    if (this.payoutSummary) return this.payoutSummary.totalPending;
    if (!this.rawPayouts || this.rawPayouts.length === 0) return 0;
    return this.rawPayouts.reduce((acc, p) => acc + (p.balanceAmount || 0), 0);
  }

  get pendingPayoutsCount(): number {
    if (this.payoutSummary) return this.payoutSummary.pendingPayoutCount;
    if (!this.rawPayouts || this.rawPayouts.length === 0) return 0;
    return this.rawPayouts.filter(p => (p.balanceAmount || 0) > 0).length;
  }

  ngOnInit(): void {
    this.loadPayments();
  }

  ngAfterViewInit(): void {
    // getPayouts() returns the full, role-scoped list in one shot (no server-side paging),
    // so pagination is handled client-side by MatTableDataSource via the paginator setter above.
  }

  loadPayments(): void {
    this.isLoading = true;
    this.hasError = false;
    // Role-scoped on the backend: admin/manager/branch_partner/administrative_assistant see
    // every payout, referral/company see only their own — same endpoint works for every route
    // this shared component is used from (admin, referral, company).
    this.partnerService.getPayouts().subscribe({
      next: (payouts) => {
        this.isLoading = false;
        if (Array.isArray(payouts)) {
          this.rawPayouts = payouts;
          this.dataSource.data = payouts.map(p => this.mapToPayment(p));
          this.totalElements = payouts.length;
        } else {
          this.rawPayouts = [];
          this.dataSource.data = [];
          this.totalElements = 0;
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.hasError = true;
        console.error('Error fetching payments:', err);
        this.notificationService.showErrorToast(this.translate.instant('payments.toast.loadFailed'), this.translate.instant('employees.toast.errorTitle'));
      }
    });

    // Separate call, not derived from the list response above — server-scoped identically,
    // but always reflects the caller's FULL scoped set even if the list is ever paginated
    // server-side later. Failure here just means the KPI getters fall back to summing
    // rawPayouts (see below) rather than failing the whole page.
    this.partnerService.getPayoutSummary().subscribe({
      next: (summary) => { this.payoutSummary = summary; },
      error: (err) => {
        console.error('Error fetching payout summary:', err);
        this.payoutSummary = null;
      }
    });
  }

  mapToPayment(payout: Payout): Payment {
    const avatarIndex = (payout.studentId % 4) + 1;
    const assignedIndex = ((payout.user?.id || 1) % 4) + 1;

    const rawDate = payout.disputedAt || payout.respondedAt || payout.createdAt;
    const formattedDate = rawDate ? new Date(rawDate).toLocaleDateString() : 'N/A';

    const paidVal = payout.paidAmount || 0;
    const balanceVal = payout.balanceAmount || 0;
    const assignedVal = payout.assignedAmount ?? (paidVal + balanceVal);
    const symbol = payout.currencySymbol || '₹';

    return {
      id: payout.id,
      studentName: payout.studentName || 'Unknown Student',
      studentAvatar: `/assets/images/profile/user-${avatarIndex}.jpg`,
      source: payout.sourceType || 'UNKNOWN',
      assigned: payout.user?.username || 'Unassigned',
      assignedAvatar: `/assets/images/profile/user-${assignedIndex}.jpg`,
      paid: `${payout.paidCurrencySymbol || symbol}${paidVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      balance: `${symbol}${balanceVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      paidAmount: paidVal,
      balanceAmount: balanceVal,
      assignedAmount: assignedVal,
      currencyCode: payout.currencyCode,
      currencySymbol: payout.currencySymbol,
      paidCurrencyCode: payout.paidCurrencyCode,
      paidCurrencySymbol: payout.paidCurrencySymbol,
      studentStatus: 'active', // Placeholder as not in API
      paymentStatus: this.mapStatus(payout.payoutStatus, payout) as any,
      approval: getPayoutStageDisplay(payout),
      date: formattedDate,
      dateRaw: rawDate,
      rawStatus: payout.payoutStatus,
      disputeReason: payout.disputeReason,
      disputeResponse: payout.disputeResponse,
      disputeAmount: payout.disputeAmount,
      disputedAt: payout.disputedAt,
      disputedBy: payout.disputedBy,
      disputeRound: payout.disputeRound,
      acceptedAt: payout.acceptedAt,
      acceptedBy: payout.acceptedBy
    };
  }

  mapStatus(status: string, payout?: any): string {
    return getPayoutBadgeClass(status, payout);
  }

  titleCase(value?: string | null): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }

  studentStatusPillClass(status?: string | null): string {
    switch ((status || '').toLowerCase()) {
      case 'active': return 'pill--success';
      case 'inactive': return 'pill--danger';
      default: return 'pill--neutral';
    }
  }

  paymentStatusPillClass(status?: string | null): string {
    switch ((status || '').toLowerCase()) {
      case 'paid': return 'pill--success';
      case 'pending': return 'pill--warning';
      case 'overdue': return 'pill--danger';
      case 'countered': return 'pill--warning';
      default: return 'pill--neutral';
    }
  }

  // Maps the legacy badge-class codes from getApprovalBadgeClass() (paid/active/pending/
  // countered/rejected) to the data-table's pill variants.
  approvalPillClass(badgeClass?: string | null): string {
    switch ((badgeClass || '').toLowerCase()) {
      case 'paid':
      case 'active': return 'pill--success';
      case 'pending':
      case 'countered': return 'pill--warning';
      case 'rejected': return 'pill--danger';
      default: return 'pill--neutral';
    }
  }

  getApprovalBadgeClass(element: Payment): string {
    const st = (element.rawStatus || '').toUpperCase();
    if (st === 'PAID' || (element.paidAmount && element.paidAmount > 0 && element.balanceAmount === 0)) return 'paid';
    if (st === 'DISPUTE' || st === 'REJECTED') return 'rejected';
    if (st === 'COUNTERED') return 'countered';
    if (element.acceptedAt || element.acceptedBy || st === 'ACCEPTED') return 'paid';
    if (element.paidAmount && element.paidAmount > 0) return 'active';
    return 'pending';
  }

  applyFilter(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
    this.dataSource.filter = encodeSearch(this.searchText);
  }

  addPayment(): void {
    setTimeout(() => {
      const dialogRef = this.dialog.open(AddPaymentDialogComponent, {
        width: '600px',
        maxWidth: 'calc(100vw - 32px)',
        panelClass: 'add-payment-dialog',
        disableClose: true
      });

      dialogRef.afterClosed().subscribe((result: any) => {
        if (result) {
          this.dataSource.data = [result, ...this.dataSource.data];
          this.totalElements = this.dataSource.data.length;
        }
      });
    }, 0);
  }

  viewDetails(payment: Payment): void {
    setTimeout(() => {
      const dialogRef = this.dialog.open(PaymentDetailsDialogComponent, {
        data: {
          payment,
          currencySymbol: this.currencySymbol,
          selectedCurrency: this.selectedCurrency
        },
        width: '540px',
        maxWidth: '100vw',
        height: '100vh',
        position: { right: '0', top: '0' },
        panelClass: 'slide-over-dialog'
      });

      // A truthy result means a dispute action (accept/reject/counter) went through —
      // reload from the server rather than patch the row locally, since accepting/rejecting
      // can also change paidAmount/balanceAmount elsewhere on the payout.
      dialogRef.afterClosed().subscribe((updatedPayout) => {
        if (updatedPayout) {
          this.loadPayments();
        }
      });
    }, 0);
  }

  editPayment(payment: Payment): void {
    setTimeout(() => {
      const dialogRef = this.dialog.open(AddPaymentDialogComponent, {
        width: '600px',
        maxWidth: 'calc(100vw - 32px)',
        data: payment,
        panelClass: 'add-payment-dialog',
        disableClose: true
      });

      dialogRef.afterClosed().subscribe((result: any) => {
        if (result) {
          const index = this.dataSource.data.findIndex(p => p.id === payment.id);
          if (index !== -1) {
            const updated = [...this.dataSource.data];
            updated[index] = { ...payment, ...result };
            this.dataSource.data = updated;
          }
        }
      });
    }, 0);
  }

  deletePayment(payment: Payment): void {
    setTimeout(() => {
      this.notificationService.showErrorPopup(
        this.translate.instant('payments.confirmDeleteMessage', { name: payment.studentName }) || `Are you sure you want to delete payment record for ${payment.studentName}?`,
        this.translate.instant('employees.confirmDeleteTitle') || 'Confirm Deletion',
        this.translate.instant('common.delete') || 'Delete'
      ).subscribe((confirmed) => {
        if (confirmed) {
          this.dataSource.data = this.dataSource.data.filter(p => p.id !== payment.id);
          this.totalElements = this.dataSource.data.length;
          this.notificationService.showSuccessToast(this.translate.instant('payments.toast.deleted', { name: payment.studentName }), this.translate.instant('common.success'));
        }
      });
    }, 0);
  }
}
