import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '../../../core/services/notification.service';
import { ReferralService } from '../../../core/services/referral.service';
import { MasterDataService } from '../../../core/services/master-data.service';
import { AddReferralDialogComponent } from './add-referral-dialog/add-referral-dialog.component';
import { ReferralDetailDialogComponent } from './referral-detail-dialog/referral-detail-dialog.component';
import { TableColumn, TableFilterChangeEvent, TableFilterOption } from '../data-table/data-table.models';
import { createSearchPredicate, encodeSearch } from '../data-table/table-filter.util';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-referrals',
  template: `
    <div class="referrals-page-container">
      <!-- Page Header -->
      <div class="page-head m-b-20">
        <div>
          <div class="eyebrow">Organization</div>
          <h1 class="page-title">Referrals Directory</h1>
          <p class="page-sub">Manage partners, influencers, and track conversion metrics.</p>
        </div>
      </div>

      <!-- KPI Summary Bar -->
      <div class="kpi-grid m-b-24">
        <!-- Card 1: Total Referral Partners -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Referral Partners</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-dark">{{ totalReferralsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-primary text-primary">
              <i-tabler name="share" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-primary f-w-600">Active influencers</span> & partners
          </div>
        </div>

        <!-- Card 2: Active Channels -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Active Channels</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-success">{{ activeReferralsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-success text-success">
              <i-tabler name="circle-check" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-success f-w-600">Active status</span> partners
          </div>
        </div>

        <!-- Card 3: Generated Leads -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Referred Leads</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-indigo">{{ totalReferredLeadsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-indigo text-indigo">
              <i-tabler name="users-group" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-indigo f-w-600">Total volume</span> driven
          </div>
        </div>

        <!-- Card 4: Converted Students -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Converted Registrations</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-warning">{{ totalReferredRegisteredCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-warning text-warning">
              <i-tabler name="user-check" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-warning f-w-600">Enrolled conversions</span>
          </div>
        </div>
      </div>

      <mat-card class="cardWithShadow">
        <mat-card-header class="d-flex align-items-center justify-content-between p-x-24 p-y-16">
          <mat-card-title>
            <h5 class="mat-headline-6 f-w-600 m-b-0">{{ 'referrals.title' | translate }}</h5>
          </mat-card-title>

          <div class="header-actions d-flex align-items-center gap-12">
            <div class="search-box">
              <i-tabler name="search" class="icon-16 search-icon"></i-tabler>
              <input (keyup)="applySearchFilter($event)" [placeholder]="'referrals.searchPlaceholder' | translate" class="search-input" />
            </div>

            <div class="view-mode-toggle d-flex align-items-center">
              <button (click)="viewMode = 'table'" class="toggle-btn" [class.active]="viewMode === 'table'" style="border: none; border-radius: 6px;">
                <i-tabler name="list" class="icon-18"></i-tabler>
              </button>
              <button (click)="viewMode = 'card'" class="toggle-btn" [class.active]="viewMode === 'card'" style="border: none; border-radius: 6px;">
                <i-tabler name="layout-grid" class="icon-18"></i-tabler>
              </button>
            </div>

            <button mat-flat-button color="primary" class="d-flex align-items-center desktop-add-btn" (click)="addReferral()">
              <i-tabler name="plus" class="icon-18 m-r-4"></i-tabler>
              {{ 'referrals.addReferral' | translate }}
            </button>
          </div>
        </mat-card-header>

        <mat-card-content class="p-0">
          <div *ngIf="isLoading" class="d-flex align-items-center justify-content-center p-y-40">
            <mat-spinner diameter="40"></mat-spinner>
          </div>

          <ng-container *ngIf="!isLoading">
            <!-- Table View -->
            <div *ngIf="viewMode === 'table'" class="view-container">
              <app-data-table
                [columns]="tableColumns"
                [mobileColumns]="['type', 'branch', 'leads', 'registered', 'status']"
                [rows]="dataSource.filteredData"
                trackByKey="id"
                [clickableRows]="true"
                emptyMessage="Try adjusting your filters or add a new referral."
                exportFileName="referrals"
                [filterOptions]="filterOptionsMap"
                (filterChange)="onTableFilterChange($event)"
                (rowClick)="viewDetails($event)"
              >
                <ng-template appCellDef="referralName" let-element="row">
                  <div class="d-flex align-items-center">
                    <img [src]="getAvatar(element)" class="rounded-circle m-r-12 object-cover avatar-animated" width="40" height="40" />
                    <span class="f-w-600 d-block text-dark f-s-14">{{ element.referralName }}</span>
                  </div>
                </ng-template>

                <ng-template appRowActions let-element="row">
                  <button mat-icon-button [matMenuTriggerFor]="menu" class="text-muted">
                    <i-tabler name="dots" class="icon-18"></i-tabler>
                  </button>
                  <mat-menu #menu="matMenu" class="cardWithShadow">
                    <button mat-menu-item (click)="viewDetails(element)">
                      <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                      <span>{{ 'leads.viewDetails' | translate }}</span>
                    </button>
                    <button mat-menu-item (click)="editReferral(element)">
                      <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                      <span>{{ 'referrals.editReferral' | translate }}</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() === 'ACTIVE'" class="text-danger" (click)="toggleStatus(element)">
                      <i-tabler name="ban" class="icon-16 m-r-8 text-danger"></i-tabler>
                      <span>{{ 'common.deactivate' | translate }}</span>
                    </button>
                    <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() !== 'ACTIVE'" (click)="toggleStatus(element)">
                      <i-tabler name="check" class="icon-16 m-r-8 text-success"></i-tabler>
                      <span>{{ 'common.activate' | translate }}</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="text-danger" (click)="deleteReferral(element)">
                      <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                      <span>{{ 'common.delete' | translate }}</span>
                    </button>
                  </mat-menu>
                </ng-template>
              </app-data-table>
            </div>

            <!-- Card View -->
            <div *ngIf="viewMode === 'card'" class="card-grid view-container p-24">
              <mat-card *ngFor="let element of referrals" class="referral-card cardWithShadow cursor-pointer" (click)="viewDetails(element)">
                <mat-card-content class="p-16">
                  <div class="d-flex align-items-center m-b-16">
                    <img [src]="getAvatar(element)" class="rounded-circle m-r-12 object-cover avatar-animated" width="48" height="48" />
                    <div>
                      <h6 class="mat-subtitle-1 f-w-600 m-b-0">{{ element.referralName }}</h6>
                      <span class="status-badge mt-1 d-inline-block" [ngClass]="(element.status || '').toLowerCase()">{{ ((element.status || '').toUpperCase() === 'ACTIVE' ? 'common.active' : 'common.inactive') | translate }}</span>
                    </div>
                    <div class="m-l-auto">
                      <button mat-icon-button [matMenuTriggerFor]="cardMenu" class="text-muted" (click)="$event.stopPropagation()">
                        <i-tabler name="dots-vertical" class="icon-18"></i-tabler>
                      </button>
                      <mat-menu #cardMenu="matMenu" class="cardWithShadow">
                        <button mat-menu-item (click)="viewDetails(element)">
                          <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                          <span>{{ 'leads.viewDetails' | translate }}</span>
                        </button>
                        <button mat-menu-item (click)="editReferral(element)">
                          <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                          <span>{{ 'referrals.editReferral' | translate }}</span>
                        </button>
                        <mat-divider></mat-divider>
                        <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() === 'ACTIVE'" class="text-danger" (click)="toggleStatus(element)">
                          <i-tabler name="ban" class="icon-16 m-r-8 text-danger"></i-tabler>
                          <span>{{ 'common.deactivate' | translate }}</span>
                        </button>
                        <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() !== 'ACTIVE'" (click)="toggleStatus(element)">
                          <i-tabler name="check" class="icon-16 m-r-8 text-success"></i-tabler>
                          <span>{{ 'common.activate' | translate }}</span>
                        </button>
                        <mat-divider></mat-divider>
                        <button mat-menu-item class="text-danger" (click)="deleteReferral(element)">
                          <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                          <span>{{ 'common.delete' | translate }}</span>
                        </button>
                      </mat-menu>
                    </div>
                  </div>

                  <div class="d-flex align-items-center justify-content-between m-b-12">
                    <span class="f-s-13 text-muted d-flex align-items-center"><i-tabler name="badge" class="icon-16 m-r-4"></i-tabler> {{ formatType(element.referralType) }}</span>
                    <span class="f-s-13 text-muted d-flex align-items-center"><i-tabler name="building" class="icon-16 m-r-4"></i-tabler> {{ element.branchName || '—' }}</span>
                  </div>

                  <div class="d-flex align-items-center justify-content-between m-b-16">
                    <span class="f-s-13 text-muted">{{ 'nav.leads' | translate }}: <span class="text-dark f-w-500">{{ element.userCounts?.leadsCount || 0 }}</span></span>
                    <span class="f-s-13 text-muted">{{ 'referrals.colRegistered' | translate }}: <span class="text-dark f-w-500">{{ element.userCounts?.registeredCount || 0 }}</span></span>
                  </div>
                </mat-card-content>
              </mat-card>

              <div *ngIf="referrals.length === 0" class="empty-state d-flex flex-column align-items-center justify-content-center p-y-48" style="grid-column: 1/-1">
                <i-tabler name="user-off" class="icon-48 text-muted m-b-12"></i-tabler>
                <h6 class="mat-subtitle-1 text-muted m-b-4">{{ 'referrals.noReferralsFound' | translate }}</h6>
                <p class="f-s-13 text-muted">{{ 'referrals.adjustFilters' | translate }}</p>
              </div>
            </div>
          </ng-container>

          <mat-paginator
            [length]="totalElements"
            [pageSizeOptions]="[5, 10, 15, 25]"
            [pageSize]="pageSize"
            (page)="onPageChange($event)"
            showFirstLastButtons
            class="p-y-12">
          </mat-paginator>
        </mat-card-content>
      </mat-card>
    </div>

    <!-- Mobile FAB -->
    <button mat-fab color="primary" class="referral-mobile-fab" (click)="addReferral()" [attr.aria-label]="'referrals.addReferral' | translate">
      <i-tabler name="plus" class="icon-24"></i-tabler>
    </button>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .referrals-page-container {
      padding: 24px 28px 48px;
      max-width: 1680px;
      margin: 0 auto;
      box-sizing: border-box;

      @media (max-width: 1200px) {
        padding: 20px 20px 40px;
      }

      @media (max-width: 768px) {
        padding: 16px 14px calc(84px + env(safe-area-inset-bottom, 0px));
      }

      @media (max-width: 480px) {
        padding: 12px 10px calc(80px + env(safe-area-inset-bottom, 0px));
      }
    }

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
    .bg-light-primary { background-color: rgba(93, 135, 254, 0.12); }
    .bg-light-success { background-color: rgba(19, 222, 185, 0.12); }
    .bg-light-indigo { background-color: rgba(99, 102, 241, 0.12); }
    .bg-light-warning { background-color: rgba(255, 174, 31, 0.12); }

    .text-primary { color: #5d87ff !important; }
    .text-success { color: #13deb9 !important; }
    .text-indigo { color: #6366f1 !important; }
    .text-warning { color: #ffae1f !important; }

    :host-context(.dark-theme) {
      .kpi-card {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
      }
      .kpi-value { color: #f8fafc !important; }
    }

    .page-head {
      .page-title {
        font-size: clamp(20px, 2.2vw, 28px);
        font-weight: 800;
        color: #1a1d23;
        line-height: 1.25;
        letter-spacing: -0.5px;
        margin-bottom: 4px;
      }
      .page-sub { font-size: 13px; color: #718096; margin-bottom: 0; }
      .eyebrow {
        font-size: 11px;
        font-weight: 700;
        color: #8a94a6;
        text-transform: uppercase;
        letter-spacing: 1.2px;
        margin-bottom: 4px;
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
    .view-container { animation: fadeIn 0.4s ease-in-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 20px;
      padding: 20px !important;
      @media (max-width: 768px) { gap: 14px; padding: 14px !important; }
      @media (max-width: 576px) { grid-template-columns: 1fr; gap: 12px; padding: 12px 8px !important; }
    }
    .referral-card {
      border-radius: 12px;
      border: 1px solid var(--border, #e5e9f0);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;
      &:hover { transform: translateY(-3px); box-shadow: 0 8px 18px rgba(0,0,0,0.06) !important; }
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
        &.active { background-color: var(--brand-primary, #14213D); color: #ffffff; }
        &:hover:not(.active) { background-color: #f1f5f9; }
      }
    }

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
      .search-icon { color: #64748b; margin-right: 8px; flex-shrink: 0; }
      .search-input { border: none; background: transparent; outline: none; width: 100%; font-size: 13px; color: #1e293b; &::placeholder { color: #94a3b8; } }
    }

    .avatar-animated { transition: transform 0.3s ease; }
    .referral-card:hover .avatar-animated { transform: scale(1.1) rotate(5deg); animation: gentle-bounce 1s infinite alternate ease-in-out; }
    @keyframes gentle-bounce { 0% { transform: scale(1.1) rotate(3deg) translateY(0); } 100% { transform: scale(1.1) rotate(7deg) translateY(-3px); } }

    .status-badge {
      display: inline-flex; align-items: center; justify-content: center; padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 6px; text-transform: capitalize;
      &.active { background-color: rgba(19, 222, 185, 0.1); color: #13deb9; }
      &.inactive { background-color: rgba(250, 137, 107, 0.1); color: #fa896b; }
    }

    .gap-12 { gap: 12px; } .m-r-12 { margin-right: 12px; } .m-r-8 { margin-right: 8px; } .m-r-6 { margin-right: 6px; } .m-r-4 { margin-right: 4px; } .m-l-4 { margin-left: 4px; } .m-l-auto { margin-left: auto; } .m-b-16 { margin-bottom: 16px; } .m-b-0 { margin-bottom: 0; } .p-0 { padding: 0 !important; } .p-x-16 { padding-left: 16px; padding-right: 16px; } .p-y-10 { padding-top: 10px; padding-bottom: 10px; }

    /* Mobile FAB */
    .referral-mobile-fab {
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

    :host-context(.dark-theme) {
      .search-box { background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); .search-input { color: #f8fafc; } }
      .view-mode-toggle { background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); .toggle-btn { color: #94a3b8; &.active { background-color: var(--brand-primary); color: #ffffff; } &:hover:not(.active) { background-color: var(--dark-hoverbgcolor); } } }
      .status-badge {
        &.active { background-color: rgba(19, 222, 185, 0.2); color: #80f1d4; }
        &.inactive { background-color: rgba(250, 137, 107, 0.2); color: #ffab91; }
      }
    }
  `]
})
export class ReferralsComponent implements OnInit, AfterViewInit {
  viewMode: 'table' | 'card' = 'table';

  tableColumns: TableColumn<any>[] = [
    { key: 'referralName', header: 'Referral Name', type: 'custom' },
    {
      key: 'type', header: 'Type', type: 'text', valueFn: r => this.formatType(r.referralType), maxWidth: '140px',
      filter: { type: 'select', serverKey: 'referralType', getValue: r => r.referralType },
    },
    {
      key: 'branch', header: 'Branch', type: 'text', valueFn: r => r.branchName || '—', maxWidth: '140px',
      filter: { type: 'select', serverKey: 'branchId', getValue: r => (r.branchId != null ? String(r.branchId) : '') },
    },
    {
      key: 'status', header: 'Status', type: 'pill',
      valueFn: r => this.titleCase(r.status),
      classFn: r => this.statusPillClass(r.status),
      filter: { type: 'select', options: [{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }], getValue: r => (r.status || 'ACTIVE').toUpperCase() },
    },
    { key: 'leads', header: 'Leads', type: 'text', valueFn: r => String(r.userCounts?.leadsCount || 0), align: 'right', maxWidth: '70px' },
    { key: 'registered', header: 'Registered', type: 'text', valueFn: r => String(r.userCounts?.registeredCount || 0), align: 'right', maxWidth: '90px' },
    { key: 'actions', header: 'Actions', type: 'actions', align: 'right' },
  ];

  private searchText = '';

  dataSource = new MatTableDataSource<any>([]);

  referrals: any[] = [];
  branches: any[] = [];
  referralTypes: string[] = [];

  selectedBranchId: number | null = null;
  selectedType: string | null = null;

  totalElements = 0;
  pageSize = 10;
  currentPage = 0;
  isLoading = false;

  get totalReferralsCount(): number {
    return this.totalElements || this.referrals?.length || 0;
  }

  get activeReferralsCount(): number {
    return this.referrals ? this.referrals.filter(r => (r.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length : 0;
  }

  get totalReferredLeadsCount(): number {
    return this.referrals ? this.referrals.reduce((acc, r) => acc + (r.userCounts?.leadsCount || r.leadsCount || 0), 0) : 0;
  }

  get totalReferredRegisteredCount(): number {
    return this.referrals ? this.referrals.reduce((acc, r) => acc + (r.userCounts?.registeredCount || r.registeredCount || 0), 0) : 0;
  }

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private notificationService: NotificationService,
    private referralService: ReferralService,
    private masterDataService: MasterDataService,
    private dialog: MatDialog,
    private translate: TranslateService
  ) {
    this.dataSource.filterPredicate = createSearchPredicate();
  }

  ngOnInit(): void {
    this.loadMasterData();
    this.loadReferrals();
  }

  ngAfterViewInit(): void {}

  loadMasterData(): void {
    this.masterDataService.getBranches(true).subscribe({
      next: (res) => { if (res?.data) this.branches = res.data; }
    });
    this.referralService.getReferralTypes().subscribe({
      next: (types) => { this.referralTypes = types || []; }
    });
  }

  getAvatar(referral: any): string {
    if (referral.avatar) return referral.avatar;
    const id = referral.id || Math.floor(Math.random() * 4) + 1;
    const avatarIndex = (id % 4) + 1;
    return `/assets/images/profile/user-${avatarIndex}.jpg`;
  }

  loadReferrals(): void {
    this.isLoading = true;
    this.referralService.getReferrals(this.currentPage, this.pageSize, this.selectedType, this.selectedBranchId).subscribe({
      next: (res) => {
        const rawList = res?.content ?? res?.data?.content ?? res?.data ?? res ?? [];
        this.referrals = Array.isArray(rawList) ? rawList.map(r => this.mapReferral(r)) : [];
        this.dataSource.data = this.referrals;
        this.totalElements = res?.totalElements ?? res?.data?.totalElements ?? this.referrals.length;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load referrals', err);
        this.notificationService.showErrorToast(this.translate.instant('referrals.toast.loadFailed'), this.translate.instant('employees.toast.errorTitle'));
        this.isLoading = false;
      }
    });
  }

  mapReferral(r: any): any {
    const name = r.name || r.firstName ? `${r.firstName || ''} ${r.lastName || ''}`.trim() : 'Unknown';
    return {
      ...r,
      referralName: name,
      branchName: r.branch?.name || null,
      branchId: r.branch?.id || null
    };
  }

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadReferrals();
  }

  onFilterChange(): void {
    this.currentPage = 0;
    if (this.paginator) {
      this.paginator.pageIndex = 0;
    }
    this.loadReferrals();
  }

  /** Async-loaded option lists for the 'type'/'branch' header filters — see tableColumns. */
  get filterOptionsMap(): Record<string, TableFilterOption[]> {
    return {
      type: this.referralTypes.map(t => ({ value: t, label: this.formatType(t) })),
      branch: this.branches.map(b => ({ value: String(b.id), label: b.name })),
    };
  }

  /**
   * The table filters every column client-side on its own. 'type' and 'branch'
   * additionally carry a serverKey (see tableColumns), so when either changes
   * we also refetch from the API with the same params the old bespoke branch/
   * type filter menus used — same getReferrals(page, size, type, branchId) call,
   * just driven by the column header now instead of a separate toolbar menu.
   */
  onTableFilterChange(event: TableFilterChangeEvent): void {
    if (event.cleared) {
      this.selectedType = null;
      this.selectedBranchId = null;
      this.onFilterChange();
      return;
    }
    if (event.serverKey === 'referralType') {
      this.selectedType = event.filters['type'] ?? null;
      this.onFilterChange();
    } else if (event.serverKey === 'branchId') {
      const branchValue = event.filters['branch'];
      this.selectedBranchId = branchValue ? Number(branchValue) : null;
      this.onFilterChange();
    }
  }

  applySearchFilter(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
    this.dataSource.filter = encodeSearch(this.searchText);
  }

  formatType(type: string): string {
    if (!type) return '—';
    return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }

  titleCase(value?: string | null): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }

  statusPillClass(status?: string | null): string {
    switch ((status || '').toLowerCase()) {
      case 'active': return 'pill--success';
      case 'inactive': return 'pill--danger';
      default: return 'pill--neutral';
    }
  }

  addReferral(): void {
    const dialogRef = this.dialog.open(AddReferralDialogComponent, {
      width: '650px',
      maxWidth: '95vw',
      panelClass: 'dialog-container-custom'
    });
    dialogRef.afterClosed().subscribe(res => {
      if (res) this.loadReferrals();
    });
  }

  viewDetails(referral: any): void {
    const dialogRef = this.dialog.open(ReferralDetailDialogComponent, {
      data: { referral },
      width: '650px',
      maxWidth: '95vw',
      panelClass: 'dialog-container-custom'
    });
    dialogRef.afterClosed().subscribe(res => {
      if (res === 'edit') this.editReferral(referral);
      else if (res === 'toggle') this.toggleStatus(referral);
    });
  }

  editReferral(referral: any): void {
    const dialogRef = this.dialog.open(AddReferralDialogComponent, {
      data: referral,
      width: '650px',
      maxWidth: '95vw',
      panelClass: 'dialog-container-custom'
    });
    dialogRef.afterClosed().subscribe(res => {
      if (res) this.loadReferrals();
    });
  }

  toggleStatus(referral: any): void {
    if (!referral.id) return;
    const currentStatus = (referral.status || 'ACTIVE').toUpperCase();
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionText = newStatus === 'ACTIVE' ? 'activate' : 'deactivate';

    this.referralService.toggleStatus(referral.id, newStatus).subscribe({
      next: () => {
        this.notificationService.showSuccessToast(
          this.translate.instant(newStatus === 'ACTIVE' ? 'employees.toast.activated' : 'employees.toast.deactivated'),
          this.translate.instant('employees.toast.statusUpdated')
        );
        this.loadReferrals();
      },
      error: (err) => {
        console.error('Failed to update status', err);
        this.notificationService.showErrorToast(
          this.translate.instant(newStatus === 'ACTIVE' ? 'employees.toast.activateFailed' : 'employees.toast.deactivateFailed'),
          this.translate.instant('employees.toast.errorTitle')
        );
      }
    });
  }

  deleteReferral(referral: any): void {
    if (!referral.id) return;
    this.notificationService.showErrorPopup(
      this.translate.instant('referrals.confirmDeleteMessage', { name: referral.referralName }),
      this.translate.instant('referrals.confirmDeleteTitle'),
      this.translate.instant('common.delete')
    ).subscribe(confirmed => {
      if (confirmed) {
        this.referralService.deleteReferral(referral.id).subscribe({
          next: () => {
            this.notificationService.showSuccessToast(this.translate.instant('referrals.toast.deleted'), this.translate.instant('leads.toast.deleted'));
            this.loadReferrals();
          },
          error: (err) => {
            console.error('Failed to delete referral', err);
            this.notificationService.showErrorToast(this.translate.instant('referrals.toast.deleteFailed'), this.translate.instant('employees.toast.errorTitle'));
          }
        });
      }
    });
  }
}
