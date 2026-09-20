import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { TablerIconsModule } from 'angular-tabler-icons';
import { PartnerUniversityRateService, PartnerUniversityRate } from '../../../core/services/partner-university-rate.service';
import { AddUniversityRateDialogComponent } from './add-university-rate-dialog/add-university-rate-dialog.component';
import { NotificationService } from '../../../core/services/notification.service';

/**
 * The "University Rates" section on a partner's profile — embedded in both the referral and
 * company detail dialogs (identical behavior for either partner kind, since
 * partner_university_rates doesn't distinguish REFERRAL from COMPANY).
 *
 * Editing a rate here is in-place and affects future leads only: payouts already assigned from
 * the previous figure are untouched (the backend's snapshot principle — see
 * PartnerUniversityRateService on the backend). The inline note below the list exists so Admin
 * never reads an edit as having retroactively changed something.
 */
@Component({
  selector: 'app-university-rates-section',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, TablerIconsModule],
  template: `
    <div class="rates-section">
      <div class="d-flex align-items-center justify-content-between m-b-12">
        <h6 class="mat-subtitle-2 f-w-600 m-b-0 text-primary d-flex align-items-center">
          <i-tabler name="building" class="icon-16 m-r-8"></i-tabler> University Rates
        </h6>
        <button mat-stroked-button class="add-rate-btn" (click)="openAddRate()" [disabled]="isLoading">
          <i-tabler name="plus" class="icon-16 m-r-4"></i-tabler> Add University Rate
        </button>
      </div>

      <p class="f-s-12 text-muted m-b-12">Changes apply to new leads only, not previously assigned payouts.</p>

      <div *ngIf="isLoading" class="text-muted f-s-13 p-y-8">Loading rates...</div>

      <div *ngIf="!isLoading && rates.length === 0" class="empty-state text-muted f-s-13 p-y-16 text-center">
        No university rates configured yet.
      </div>

      <div *ngIf="!isLoading && rates.length > 0" class="rates-list">
        <div class="rate-row d-flex align-items-center justify-content-between" *ngFor="let rate of rates">
          <div class="d-flex flex-column">
            <span class="f-w-600 f-s-13 text-dark">{{ rate.universityName }}</span>
            <span class="f-s-12 text-muted">{{ rate.currencySymbol }}{{ rate.packageAmount | number:'1.2-2' }} per student</span>
          </div>
          <button mat-icon-button class="edit-rate-btn" (click)="openEditRate(rate)" title="Edit rate">
            <i-tabler name="edit" class="icon-16"></i-tabler>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .rates-section { margin-top: 8px; }
    .add-rate-btn { white-space: nowrap; }
    .rates-list { border: 1px solid rgba(0,0,0,0.08); border-radius: 8px; overflow: hidden; }
    .rate-row { padding: 10px 14px; border-bottom: 1px solid rgba(0,0,0,0.06); }
    .rate-row:last-child { border-bottom: none; }
    .empty-state { border: 1px dashed rgba(0,0,0,0.12); border-radius: 8px; }
    .text-primary { color: #2D2E32 !important; }
    :host-context(.dark-theme) {
      .text-dark { color: #f8fafc !important; }
      .rates-list, .empty-state { border-color: rgba(255,255,255,0.1); }
      .rate-row { border-bottom-color: rgba(255,255,255,0.08); }
    }
  `]
})
export class UniversityRatesSectionComponent implements OnChanges {
  @Input() partnerId!: number;

  rates: PartnerUniversityRate[] = [];
  isLoading = false;

  constructor(
    private rateService: PartnerUniversityRateService,
    private dialog: MatDialog,
    private notificationService: NotificationService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['partnerId'] && this.partnerId) {
      this.loadRates();
    }
  }

  loadRates(): void {
    this.isLoading = true;
    this.rateService.getRates(this.partnerId).subscribe({
      next: rates => { this.isLoading = false; this.rates = rates; },
      error: () => { this.isLoading = false; this.rates = []; }
    });
  }

  openAddRate(): void {
    const dialogRef = this.dialog.open(AddUniversityRateDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      data: { excludeUniversityIds: this.rates.map(r => r.universityId) }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.rateService.addRates(this.partnerId, [result]).subscribe({
          next: () => {
            this.notificationService.showSuccessToast('University rate added.', 'Success');
            this.loadRates();
          },
          error: (err) => {
            const msg = err?.error?.message || 'Failed to add university rate.';
            this.notificationService.showErrorToast(msg, 'Error');
          }
        });
      }
    });
  }

  openEditRate(rate: PartnerUniversityRate): void {
    const dialogRef = this.dialog.open(AddUniversityRateDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      data: { existingRate: rate }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.rateService.updateRate(rate.id, result).subscribe({
          next: () => {
            this.notificationService.showSuccessToast(
              'Rate updated. This applies to new leads only — payouts already assigned from the previous rate are unchanged.',
              'Success'
            );
            this.loadRates();
          },
          error: (err) => {
            const msg = err?.error?.message || 'Failed to update university rate.';
            this.notificationService.showErrorToast(msg, 'Error');
          }
        });
      }
    });
  }
}
