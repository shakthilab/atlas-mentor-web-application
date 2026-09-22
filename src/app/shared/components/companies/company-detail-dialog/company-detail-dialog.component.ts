import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { TablerIconsModule } from 'angular-tabler-icons';
import { Company } from '../companies.component';
import { UniversityRatesSectionComponent } from '../../university-rates/university-rates-section.component';

@Component({
  selector: 'app-company-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatTabsModule,
    TablerIconsModule,
    UniversityRatesSectionComponent,
  ],
  template: `
    <div class="dialog-container">
      <!-- Header -->
      <div class="dialog-header d-flex align-items-center justify-content-between p-x-24 p-t-20 p-b-16">
        <div class="d-flex align-items-center gap-12">
          <div class="header-icon-box d-flex align-items-center justify-content-center bg-light-primary text-primary rounded">
            <i-tabler name="building-store" class="icon-22"></i-tabler>
          </div>
          <div>
            <h2 class="mat-headline-6 f-w-600 m-b-0">Company Details</h2>
            <span class="f-s-12 text-muted">Manage company profile & university rates</span>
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
          <div class="company-avatar-lg d-flex align-items-center justify-content-center m-r-16 flex-shrink-0">
            <i-tabler name="building-store" class="icon-32 text-primary"></i-tabler>
          </div>
          <div class="flex-grow-1 min-w-0">
            <h3 class="mat-subtitle-1 f-w-700 m-b-4 f-s-18 text-truncate">{{ company.companyName }}</h3>
            <div class="d-flex align-items-center gap-8 flex-wrap">
              <span class="status-badge" [ngClass]="(company.status || '').toUpperCase()">
                {{ company.status | titlecase }}
              </span>
              <span *ngIf="company.industry" class="industry-chip f-s-12">
                <i-tabler name="briefcase" class="icon-13 m-r-4"></i-tabler>{{ company.industry }}
              </span>
              <span *ngIf="company.branchName" class="branch-chip f-s-12">
                <i-tabler name="building" class="icon-13 m-r-4"></i-tabler>{{ company.branchName }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <mat-divider></mat-divider>

      <!-- Scrollable Tabbed Content -->
      <mat-dialog-content class="dialog-scroll-content p-0 m-0">
        <mat-tab-group class="custom-tab-group" animationDuration="150ms">
          
          <!-- TAB 1: Company Details -->
          <mat-tab>
            <ng-template matTabLabel>
              <div class="d-flex align-items-center gap-8">
                <i-tabler name="building" class="icon-18"></i-tabler>
                <span>Company Details</span>
              </div>
            </ng-template>

            <div class="details-section p-24">
              <div class="details-grid">

                <!-- Contact Person -->
                <div class="detail-item" *ngIf="company.contactPerson">
                  <span class="detail-label">Contact Person</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="user" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span class="text-break">{{ company.contactPerson }}</span>
                  </span>
                </div>

                <!-- Email -->
                <div class="detail-item" *ngIf="company.email">
                  <span class="detail-label">Email</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="mail" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span class="text-break">{{ company.email }}</span>
                  </span>
                </div>

                <!-- Phone -->
                <div class="detail-item" *ngIf="company.phone">
                  <span class="detail-label">Phone</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="phone" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span>{{ company.phone }}</span>
                  </span>
                </div>

                <!-- Website -->
                <div class="detail-item" *ngIf="company.website">
                  <span class="detail-label">Website</span>
                  <a [href]="company.website.startsWith('http') ? company.website : 'https://' + company.website" target="_blank" class="detail-value text-primary d-flex align-items-center">
                    <i-tabler name="world" class="icon-15 m-r-8 flex-shrink-0"></i-tabler>
                    <span class="text-break">{{ company.website }}</span>
                  </a>
                </div>

                <!-- Staff Count -->
                <div class="detail-item">
                  <span class="detail-label">Total Staff</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="users" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span>{{ company.totalStaffs ?? 0 }}</span>
                  </span>
                </div>

                <!-- Students Count -->
                <div class="detail-item">
                  <span class="detail-label">Total Students</span>
                  <span class="detail-value d-flex align-items-center">
                    <i-tabler name="school" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span>{{ company.totalStudents ?? 0 }}</span>
                  </span>
                </div>

                <!-- Address -->
                <div class="detail-item detail-item-full" *ngIf="company.location">
                  <span class="detail-label">Address</span>
                  <div class="detail-value d-flex align-items-start">
                    <i-tabler name="map-pin" class="icon-15 m-r-8 text-muted" style="margin-top:2px;flex-shrink:0"></i-tabler>
                    <span class="text-break">{{ company.location }}</span>
                  </div>
                </div>

                <!-- Assigned Manager -->
                <div class="detail-item detail-item-full" *ngIf="company.assignedTo">
                  <span class="detail-label">Assigned Manager</span>
                  <div class="d-flex align-items-center m-t-6">
                    <img [src]="getAvatar(company.assignedTo?.id)" class="rounded-circle m-r-10 object-cover flex-shrink-0" width="36" height="36" />
                    <div class="min-w-0">
                      <span class="detail-value d-block text-truncate">{{ company.assignedTo?.firstName }} {{ company.assignedTo?.lastName }}</span>
                      <span class="f-s-12 text-muted d-block text-truncate">{{ company.assignedTo?.email }}</span>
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
              <app-university-rates-section [partnerId]="company.id"></app-university-rates-section>
            </div>
          </mat-tab>

        </mat-tab-group>
      </mat-dialog-content>

      <mat-divider></mat-divider>

      <!-- Footer actions -->
      <div class="dialog-footer d-flex align-items-center justify-content-between p-x-24 p-y-16">
        <div>
          <button *ngIf="(company.status || '').toUpperCase() === 'ACTIVE'"
            mat-stroked-button color="warn"
            class="d-flex align-items-center"
            (click)="toggleStatus()">
            <i-tabler name="ban" class="icon-16 m-r-6"></i-tabler>
            Deactivate
          </button>
          <button *ngIf="(company.status || '').toUpperCase() !== 'ACTIVE'"
            mat-stroked-button color="primary"
            class="d-flex align-items-center"
            (click)="toggleStatus()">
            <i-tabler name="check" class="icon-16 m-r-6"></i-tabler>
            Activate
          </button>
        </div>
        <button mat-flat-button (click)="close()" class="close-action-btn">Close</button>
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
      background-color: rgba(45, 46, 50, 0.08) !important;
    }

    .close-btn { opacity: 0.7; &:hover { opacity: 1; } }

    .profile-banner {
      background: linear-gradient(135deg, rgba(var(--brand-primary-rgb),0.04), rgba(139,92,246,0.04));
    }

    .company-avatar-lg {
      width: 56px;
      height: 56px;
      border-radius: 14px;
      flex-shrink: 0;
      background: linear-gradient(135deg, rgba(var(--brand-primary-rgb),0.12), rgba(139,92,246,0.12));
    }

    .dialog-scroll-content {
      flex: 1 1 auto;
      max-height: calc(90vh - 200px);
      overflow-y: auto !important;
    }

    .gap-8 { gap: 8px; }
    .gap-12 { gap: 12px; }
    .flex-grow-1 { flex-grow: 1; }
    .flex-shrink-0 { flex-shrink: 0; }
    .flex-wrap { flex-wrap: wrap; }
    .min-w-0 { min-width: 0; }
    .text-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .text-break { word-break: break-word; overflow-wrap: anywhere; }

    .status-badge {
      display: inline-flex; align-items: center; padding: 3px 10px;
      font-size: 11px; font-weight: 700; border-radius: 6px; text-transform: capitalize;
      &.ACTIVE   { background: rgba(19,222,185,0.12); color: #13deb9; }
      &.INACTIVE { background: rgba(250,137,107,0.12); color: #fa896b; }
    }

    .industry-chip, .branch-chip {
      display: inline-flex; align-items: center;
      background: rgba(var(--brand-primary-rgb),0.08); color: var(--brand-primary);
      border-radius: 4px; padding: 3px 8px; font-weight: 600;
    }

    .details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      @media (max-width: 576px) { grid-template-columns: 1fr; gap: 16px; }
    }

    .detail-item { display: flex; flex-direction: column; }
    .detail-item-full { grid-column: 1 / -1; }

    .detail-label {
      font-size: 11px; color: #64748b; margin-bottom: 5px;
      font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px;
    }
    .detail-value { font-size: 14px; font-weight: 500; color: #1e293b; line-height: 1.5; }

    .dialog-footer { background: rgba(248,250,252,0.8); border-top: 0; flex-shrink: 0; }
    .close-action-btn { background: #f1f5f9 !important; color: #475569 !important; }

    .object-cover { object-fit: cover; }
    .text-primary { color: var(--brand-primary); text-decoration: none; &:hover { text-decoration: underline; } }
    .text-muted { color: #64748b; }
    .m-r-4 { margin-right: 4px; } .m-r-6 { margin-right: 6px; } .m-r-8 { margin-right: 8px; }
    .m-r-10 { margin-right: 10px; } .m-r-16 { margin-right: 16px; }
    .m-t-6 { margin-top: 6px; } .m-b-0 { margin-bottom: 0; } .m-b-4 { margin-bottom: 4px; }
    .p-0 { padding: 0 !important; } .m-0 { margin: 0 !important; }
    .p-24 { padding: 24px; @media (max-width: 480px) { padding: 16px; } }
    .p-b-16 { padding-bottom: 16px; }
    .p-t-20 { padding-top: 20px; } .p-x-24 { padding-left: 24px; padding-right: 24px; @media (max-width: 480px) { padding-left: 16px; padding-right: 16px; } }
    .p-y-16 { padding-top: 16px; padding-bottom: 16px; }
    .f-s-12 { font-size: 12px; } .f-s-18 { font-size: 18px; }
    .f-w-600 { font-weight: 600; } .f-w-700 { font-weight: 700; }
    .icon-13 { width: 13px; height: 13px; }
    .icon-15 { width: 15px; height: 15px; }
    .icon-16 { width: 16px; height: 16px; }
    .icon-18 { width: 18px; height: 18px; }
    .icon-20 { width: 20px; height: 20px; }
    .icon-22 { width: 22px; height: 22px; }
    .icon-32 { width: 32px; height: 32px; }

    ::ng-deep .custom-tab-group {
      .mat-mdc-tab-header {
        border-bottom: 1px solid rgba(0,0,0,0.08);
        background: rgba(0,0,0,0.01);
      }
      .mat-mdc-tab-body-wrapper {
        padding: 0;
      }
    }

    @media (max-width: 576px) {
      .dialog-container { max-width: 100%; height: 100vh; max-height: 100vh; border-radius: 0; }
      .dialog-scroll-content { max-height: calc(100vh - 180px); }
      .p-x-24 { padding-left: 16px; padding-right: 16px; }
      .p-24 { padding: 16px; }
    }

    :host-context(.dark-theme) {
      .profile-banner { background: rgba(var(--brand-primary-rgb),0.06); }
      .dialog-footer { background: rgba(0,0,0,0.12); }
      .detail-label { color: #94a3b8; }
      .detail-value { color: #f8fafc; }
      .close-action-btn { background: var(--dark-hoverbgcolor) !important; color: #f8fafc !important; }
      .status-badge {
        &.ACTIVE   { background: rgba(19,222,185,0.2); color: #80f1d4; }
        &.INACTIVE { background: rgba(250,137,107,0.2); color: #ffab91; }
      }
      ::ng-deep .custom-tab-group .mat-mdc-tab-header {
        border-bottom-color: rgba(255,255,255,0.1);
        background: rgba(255,255,255,0.02);
      }
    }
  `]
})
export class CompanyDetailDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<CompanyDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { company: Company; onToggleStatus: (c: Company) => void }
  ) {}

  get company(): Company { return this.data.company; }

  close(): void { this.dialogRef.close(); }

  toggleStatus(): void {
    this.data.onToggleStatus(this.company);
    this.dialogRef.close('statusChanged');
  }

  getAvatar(id?: number): string {
    if (!id) return '/assets/images/profile/user-1.jpg';
    return `/assets/images/profile/user-${(id % 4) + 1}.jpg`;
  }
}

