import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { TablerIconsModule } from 'angular-tabler-icons';
import { LeadService } from '../../../core/services/lead.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { ConversionRejectDialogComponent } from '../leads/conversion-reject-dialog/conversion-reject-dialog.component';

/**
 * Admin's "Pending Conversions" queue — every lead currently awaiting conversion approval,
 * showing both the student's key details and the current payout status (assigned amount,
 * dispute status if any) together, since Admin needs both to decide. See
 * LeadConversionService on the backend for the full gate.
 */
@Component({
  selector: 'app-pending-conversions',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatDividerModule, MatProgressSpinnerModule, TablerIconsModule],
  template: `
    <div class="page-container p-24">
      <mat-card class="cardWithShadow">
        <mat-card-header class="d-flex align-items-center justify-content-between p-x-24 p-y-16">
          <mat-card-title>
            <h5 class="mat-headline-6 f-w-600 m-b-0">Pending Conversions</h5>
          </mat-card-title>
          <button mat-stroked-button (click)="load()" [disabled]="isLoading">
            <i-tabler name="refresh" class="icon-16 m-r-4"></i-tabler> Refresh
          </button>
        </mat-card-header>
        <mat-divider></mat-divider>

        <mat-card-content class="p-0">
          <div *ngIf="isLoading" class="d-flex justify-content-center align-items-center p-32">
            <mat-spinner diameter="36" strokeWidth="4"></mat-spinner>
          </div>

          <div *ngIf="!isLoading && rows.length === 0" class="text-center text-muted p-32">
            <i-tabler name="circle-check" class="icon-32 m-b-12"></i-tabler>
            <p class="m-b-0">No conversions awaiting approval.</p>
          </div>

          <div *ngFor="let row of rows" class="conversion-row p-24">
            <div class="d-flex align-items-start justify-content-between flex-wrap gap-16">
              <div class="lead-info">
                <h6 class="f-w-700 f-s-16 m-b-4">{{ row.student?.fullName || 'Unknown Lead' }}</h6>
                <span class="f-s-13 text-muted d-block m-b-2">{{ row.student?.email || 'No email' }} · {{ row.student?.phone || 'No phone' }}</span>
                <span class="f-s-13 text-muted d-block m-b-8">
                  <i-tabler name="map-pin" class="icon-13 m-r-4"></i-tabler>{{ row.student?.countryName || 'N/A' }}
                  · <i-tabler name="building" class="icon-13 m-r-4"></i-tabler>{{ row.student?.universityName || 'N/A' }}
                </span>
                <span class="f-s-12 text-muted d-block">
                  Requested by {{ row.conversionRequestedByName || 'Partner' }}
                  <span *ngIf="row.conversionRequestedAt">on {{ row.conversionRequestedAt | date:'mediumDate' }}</span>
                </span>
              </div>

              <div class="payout-info">
                <span class="f-s-12 f-w-700 text-muted uppercase d-block m-b-4">Payout Status</span>
                <span class="payout-badge" [ngClass]="(row.payout?.payoutStatus || '').toLowerCase()">
                  {{ row.payout?.payoutStatus || 'N/A' }}
                </span>
                <span class="f-s-13 f-w-600 text-dark d-block m-t-8" *ngIf="row.payout?.assignedAmount != null">
                  {{ row.payout?.currencySymbol }}{{ row.payout?.assignedAmount | number:'1.2-2' }}
                </span>
                <span class="f-s-12 text-danger d-block m-t-4" *ngIf="isDisputeActive(row)">
                  Dispute not yet resolved
                </span>
              </div>

              <div class="d-flex align-items-center gap-8 actions">
                <button mat-stroked-button class="reject-btn" (click)="reject(row)" [disabled]="row.processing">
                  <i-tabler name="x" class="icon-16 m-r-4"></i-tabler> Reject
                </button>
                <button mat-flat-button color="primary" (click)="approve(row)" [disabled]="row.processing">
                  <i-tabler name="check" class="icon-16 m-r-4"></i-tabler> Approve
                </button>
              </div>
            </div>
            <mat-divider class="m-t-20"></mat-divider>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .page-container { @media (max-width: 768px) { padding: 12px 8px; } }
    .conversion-row:last-child mat-divider { display: none; }
    .lead-info { flex: 1 1 280px; min-width: 240px; }
    .payout-info { flex: 0 0 160px; }
    .actions { flex: 0 0 auto; }
    .payout-badge {
      display: inline-flex; align-items: center; padding: 3px 10px; font-size: 11px;
      font-weight: 700; border-radius: 6px; text-transform: uppercase;
      &.amount_assigned { background-color: rgba(19, 222, 185, 0.1); color: #13deb9; }
      &.dispute, &.dispute_rejected, &.countered { background-color: rgba(250, 137, 107, 0.1); color: #fa896b; }
      &.pending { background-color: rgba(255, 174, 31, 0.1); color: #ffae1f; }
      &.paid, &.partial_paid { background-color: rgba(45,46,50, 0.1); color: #2D2E32; }
    }
    .reject-btn { color: #fa896b; border-color: #fa896b; }
    .text-danger { color: #fa896b !important; }
    .gap-8 { gap: 8px; } .gap-16 { gap: 16px; }
    :host-context(.dark-theme) {
      .payout-badge.amount_assigned { background-color: rgba(19, 222, 185, 0.2); color: #80f1d4; }
      .payout-badge.dispute, .payout-badge.dispute_rejected, .payout-badge.countered { background-color: rgba(250, 137, 107, 0.2); color: #ffab91; }
      .payout-badge.pending { background-color: rgba(255, 174, 31, 0.2); color: #ffca70; }
    }
  `]
})
export class PendingConversionsComponent implements OnInit {
  rows: any[] = [];
  isLoading = false;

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
        this.rows = (res?.data || []).map((r: any) => ({ ...r, processing: false }));
      },
      error: (err) => {
        this.isLoading = false;
        this.notificationService.showErrorToast(err.error?.message || 'Failed to load pending conversions.', 'Error');
      }
    });
  }

  isDisputeActive(row: any): boolean {
    const st = (row.payout?.payoutStatus || '').toUpperCase();
    return st === 'DISPUTE' || st === 'DISPUTE_REJECTED' || st === 'COUNTERED';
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

    dialogRef.afterClosed().subscribe((result: { confirmed: boolean; reason?: string } | undefined) => {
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
