import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { TablerIconsModule } from 'angular-tabler-icons';
import { UniversityRatesSectionComponent } from '../../university-rates/university-rates-section.component';

@Component({
  selector: 'app-referral-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatTabsModule,
    TablerIconsModule,
    UniversityRatesSectionComponent
  ],
  template: `
    <div class="dialog-container">
      <!-- Header -->
      <div class="dialog-header d-flex align-items-center justify-content-between p-x-24 p-t-20 p-b-16">
        <div class="d-flex align-items-center gap-12">
          <div class="header-icon-box d-flex align-items-center justify-content-center bg-light-primary text-primary rounded">
            <i-tabler name="user-check" class="icon-22"></i-tabler>
          </div>
          <div>
            <h2 class="mat-headline-6 f-w-600 m-b-0">Referral Details</h2>
            <span class="f-s-12 text-muted">Manage referral partner details & university rates</span>
          </div>
        </div>
        <button mat-icon-button (click)="close()" class="text-muted close-btn">
          <i-tabler name="x" class="icon-20"></i-tabler>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- Profile banner -->
      <div class="profile-banner p-x-24 p-y-16">
        <div class="d-flex align-items-center">
          <div class="avatar-lg d-flex align-items-center justify-content-center m-r-16 flex-shrink-0">
            <img [src]="getAvatar(referral.id)" class="rounded-circle object-cover" width="56" height="56" />
          </div>
          <div class="flex-grow-1 min-w-0">
            <h3 class="mat-subtitle-1 f-w-700 m-b-4 f-s-18 text-truncate">{{ referral.referralName }}</h3>
            <div class="d-flex align-items-center gap-8 flex-wrap">
              <span class="status-badge" [ngClass]="(referral.status || '').toUpperCase()">
                {{ referral.status | titlecase }}
              </span>
              <span *ngIf="referral.referralType" class="industry-chip f-s-12">
                <i-tabler name="badge" class="icon-13 m-r-4"></i-tabler>{{ formatType(referral.referralType) }}
              </span>
              <span *ngIf="referral.branchName" class="branch-chip f-s-12">
                <i-tabler name="building" class="icon-13 m-r-4"></i-tabler>{{ referral.branchName }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <mat-divider></mat-divider>

      <!-- Scrollable Tabbed Content -->
      <mat-dialog-content class="dialog-scroll-content p-0 m-0">
        <mat-tab-group class="custom-tab-group" animationDuration="150ms">

          <!-- TAB 1: Referral Details -->
          <mat-tab>
            <ng-template matTabLabel>
              <div class="d-flex align-items-center gap-8">
                <i-tabler name="user" class="icon-18"></i-tabler>
                <span>Referral Details</span>
              </div>
            </ng-template>

            <div class="details-section p-24">
              <div class="details-grid">

                <!-- Email -->
                <div class="detail-item" *ngIf="referral.email">
                  <span class="detail-label">Email</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="mail" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span class="text-break">{{ referral.email }}</span>
                  </span>
                </div>

                <!-- Phone -->
                <div class="detail-item" *ngIf="referral.phone">
                  <span class="detail-label">Phone</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="phone" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span>{{ referral.phone }}</span>
                  </span>
                </div>

                <!-- Leads Count -->
                <div class="detail-item">
                  <span class="detail-label">Total Leads</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="users" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span>{{ referral.userCounts?.totalLeads ?? 0 }}</span>
                  </span>
                </div>

                <!-- Students Count -->
                <div class="detail-item">
                  <span class="detail-label">Total Students</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="school" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span>{{ referral.userCounts?.totalStudents ?? 0 }}</span>
                  </span>
                </div>

                <!-- Assigned Managers -->
                <div class="detail-item detail-item-full" *ngIf="referral.assignedToUsers && referral.assignedToUsers.length > 0">
                  <span class="detail-label m-b-8 d-block">Assigned Managers</span>
                  <div class="assignees-list">
                    <div *ngFor="let user of referral.assignedToUsers" class="d-flex align-items-center m-b-12">
                      <img [src]="getAvatar(user.id)" class="rounded-circle m-r-10 object-cover flex-shrink-0" width="36" height="36" />
                      <div class="min-w-0">
                        <span class="detail-value d-block text-truncate">{{ user.firstName }} {{ user.lastName }}</span>
                        <span class="f-s-12 text-muted d-block text-truncate">{{ user.email }}</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </mat-tab>

          <!-- TAB 2: University Rates -->
          <mat-tab>
            <ng-template matTabLabel>
              <div class="d-flex align-items-center gap-8">
                <i-tabler name="school" class="icon-18"></i-tabler>
                <span>University Rates</span>
              </div>
            </ng-template>

            <div class="p-24">
              <app-university-rates-section [partnerId]="referral.id"></app-university-rates-section>
            </div>
          </mat-tab>

        </mat-tab-group>
      </mat-dialog-content>

      <mat-divider></mat-divider>

      <!-- Footer actions -->
      <div class="dialog-footer d-flex align-items-center justify-content-between p-x-24 p-y-16">
        <div>
          <button *ngIf="(referral.status || '').toUpperCase() === 'ACTIVE'"
            mat-stroked-button color="warn"
            class="d-flex align-items-center"
            (click)="onToggle()">
            <i-tabler name="ban" class="icon-16 m-r-6"></i-tabler> Deactivate
          </button>
          <button *ngIf="(referral.status || '').toUpperCase() !== 'ACTIVE'"
            mat-stroked-button color="primary"
            class="d-flex align-items-center"
            (click)="onToggle()">
            <i-tabler name="check" class="icon-16 m-r-6"></i-tabler> Activate
          </button>
        </div>
        <div class="d-flex gap-12">
          <button mat-stroked-button (click)="close()">Close</button>
          <button mat-flat-button color="primary" (click)="onEdit()">
            <i-tabler name="edit" class="icon-16 m-r-6"></i-tabler> Edit
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dialog-container {
      width: 100%;
      min-width: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      max-height: 90vh;
    }

    .header-icon-box {
      width: 40px;
      height: 40px;
      flex-shrink: 0;
    }
    .bg-light-primary {
      background-color: rgba(var(--brand-primary-rgb), 0.1) !important;
    }

    .close-btn { opacity: 0.7; &:hover { opacity: 1; } }

    .profile-banner {
      background: linear-gradient(to right, rgba(var(--brand-primary-rgb),0.03), rgba(var(--brand-primary-rgb),0.08));
    }

    .avatar-lg {
      width: 56px; height: 56px;
      background: #ffffff;
      border-radius: 50%;
      box-shadow: 0 4px 12px rgba(0,0,0,0.05);
      border: 2px solid #ffffff;
      flex-shrink: 0;
      @media (max-width: 480px) {
        width: 48px; height: 48px;
        img { width: 48px; height: 48px; }
      }
    }

    .dialog-scroll-content {
      flex: 1 1 auto;
      max-height: calc(90vh - 200px);
      overflow-y: auto !important;
    }

    .status-badge {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 3px 10px; font-size: 11px; font-weight: 700; border-radius: 6px; letter-spacing: 0.5px;
      &.ACTIVE { background-color: rgba(19, 222, 185, 0.1); color: #13deb9; }
      &.INACTIVE { background-color: rgba(250, 137, 107, 0.1); color: #fa896b; }
    }

    .industry-chip, .branch-chip {
      display: inline-flex; align-items: center;
      background: #ffffff; padding: 3px 10px; border-radius: 20px;
      color: #64748b; font-weight: 500; border: 1px solid #e2e8f0;
    }

    .details-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 20px 24px;
      @media (max-width: 576px) { grid-template-columns: 1fr; gap: 16px; }
    }

    .detail-item { display: flex; flex-direction: column; gap: 4px; }
    .detail-item-full { grid-column: 1 / -1; }

    .detail-label { font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
    .detail-value { font-size: 14px; font-weight: 500; color: #1e293b; }

    .dialog-footer { background: rgba(248,250,252,0.8); border-top: 0; flex-shrink: 0; }
    .gap-8 { gap: 8px; } .gap-12 { gap: 12px; }
    .flex-grow-1 { flex-grow: 1; } .flex-shrink-0 { flex-shrink: 0; }
    .min-w-0 { min-width: 0; }
    .text-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .text-break { word-break: break-word; overflow-wrap: anywhere; }

    .m-b-0 { margin-bottom: 0; } .m-b-4 { margin-bottom: 4px; } .m-b-8 { margin-bottom: 8px; } .m-b-12 { margin-bottom: 12px; }
    .m-r-4 { margin-right: 4px; } .m-r-6 { margin-right: 6px; } .m-r-8 { margin-right: 8px; } .m-r-10 { margin-right: 10px; } .m-r-16 { margin-right: 16px; }
    .p-0 { padding: 0 !important; } .m-0 { margin: 0 !important; }
    .p-24 { padding: 24px; @media (max-width: 480px) { padding: 16px; } }
    .p-b-16 { padding-bottom: 16px; }
    .p-t-20 { padding-top: 20px; } .p-x-24 { padding-left: 24px; padding-right: 24px; @media (max-width: 480px) { padding-left: 16px; padding-right: 16px; } }
    .p-y-16 { padding-top: 16px; padding-bottom: 16px; }
    .text-primary { color: var(--brand-primary) !important; } .object-cover { object-fit: cover; }
    .f-s-12 { font-size: 12px; } .f-s-18 { font-size: 18px; }
    .f-w-600 { font-weight: 600; } .f-w-700 { font-weight: 700; }
    .icon-13 { width: 13px; height: 13px; }
    .icon-15 { width: 15px; height: 15px; }
    .icon-16 { width: 16px; height: 16px; }
    .icon-18 { width: 18px; height: 18px; }
    .icon-20 { width: 20px; height: 20px; }
    .icon-22 { width: 22px; height: 22px; }

    ::ng-deep .custom-tab-group {
      .mat-mdc-tab-header {
        border-bottom: 1px solid rgba(0,0,0,0.08);
        background: rgba(0,0,0,0.01);
      }
      .mat-mdc-tab-body-wrapper { padding: 0; }
    }

    @media (max-width: 576px) {
      .dialog-container { max-width: 100%; height: 100vh; max-height: 100vh; border-radius: 0; }
      .dialog-scroll-content { max-height: calc(100vh - 180px); }
      .p-x-24 { padding-left: 16px; padding-right: 16px; }
      .p-24 { padding: 16px; }
    }

    :host-context(.dark-theme) {
      .profile-banner { background: linear-gradient(to right, rgba(165,162,255,0.05), rgba(165,162,255,0.1)); }
      .avatar-lg { background: var(--dark-sidebarbg); border-color: var(--dark-sidebarbg); }
      .detail-value { color: #f8fafc; }
      .industry-chip, .branch-chip { background: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); color: #94a3b8; }
      .status-badge.ACTIVE { background-color: rgba(19, 222, 185, 0.2); color: #80f1d4; }
      .status-badge.INACTIVE { background-color: rgba(250, 137, 107, 0.2); color: #ffab91; }
      .dialog-footer { background: rgba(0,0,0,0.12); }
      ::ng-deep .custom-tab-group .mat-mdc-tab-header {
        border-bottom-color: rgba(255,255,255,0.1);
        background: rgba(255,255,255,0.02);
      }
    }
  `]
})
export class ReferralDetailDialogComponent {
  referral: any;

  constructor(
    private dialogRef: MatDialogRef<ReferralDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.referral = data.referral;
  }

  formatType(type: string): string {
    return (type || '').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }

  getAvatar(id?: number): string {
    const avatarId = id || Math.floor(Math.random() * 4) + 1;
    const avatarIndex = (avatarId % 4) + 1;
    return `/assets/images/profile/user-${avatarIndex}.jpg`;
  }

  close(): void { this.dialogRef.close(); }
  onEdit(): void { this.dialogRef.close('edit'); }
  onToggle(): void { this.dialogRef.close('toggle'); }
}

