import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { TablerIconsModule } from 'angular-tabler-icons';
import { MaterialModule } from '../../material.module';
import { LeadService } from '../../../core/services/lead.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { ConversionRejectDialogComponent } from '../leads/conversion-reject-dialog/conversion-reject-dialog.component';
import { LeadDetailsDialogComponent } from '../leads/lead-details-dialog/lead-details-dialog.component';
import { ConversionTimelineComponent } from '../leads/conversion-timeline/conversion-timeline.component';
import { ConversionHistoryDialogComponent } from '../leads/conversion-timeline/conversion-history-dialog.component';

/**
 * Admin's "Pending Conversions" queue — every lead currently awaiting conversion approval,
 * showing both the student's key details and the current payout status (assigned amount,
 * dispute status if any) together, since Admin needs both to decide.
 *
 * Disputed rejections (Admin rejected once, the partner pushed back) are tagged "Disputed", listed
 * first by the backend, filterable, and show the original rejection reason next to the partner's
 * dispute reason so both sides are visible without leaving the queue.
 */
@Component({
  selector: 'app-pending-conversions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule,
    TablerIconsModule,
    LeadDetailsDialogComponent,
    ConversionTimelineComponent
  ],
  template: `
    <div class="page-container p-24">
      <!-- Header Section -->
      <div class="page-header m-b-24">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-16">
          <div>
            <div class="eyebrow text-uppercase f-s-12 f-w-700 text-primary m-b-4">
              <i-tabler name="shield-check" class="icon-16 m-r-4 align-text-top"></i-tabler>
              Conversion Management
            </div>
            <h4 class="page-title mat-headline-5 f-w-700 m-b-4 d-flex align-items-center gap-8">
              Pending Conversions
              <span class="count-badge" *ngIf="rows.length > 0">{{ rows.length }}</span>
            </h4>
            <p class="page-subtitle text-muted f-s-14 m-b-0">
              Review and approve conversion requests from branch partners before final student enrollment.
            </p>
          </div>
          <div class="d-flex align-items-center gap-12">
            <button mat-flat-button color="primary" class="refresh-btn d-flex align-items-center gap-8" (click)="load()" [disabled]="isLoading">
              <i-tabler name="refresh" class="icon-18" [class.spinning]="isLoading"></i-tabler>
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      <!-- KPI Summary Bar -->
      <div class="kpi-grid m-b-24">
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Pending Requests</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-dark">{{ totalPendingCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-primary text-primary">
              <i-tabler name="user-check" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-primary f-w-600">{{ freshCount }} fresh</span> ·
            <span class="f-w-600" [class.text-warning]="disputedRejectionCount > 0">{{ disputedRejectionCount }} disputed rejection{{ disputedRejectionCount === 1 ? '' : 's' }}</span>
          </div>
        </div>

        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Total Payout Value</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-success">
                \${{ totalPayoutValue | number:'1.2-2' }}
              </h3>
            </div>
            <div class="kpi-icon-box bg-light-success text-success">
              <i-tabler name="currency-dollar" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-success f-w-600">Assigned payouts</span> in queue
          </div>
        </div>

        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Active Disputes</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0" [class.text-danger]="activeDisputesCount > 0">
                {{ activeDisputesCount }}
              </h3>
            </div>
            <div class="kpi-icon-box bg-light-warning text-warning" [class.bg-light-danger]="activeDisputesCount > 0" [class.text-danger]="activeDisputesCount > 0">
              <i-tabler name="alert-triangle" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span [class.text-danger]="activeDisputesCount > 0" class="f-w-600">
              {{ activeDisputesCount > 0 ? 'Requires attention' : 'No open disputes' }}
            </span>
          </div>
        </div>

        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Filtered Results</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-info">{{ filteredRows.length }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-info text-info">
              <i-tabler name="filter" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            Matching selected search/filter
          </div>
        </div>
      </div>

      <!-- Controls & Filter Toolbar Card -->
      <mat-card class="cardWithShadow m-b-24 toolbar-card">
        <div class="p-16 d-flex align-items-center justify-content-between flex-wrap gap-16">
          <!-- Search Input -->
          <div class="search-box">
            <i-tabler name="search" class="search-icon icon-18 text-muted"></i-tabler>
            <input
              type="text"
              class="search-input f-s-14"
              [(ngModel)]="searchQuery"
              placeholder="Search student, university, partner..."
            />
            <button
              *ngIf="searchQuery"
              class="clear-search-btn"
              (click)="searchQuery = ''"
              title="Clear search"
            >
              <i-tabler name="x" class="icon-14"></i-tabler>
            </button>
          </div>

          <!-- Filters & View Mode -->
          <div class="d-flex align-items-center gap-12 flex-wrap controls-right">
            <!-- Review Type Filter: first look vs. second look -->
            <div class="filter-select-wrapper">
              <mat-select [(ngModel)]="selectedReviewType" class="status-select f-s-14" aria-label="Review Type Filter">
                <mat-option value="ALL">All Requests</mat-option>
                <mat-option value="FRESH">Fresh Requests</mat-option>
                <mat-option value="DISPUTED">Disputed Rejections</mat-option>
              </mat-select>
            </div>

            <!-- Payout Status Filter -->
            <div class="filter-select-wrapper">
              <mat-select [(ngModel)]="selectedStatus" class="status-select f-s-14" aria-label="Status Filter">
                <mat-option value="ALL">All Statuses</mat-option>
                <mat-option value="AMOUNT_ASSIGNED">Amount Assigned</mat-option>
                <mat-option value="PENDING">Pending</mat-option>
                <mat-option value="DISPUTE">Disputes & Countered</mat-option>
              </mat-select>
            </div>

            <!-- View Toggle -->
            <div class="view-toggle-group">
              <button
                type="button"
                class="toggle-btn"
                [class.active]="viewMode === 'table'"
                (click)="viewMode = 'table'"
                title="Table View"
              >
                <i-tabler name="list" class="icon-18"></i-tabler>
              </button>
              <button
                type="button"
                class="toggle-btn"
                [class.active]="viewMode === 'grid'"
                (click)="viewMode = 'grid'"
                title="Grid View"
              >
                <i-tabler name="layout-grid" class="icon-18"></i-tabler>
              </button>
            </div>
          </div>
        </div>
      </mat-card>

      <!-- Main Content Area -->
      <div class="content-body">
        <!-- Loading State -->
        <div *ngIf="isLoading" class="loading-state cardWithShadow p-48 text-center">
          <mat-spinner diameter="44" strokeWidth="4" class="m-b-16 spinner-center"></mat-spinner>
          <h6 class="f-s-16 f-w-600 text-dark m-b-4">Loading Pending Conversions</h6>
          <p class="text-muted f-s-14 m-b-0">Fetching conversion requests and payout details...</p>
        </div>

        <!-- Empty State (No items at all) -->
        <div *ngIf="!isLoading && rows.length === 0" class="empty-state cardWithShadow p-48 text-center">
          <div class="empty-icon-wrapper bg-light-success text-success m-b-16">
            <i-tabler name="circle-check" class="icon-48"></i-tabler>
          </div>
          <h5 class="f-s-20 f-w-700 text-dark m-b-8">All Caught Up!</h5>
          <p class="text-muted f-s-14 max-w-480 m-x-auto m-b-20">
            There are currently no conversion requests pending approval. When branch partners submit leads for conversion, they will appear here.
          </p>
          <button mat-stroked-button color="primary" (click)="load()">
            <i-tabler name="refresh" class="icon-16 m-r-4"></i-tabler> Check Again
          </button>
        </div>

        <!-- Empty Filter Results -->
        <div *ngIf="!isLoading && rows.length > 0 && filteredRows.length === 0" class="empty-state cardWithShadow p-48 text-center">
          <div class="empty-icon-wrapper bg-light-warning text-warning m-b-16">
            <i-tabler name="search-off" class="icon-48"></i-tabler>
          </div>
          <h5 class="f-s-18 f-w-700 text-dark m-b-8">No Matching Conversions</h5>
          <p class="text-muted f-s-14 m-b-20">No pending conversions match your search criteria.</p>
          <button mat-stroked-button (click)="resetFilters()">
            <i-tabler name="rotate" class="icon-16 m-r-4"></i-tabler> Reset Filters
          </button>
        </div>

        <!-- Grid/Card View -->
        <div *ngIf="!isLoading && filteredRows.length > 0 && viewMode === 'grid'" class="conversions-grid">
          <div *ngFor="let row of filteredRows" class="conversion-card cardWithShadow p-0">
            <!-- Top Status Bar Accent -->
            <div class="card-accent-bar" [ngClass]="row.disputed ? 'disputed-rejection' : (row.payout?.payoutStatus || '').toLowerCase()"></div>
            
            <div class="p-20">
              <!-- Card Header: Avatar, Name & Payout Badge -->
              <div class="d-flex align-items-start justify-content-between gap-12 m-b-16">
                <div class="d-flex align-items-center gap-12 flex-1 min-w-0">
                  <div
                    class="avatar-circle"
                    [style.background]="getAvatarGradient(row.student?.fullName)"
                  >
                    <span>{{ getInitials(row.student?.fullName) }}</span>
                  </div>
                  <div class="student-info min-w-0">
                    <h6
                      class="student-name f-w-700 f-s-16 text-dark m-b-2 text-truncate cursor-pointer hover-primary"
                      (click)="viewLeadDetails(row)"
                      title="View Lead Details"
                    >
                      {{ row.student?.fullName || 'Unknown Lead' }}
                    </h6>
                    <span class="f-s-12 text-muted d-block">
                      <i-tabler name="calendar-event" class="icon-13 m-r-4 align-text-bottom"></i-tabler>
                      {{ row.disputed ? 'Disputed' : 'Req' }}: {{ (row.conversionRequestedAt | date:'mediumDate') || 'N/A' }}
                    </span>
                    <span class="review-type-tag m-t-4" [class.disputed]="row.disputed">
                      {{ row.disputed ? 'Disputed' : 'New request' }}
                    </span>
                  </div>
                </div>

                <div class="status-badge-wrapper">
                  <span class="payout-badge" [ngClass]="(row.payout?.payoutStatus || '').toLowerCase()">
                    <span class="badge-dot"></span>
                    {{ getStatusLabel(row.payout?.payoutStatus) }}
                  </span>
                </div>
              </div>

              <!-- Contact & Location Chips -->
              <div class="info-chips-container m-b-16">
                <div class="info-row d-flex align-items-center gap-8 m-b-6 f-s-13 text-muted">
                  <i-tabler name="mail" class="icon-15 text-primary flex-shrink-0"></i-tabler>
                  <span class="text-truncate" [title]="row.student?.email">{{ row.student?.email || 'No email provided' }}</span>
                </div>

                <div class="info-row d-flex align-items-center gap-8 m-b-6 f-s-13 text-muted">
                  <i-tabler name="phone" class="icon-15 text-primary flex-shrink-0"></i-tabler>
                  <span>{{ row.student?.phone || 'No phone provided' }}</span>
                </div>

                <div class="info-row d-flex align-items-center gap-8 m-b-6 f-s-13 text-muted">
                  <i-tabler name="map-pin" class="icon-15 text-primary flex-shrink-0"></i-tabler>
                  <span class="text-truncate">{{ row.student?.countryName || 'N/A' }}</span>
                </div>

                <div class="info-row d-flex align-items-center gap-8 m-b-6 f-s-13 text-muted">
                  <i-tabler name="building" class="icon-15 text-primary flex-shrink-0"></i-tabler>
                  <span class="text-truncate" [title]="row.student?.universityName">{{ row.student?.universityName || 'N/A' }}</span>
                </div>

                <div class="info-row d-flex align-items-center gap-8 m-t-8 p-t-8 border-top f-s-12 text-muted">
                  <i-tabler name="user-check" class="icon-14 text-info flex-shrink-0"></i-tabler>
                  <span>Partner: <strong class="text-dark">{{ row.conversionRequestedByName || 'Branch Partner' }}</strong></span>
                </div>
              </div>

              <!-- Payout Details Container Box -->
              <div class="payout-details-box p-12 rounded-8 m-b-16">
                <div class="d-flex align-items-center justify-content-between">
                  <span class="f-s-11 f-w-700 text-uppercase text-muted letter-spacing-1">Assigned Payout</span>
                  <span class="f-s-18 f-w-700 text-dark">
                    {{ row.payout?.currencySymbol || '$' }}{{ (row.payout?.assignedAmount != null ? row.payout?.assignedAmount : 0) | number:'1.2-2' }}
                  </span>
                </div>

                <!-- Dispute Alert Banner if any -->
                <div *ngIf="isDisputeActive(row)" class="dispute-banner m-t-8 p-8 rounded-6 d-flex align-items-center gap-8 bg-light-danger text-danger f-s-12">
                  <i-tabler name="alert-circle" class="icon-16 flex-shrink-0"></i-tabler>
                  <span class="f-w-600">Dispute Active — requires review before approval.</span>
                </div>
              </div>

              <!-- Disputed rejection: both sides together -->
              <div *ngIf="row.disputed" class="dispute-reasons-box m-b-16">
                <div class="reason-block rejected">
                  <span class="reason-label">Your earlier rejection</span>
                  <p class="reason-text">{{ row.lastRejectionReason || 'No reason recorded.' }}</p>
                </div>
                <div class="reason-block disputed">
                  <span class="reason-label">Partner's dispute</span>
                  <p class="reason-text">{{ row.disputeReason || 'No reason recorded.' }}</p>
                </div>
              </div>

              <!-- Full conversion history, inline -->
              <div *ngIf="row.history?.length > 1" class="m-b-16">
                <button type="button" class="history-toggle f-s-12 f-w-600" (click)="row.showHistory = !row.showHistory">
                  <i-tabler [name]="row.showHistory ? 'chevron-up' : 'chevron-down'" class="icon-14 m-r-4 align-text-bottom"></i-tabler>
                  {{ row.showHistory ? 'Hide' : 'Show' }} full history ({{ row.history.length }})
                </button>
                <div *ngIf="row.showHistory" class="m-t-12">
                  <app-conversion-timeline [history]="row.history"></app-conversion-timeline>
                </div>
              </div>

              <mat-divider class="m-b-16"></mat-divider>

              <!-- Actions Row -->
              <div class="card-actions d-flex align-items-center justify-content-between gap-8">
                <button
                  mat-button
                  color="accent"
                  class="details-btn f-s-13"
                  (click)="viewLeadDetails(row)"
                  [disabled]="row.processing"
                >
                  <i-tabler name="eye" class="icon-16 m-r-4"></i-tabler> View
                </button>

                <div class="d-flex align-items-center gap-8">
                  <button
                    mat-stroked-button
                    class="reject-btn f-s-13"
                    (click)="reject(row)"
                    [disabled]="row.processing"
                  >
                    <i-tabler name="x" class="icon-16 m-r-4"></i-tabler> Reject
                  </button>

                  <button
                    mat-flat-button
                    color="primary"
                    class="approve-btn f-s-13"
                    (click)="approve(row)"
                    [disabled]="row.processing"
                  >
                    <i-tabler name="check" class="icon-16 m-r-4" *ngIf="!row.processing"></i-tabler>
                    <i-tabler name="loader" class="icon-16 m-r-4 spinning" *ngIf="row.processing"></i-tabler>
                    Approve
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Table View -->
        <div *ngIf="!isLoading && filteredRows.length > 0 && viewMode === 'table'" class="table-responsive-wrapper cardWithShadow p-0">
          <table class="custom-table w-100">
            <thead>
              <tr>
                <th>Student</th>
                <th>Destination & Institution</th>
                <th>Requested By</th>
                <th>Payout Details</th>
                <th>Payout Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of filteredRows" class="hover-row" [class.disputed-row]="row.disputed">
                <!-- Student -->
                <td>
                  <div class="d-flex align-items-center gap-12">
                    <div
                      class="avatar-circle-sm"
                      [style.background]="getAvatarGradient(row.student?.fullName)"
                    >
                      <span>{{ getInitials(row.student?.fullName) }}</span>
                    </div>
                    <div>
                      <h6
                        class="f-w-700 f-s-14 text-dark m-b-2 cursor-pointer hover-primary"
                        (click)="viewLeadDetails(row)"
                      >
                        {{ row.student?.fullName || 'Unknown Lead' }}
                      </h6>
                      <span class="f-s-12 text-muted d-block">{{ row.student?.email || 'No email' }}</span>
                      <span class="f-s-12 text-muted d-block">{{ row.student?.phone || 'No phone' }}</span>
                      <span *ngIf="row.disputed" class="review-type-tag disputed m-t-4">Disputed</span>
                    </div>
                  </div>
                </td>

                <!-- Institution & Location -->
                <td>
                  <div class="f-s-13 text-dark f-w-600 m-b-2">
                    <i-tabler name="building" class="icon-14 text-primary m-r-4 align-text-bottom"></i-tabler>
                    {{ row.student?.universityName || 'N/A' }}
                  </div>
                  <div class="f-s-12 text-muted">
                    <i-tabler name="map-pin" class="icon-14 text-primary m-r-4 align-text-bottom"></i-tabler>
                    {{ row.student?.countryName || 'N/A' }}
                  </div>
                </td>

                <!-- Requested By -->
                <td>
                  <div class="f-s-13 text-dark f-w-600 m-b-2">
                    {{ row.conversionRequestedByName || 'Branch Partner' }}
                  </div>
                  <div class="f-s-12 text-muted">
                    {{ (row.conversionRequestedAt | date:'mediumDate') || 'N/A' }}
                  </div>
                  <div *ngIf="row.disputed" class="table-reasons m-t-8">
                    <div class="f-s-12"><span class="reason-label rejected">Rejected:</span> {{ row.lastRejectionReason || '—' }}</div>
                    <div class="f-s-12"><span class="reason-label disputed">Dispute:</span> {{ row.disputeReason || '—' }}</div>
                  </div>
                </td>

                <!-- Payout Details -->
                <td>
                  <div class="f-s-15 f-w-700 text-dark">
                    {{ row.payout?.currencySymbol || '$' }}{{ (row.payout?.assignedAmount != null ? row.payout?.assignedAmount : 0) | number:'1.2-2' }}
                  </div>
                  <span *ngIf="isDisputeActive(row)" class="f-s-11 text-danger f-w-600 d-block m-t-2">
                    Dispute unresolved
                  </span>
                </td>

                <!-- Status -->
                <td>
                  <span class="payout-badge" [ngClass]="(row.payout?.payoutStatus || '').toLowerCase()">
                    <span class="badge-dot"></span>
                    {{ getStatusLabel(row.payout?.payoutStatus) }}
                  </span>
                </td>

                <!-- Actions -->
                <td class="text-end">
                  <div class="d-flex align-items-center justify-content-end gap-8">
                    <button
                      mat-icon-button
                      color="primary"
                      title="View Lead Details"
                      (click)="viewLeadDetails(row)"
                      [disabled]="row.processing"
                    >
                      <i-tabler name="eye" class="icon-18"></i-tabler>
                    </button>

                    <button
                      *ngIf="row.history?.length"
                      mat-icon-button
                      title="Conversion History"
                      (click)="viewHistory(row)"
                      [disabled]="row.processing"
                    >
                      <i-tabler name="history" class="icon-18"></i-tabler>
                    </button>

                    <button
                      mat-stroked-button
                      class="reject-btn f-s-13"
                      (click)="reject(row)"
                      [disabled]="row.processing"
                    >
                      Reject
                    </button>

                    <button
                      mat-flat-button
                      color="primary"
                      class="approve-btn f-s-13"
                      (click)="approve(row)"
                      [disabled]="row.processing"
                    >
                      Approve
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    /* Page container */
    .page-container {
      max-width: 1400px;
      margin: 0 auto;
      @media (max-width: 768px) {
        padding: 12px !important;
      }
    }

    /* Eyebrow & Badges */
    .eyebrow {
      letter-spacing: 0.5px;
    }
    .count-badge {
      background-color: rgba(93, 135, 254, 0.12);
      color: #5d87ff;
      font-size: 13px;
      font-weight: 700;
      padding: 2px 10px;
      border-radius: 12px;
    }

    /* KPI Summary Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      @media (max-width: 1100px) {
        grid-template-columns: repeat(2, 1fr);
      }
      @media (max-width: 576px) {
        grid-template-columns: 1fr;
      }
    }

    .kpi-card {
      background: var(--mat-card-background-color, #ffffff);
      border-radius: 12px;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08);
      }
    }

    .kpi-icon-box {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Color variations */
    .bg-light-primary { background-color: rgba(93, 135, 254, 0.12); }
    .bg-light-success { background-color: rgba(19, 222, 185, 0.12); }
    .bg-light-warning { background-color: rgba(255, 174, 31, 0.12); }
    .bg-light-danger { background-color: rgba(250, 137, 107, 0.12); }
    .bg-light-info { background-color: rgba(73, 190, 255, 0.12); }

    .text-primary { color: #5d87ff !important; }
    .text-success { color: #13deb9 !important; }
    .text-warning { color: #ffae1f !important; }
    .text-danger { color: #fa896b !important; }
    .text-info { color: #49beff !important; }

    /* Controls & Toolbar */
    .toolbar-card {
      border-radius: 12px;
    }

    .search-box {
      position: relative;
      flex: 1 1 300px;
      min-width: 240px;
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      padding: 10px 36px 10px 38px;
      border-radius: 8px;
      border: 1px solid rgba(0, 0, 0, 0.12);
      outline: none;
      background: transparent;
      color: inherit;
      transition: border-color 0.2s ease;

      &:focus {
        border-color: #5d87ff;
      }
    }

    .clear-search-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      background: transparent;
      border: none;
      color: #888;
      cursor: pointer;
      padding: 2px;
      border-radius: 50%;
      &:hover { color: #333; }
    }

    .filter-select-wrapper {
      min-width: 180px;
    }

    .status-select {
      padding: 8px 12px;
      border: 1px solid rgba(0, 0, 0, 0.12);
      border-radius: 8px;
    }

    .view-toggle-group {
      display: inline-flex;
      background: rgba(0, 0, 0, 0.04);
      padding: 3px;
      border-radius: 8px;
    }

    .toggle-btn {
      border: none;
      background: transparent;
      padding: 6px 12px;
      border-radius: 6px;
      color: #666;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;

      &.active {
        background: #ffffff;
        color: #5d87ff;
        box-shadow: 0 2px 6px rgba(0,0,0,0.08);
      }
    }

    /* Grid & Cards */
    .conversions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      gap: 20px;
      @media (max-width: 480px) {
        grid-template-columns: 1fr;
      }
    }

    .conversion-card {
      border-radius: 12px;
      overflow: hidden;
      position: relative;
      border: 1px solid rgba(0, 0, 0, 0.06);
      transition: transform 0.2s ease, box-shadow 0.2s ease;

      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 12px 30px -5px rgba(0, 0, 0, 0.1);
      }
    }

    .review-type-tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 10px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      background: rgba(93, 135, 254, 0.12);
      color: #3b5fd9;
      &.disputed {
        background: rgba(217, 119, 6, 0.14);
        color: #b45309;
      }
    }

    .dispute-reasons-box {
      display: grid;
      gap: 8px;
      .reason-block {
        padding: 8px 10px;
        border-radius: 6px;
        border-left: 3px solid;
        background: rgba(0, 0, 0, 0.025);
        &.rejected { border-left-color: #dc2626; }
        &.disputed { border-left-color: #d97706; }
      }
      .reason-label {
        display: block;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: #64748b;
        margin-bottom: 2px;
      }
      .reason-text {
        margin: 0;
        font-size: 13px;
        white-space: pre-wrap;
        word-break: break-word;
      }
    }

    .table-reasons {
      max-width: 280px;
      .reason-label { font-weight: 700; }
      .reason-label.rejected { color: #dc2626; }
      .reason-label.disputed { color: #d97706; }
    }

    .custom-table .disputed-row td:first-child {
      box-shadow: inset 3px 0 0 #d97706;
    }

    .history-toggle {
      background: none;
      border: none;
      padding: 0;
      color: #5d87ff;
      cursor: pointer;
    }

    .card-accent-bar {
      height: 4px;
      width: 100%;
      background: #5d87ff;
      &.disputed-rejection { background: #d97706; }
      &.amount_assigned { background: #13deb9; }
      &.dispute, &.dispute_rejected, &.countered { background: #fa896b; }
      &.pending { background: #ffae1f; }
    }

    .avatar-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      color: #ffffff;
      font-weight: 700;
      font-size: 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 10px rgba(0,0,0,0.12);
    }

    .avatar-circle-sm {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .hover-primary:hover {
      color: #5d87ff !important;
    }

    /* Badges */
    .payout-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      border-radius: 20px;
      text-transform: uppercase;
      letter-spacing: 0.3px;

      .badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background-color: currentColor;
      }

      &.amount_assigned {
        background-color: rgba(19, 222, 185, 0.12);
        color: #0e9f85;
      }
      &.dispute, &.dispute_rejected, &.countered {
        background-color: rgba(250, 137, 107, 0.12);
        color: #d9381e;
      }
      &.pending {
        background-color: rgba(255, 174, 31, 0.12);
        color: #d98200;
      }
    }

    /* Payout Container */
    .payout-details-box {
      background-color: rgba(0, 0, 0, 0.025);
      border: 1px dashed rgba(0, 0, 0, 0.08);
    }

    .dispute-banner {
      border: 1px solid rgba(250, 137, 107, 0.3);
    }

    /* Action Buttons */
    .reject-btn {
      color: #fa896b !important;
      border-color: rgba(250, 137, 107, 0.4) !important;
      &:hover {
        background-color: rgba(250, 137, 107, 0.08) !important;
      }
    }

    .approve-btn {
      background-color: #13deb9 !important;
      color: #ffffff !important;
      &:hover {
        background-color: #0fc4a3 !important;
      }
    }

    /* Table View */
    .table-responsive-wrapper {
      overflow-x: auto;
      border-radius: 12px;
    }

    .custom-table {
      border-collapse: collapse;
      th {
        padding: 16px 20px;
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        color: #888;
        border-bottom: 1px solid rgba(0,0,0,0.08);
        background: rgba(0,0,0,0.01);
      }
      td {
        padding: 16px 20px;
        border-bottom: 1px solid rgba(0,0,0,0.05);
        vertical-align: middle;
      }
      .hover-row:hover td {
        background-color: rgba(93, 135, 254, 0.02);
      }
    }

    /* Utilities */
    .spinner-center {
      margin: 0 auto;
    }
    .empty-icon-wrapper {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .max-w-480 { max-width: 480px; }
    .letter-spacing-1 { letter-spacing: 0.5px; }

    .spinning {
      animation: spin 1s infinite linear;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    /* Dark Theme Support */
    :host-context(.dark-theme) {
      .kpi-card, .conversion-card, .toolbar-card, .table-responsive-wrapper, .empty-state, .loading-state {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
      }
      .kpi-value, .student-name, .text-dark, .custom-table td {
        color: #f8fafc !important;
      }
      .search-input, .status-select {
        border-color: rgba(255, 255, 255, 0.16);
        color: #f8fafc;
      }
      .toggle-btn.active {
        background: #334155;
        color: #818cf8;
      }
      .payout-details-box, .dispute-reasons-box .reason-block {
        background-color: rgba(255, 255, 255, 0.03);
        border-color: rgba(255, 255, 255, 0.1);
      }
      .review-type-tag { background: rgba(93, 135, 254, 0.2); color: #a5b8ff; }
      .review-type-tag.disputed { background: rgba(217, 119, 6, 0.2); color: #fbbf24; }
      .payout-badge {
        &.amount_assigned { background-color: rgba(19, 222, 185, 0.2); color: #80f1d4; }
        &.dispute, &.dispute_rejected, &.countered { background-color: rgba(250, 137, 107, 0.2); color: #ffab91; }
        &.pending { background-color: rgba(255, 174, 31, 0.2); color: #ffca70; }
      }
      .custom-table th {
        background: rgba(255, 255, 255, 0.02);
        border-bottom-color: rgba(255, 255, 255, 0.08);
        color: #94a3b8;
      }
      .custom-table td {
        border-bottom-color: rgba(255, 255, 255, 0.05);
      }
      .custom-table .hover-row:hover td {
        background-color: rgba(255, 255, 255, 0.03);
      }
    }
  `]
})
export class PendingConversionsComponent implements OnInit {
  rows: any[] = [];
  isLoading = false;
  searchQuery = '';
  selectedStatus = 'ALL';
  selectedReviewType: 'ALL' | 'FRESH' | 'DISPUTED' = 'ALL';
  viewMode: 'table' | 'grid' = 'table';

  constructor(
    private leadService: LeadService,
    private notificationService: NotificationService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.leadService.getPendingConversions().subscribe({
      next: (res) => {
        this.isLoading = false;
        this.rows = (res?.data || []).map((r: any) => ({ ...r, processing: false, showHistory: false }));
      },
      error: (err) => {
        this.isLoading = false;
        this.notificationService.showErrorToast(err.error?.message || 'Failed to load pending conversions.', 'Error');
      }
    });
  }

  get filteredRows(): any[] {
    return this.rows.filter(row => {
      // Review type filter — first look vs. disputed second look
      if (this.selectedReviewType === 'FRESH' && row.disputed) return false;
      if (this.selectedReviewType === 'DISPUTED' && !row.disputed) return false;

      // Status filter
      if (this.selectedStatus !== 'ALL') {
        const st = (row.payout?.payoutStatus || '').toUpperCase();
        if (this.selectedStatus === 'DISPUTE') {
          if (!this.isDisputeActive(row)) return false;
        } else if (st !== this.selectedStatus) {
          return false;
        }
      }

      // Search filter
      if (this.searchQuery && this.searchQuery.trim()) {
        const q = this.searchQuery.toLowerCase().trim();
        const name = (row.student?.fullName || '').toLowerCase();
        const email = (row.student?.email || '').toLowerCase();
        const phone = (row.student?.phone || '').toLowerCase();
        const country = (row.student?.countryName || '').toLowerCase();
        const uni = (row.student?.universityName || '').toLowerCase();
        const partner = (row.conversionRequestedByName || '').toLowerCase();

        return name.includes(q) || email.includes(q) || phone.includes(q) ||
               country.includes(q) || uni.includes(q) || partner.includes(q);
      }

      return true;
    });
  }

  get totalPendingCount(): number {
    return this.rows.length;
  }

  get disputedRejectionCount(): number {
    return this.rows.filter(row => row.disputed).length;
  }

  get freshCount(): number {
    return this.rows.length - this.disputedRejectionCount;
  }

  get totalPayoutValue(): number {
    return this.rows.reduce((sum, row) => sum + (row.payout?.assignedAmount || 0), 0);
  }

  get activeDisputesCount(): number {
    return this.rows.filter(row => this.isDisputeActive(row)).length;
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedStatus = 'ALL';
    this.selectedReviewType = 'ALL';
  }

  getStatusLabel(status: string): string {
    if (!status) return 'N/A';
    const clean = status.replace(/_/g, ' ');
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  getAvatarGradient(name: string): string {
    const gradients = [
      'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)'
    ];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % gradients.length;
    return gradients[index];
  }

  isDisputeActive(row: any): boolean {
    const st = (row.payout?.payoutStatus || '').toUpperCase();
    return st === 'DISPUTE' || st === 'DISPUTE_REJECTED' || st === 'COUNTERED';
  }

  viewLeadDetails(row: any): void {
    if (!row.student) return;
    this.dialog.open(LeadDetailsDialogComponent, {
      data: row.student,
      width: '640px',
      maxWidth: '95vw',
      panelClass: 'lead-details-dialog'
    });
  }

  viewHistory(row: any): void {
    this.dialog.open(ConversionHistoryDialogComponent, {
      width: '460px',
      maxWidth: '92vw',
      panelClass: 'conversion-history-dialog',
      data: { studentId: row.student?.id, leadName: row.student?.fullName, history: row.history }
    });
  }

  approve(row: any): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Approve Conversion?',
        message: `This finalizes ${row.student?.fullName || 'this lead'} as an active student, visible to counsellors immediately.`,
        confirmText: 'Approve',
        icon: 'check'
      }
    });

    dialogRef.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      row.processing = true;
      this.leadService.approveConversion(row.student.id).subscribe({
        next: () => {
          this.notificationService.showSuccessToast('Conversion approved — student is now active.', 'Success');
          this.load();
        },
        error: (err) => {
          row.processing = false;
          this.notificationService.showErrorPopup(err.error?.message || 'Failed to approve conversion.', 'Approval Failed', 'Close').subscribe();
        }
      });
    });
  }

  reject(row: any): void {
    const dialogRef = this.dialog.open(ConversionRejectDialogComponent, {
      width: '440px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe((result: { confirmed: boolean; reason: string } | undefined) => {
      if (!result?.confirmed) return;
      row.processing = true;
      this.leadService.rejectConversion(row.student.id, result.reason).subscribe({
        next: () => {
          this.notificationService.showSuccessToast('Conversion rejected — lead returned to the partner for changes.', 'Success');
          this.load();
        },
        error: (err) => {
          row.processing = false;
          this.notificationService.showErrorPopup(err.error?.message || 'Failed to reject conversion.', 'Rejection Failed', 'Close').subscribe();
        }
      });
    });
  }
}

