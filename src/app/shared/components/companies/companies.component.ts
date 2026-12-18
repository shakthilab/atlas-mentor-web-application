import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { MasterDataService } from '../../../core/services/master-data.service';
import { environment } from '../../../../environments/environment';
import { CompanyDetailDialogComponent } from './company-detail-dialog/company-detail-dialog.component';
import { AddCompanyDialogComponent } from './add-company-dialog/add-company-dialog.component';
import { TableColumn, TableFilterChangeEvent, TableFilterOption } from '../data-table/data-table.models';
import { createSearchPredicate, encodeSearch } from '../data-table/table-filter.util';
import { TranslateService } from '@ngx-translate/core';

export interface Company {
  id: number;
  companyName: string;
  logo: string;
  industry: string;
  location: string;
  website: string;
  status: string;
  branchName?: string | null;
  branchId?: number | null;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  mobileCountryCodeId?: number | null;
  totalStaffs?: number;
  totalStudents?: number;
  assignedTo?: any;
  firstName?: string | null;
  lastName?: string | null;
}

export interface BranchOption {
  id: number;
  name: string;
}

@Component({
  selector: 'app-companies',
  template: `
    <div class="companies-page-container">
      <!-- Page Header -->
      <div class="page-head m-b-20">
        <div>
          <div class="eyebrow">Organization</div>
          <h1 class="page-title">Companies Directory</h1>
          <p class="page-sub">Manage and view all registered partner companies and organizations.</p>
        </div>
      </div>

      <!-- KPI Summary Bar -->
      <div class="kpi-grid m-b-24">
        <!-- Card 1: Total Companies -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Partner Companies</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-dark">{{ totalCompaniesCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-primary text-primary">
              <i-tabler name="building" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-primary f-w-600">Registered partners</span>
          </div>
        </div>

        <!-- Card 2: Active Alliances -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Active Partners</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-success">{{ activeCompaniesCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-success text-success">
              <i-tabler name="circle-check" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-success f-w-600">Active status</span> partners
          </div>
        </div>

        <!-- Card 3: Partner Staff -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Partner Staff</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-indigo">{{ totalPartnerStaffCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-indigo text-indigo">
              <i-tabler name="users" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-indigo f-w-600">Partner workforce</span>
          </div>
        </div>

        <!-- Card 4: Partner Students -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Partner Students</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-warning">{{ totalPartnerStudentsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-warning text-warning">
              <i-tabler name="school" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-warning f-w-600">Total enrolled</span> via partners
          </div>
        </div>
      </div>

      <mat-card class="cardWithShadow">
        <mat-card-header class="d-flex align-items-center justify-content-between p-x-24 p-y-16">
          <mat-card-title>
            <h5 class="mat-headline-6 f-w-600 m-b-0">{{ 'companies.title' | translate }}</h5>
          </mat-card-title>
          <div class="header-actions d-flex align-items-center gap-12">
            <div class="search-box">
              <i-tabler name="search" class="icon-16 search-icon"></i-tabler>
              <input (keyup)="applyFilter($event)" [placeholder]="'companies.searchPlaceholder' | translate" class="search-input" />
            </div>
            <div class="view-mode-toggle d-flex align-items-center">
              <button (click)="viewMode = 'table'" class="toggle-btn" [class.active]="viewMode === 'table'">
                <i-tabler name="list" class="icon-18"></i-tabler>
              </button>
              <button (click)="viewMode = 'card'" class="toggle-btn" [class.active]="viewMode === 'card'">
                <i-tabler name="layout-grid" class="icon-18"></i-tabler>
              </button>
            </div>
            <button mat-flat-button color="primary" class="d-flex align-items-center desktop-add-btn" (click)="addCompany()">
              <i-tabler name="plus" class="icon-18 m-r-4"></i-tabler>
              {{ 'companies.addCompany' | translate }}
            </button>
          </div>
        </mat-card-header>

        <mat-card-content class="p-0">
          <!-- Loading Spinner -->
          <div *ngIf="isLoading" class="d-flex align-items-center justify-content-center p-y-40">
            <mat-spinner diameter="40"></mat-spinner>
          </div>

          <ng-container *ngIf="!isLoading">
            <!-- Table View -->
            <div *ngIf="viewMode === 'table'" class="view-container">
              <app-data-table
                [columns]="tableColumns"
                [mobileColumns]="['industry', 'branch', 'location', 'website', 'status']"
                [rows]="dataSource.filteredData"
                trackByKey="id"
                [clickableRows]="true"
                emptyMessage="Get started by adding your first company."
                noFilterResultsMessage="No companies match the selected filters."
                exportFileName="companies"
                [filterOptions]="filterOptionsMap"
                (filterChange)="onTableFilterChange($event)"
                (rowClick)="viewDetails($event)"
              >
                <ng-template appCellDef="companyName" let-element="row">
                  <div class="d-flex align-items-center">
                    <div class="company-avatar m-r-12 d-flex align-items-center justify-content-center">
                      <i-tabler name="building-store" class="icon-20 text-primary"></i-tabler>
                    </div>
                    <span class="f-w-600 d-block text-dark f-s-14">{{ element.companyName }}</span>
                  </div>
                </ng-template>

                <ng-template appCellDef="branch" let-element="row">
                  <span class="branch-badge f-s-12" *ngIf="element.branchName">{{ element.branchName }}</span>
                  <span class="text-muted f-s-13" *ngIf="!element.branchName">—</span>
                </ng-template>

                <ng-template appCellDef="website" let-element="row">
                  <a *ngIf="element.website" [href]="'https://' + element.website" target="_blank" class="text-primary f-s-13" (click)="$event.stopPropagation()">{{ element.website }}</a>
                  <span *ngIf="!element.website" class="text-muted f-s-13">—</span>
                </ng-template>

                <ng-template appRowActions let-element="row">
                  <button mat-icon-button [matMenuTriggerFor]="menu" class="text-muted">
                    <i-tabler name="dots" class="icon-18"></i-tabler>
                  </button>
                  <mat-menu #menu="matMenu" class="cardWithShadow">
                    <button mat-menu-item (click)="viewDetails(element)">
                      <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                      <span>View details</span>
                    </button>
                    <button mat-menu-item (click)="editCompany(element)">
                      <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                      <span>Edit company</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() === 'ACTIVE'" class="text-danger" (click)="toggleStatus(element)">
                      <i-tabler name="ban" class="icon-16 m-r-8 text-danger"></i-tabler>
                      <span>Deactivate</span>
                    </button>
                    <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() !== 'ACTIVE'" (click)="toggleStatus(element)">
                      <i-tabler name="check" class="icon-16 m-r-8 text-success"></i-tabler>
                      <span>Activate</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="text-danger" (click)="deleteCompany(element)">
                      <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                      <span>Delete</span>
                    </button>
                  </mat-menu>
                </ng-template>
              </app-data-table>
            </div>

            <!-- Card View -->
            <div *ngIf="viewMode === 'card'" class="card-grid view-container p-24">
              <mat-card *ngFor="let element of companies" class="company-card cardWithShadow cursor-pointer" (click)="viewDetails(element)">
                <mat-card-content class="p-16">
                  <div class="d-flex align-items-center m-b-16">
                    <div class="company-avatar m-r-12 d-flex align-items-center justify-content-center">
                      <i-tabler name="building-store" class="icon-24 text-primary"></i-tabler>
                    </div>
                    <div>
                      <h6 class="mat-subtitle-1 f-w-600 m-b-0">{{ element.companyName }}</h6>
                      <span class="status-badge mt-1 d-inline-block" [ngClass]="element.status.toLowerCase()">{{ ((element.status || 'ACTIVE').toUpperCase() === 'ACTIVE' ? 'common.active' : 'common.inactive') | translate }}</span>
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
                        <button mat-menu-item (click)="editCompany(element)">
                          <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                          <span>{{ 'companies.editCompany' | translate }}</span>
                        </button>
                        <mat-divider></mat-divider>
                        <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() === 'ACTIVE'" class="text-danger" (click)="toggleStatus(element); $event.stopPropagation()">
                          <i-tabler name="ban" class="icon-16 m-r-8 text-danger"></i-tabler>
                          <span>{{ 'common.deactivate' | translate }}</span>
                        </button>
                        <button mat-menu-item *ngIf="(element.status || 'ACTIVE').toUpperCase() !== 'ACTIVE'" (click)="toggleStatus(element); $event.stopPropagation()">
                          <i-tabler name="check" class="icon-16 m-r-8 text-success"></i-tabler>
                          <span>{{ 'common.activate' | translate }}</span>
                        </button>
                        <mat-divider></mat-divider>
                        <button mat-menu-item class="text-danger" (click)="deleteCompany(element); $event.stopPropagation()">
                          <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                          <span>{{ 'common.delete' | translate }}</span>
                        </button>
                      </mat-menu>
                    </div>
                  </div>

                  <div *ngIf="element.industry" class="d-flex align-items-center m-b-10">
                    <span class="f-s-13 text-muted d-flex align-items-center">
                      <i-tabler name="briefcase" class="icon-16 m-r-4"></i-tabler> {{ element.industry }}
                    </span>
                  </div>

                  <div *ngIf="element.location" class="d-flex align-items-start m-b-10">
                    <i-tabler name="map-pin" class="icon-16 m-r-4" style="flex-shrink:0; margin-top:2px;"></i-tabler>
                    <span class="f-s-13 text-muted line-clamp-2-mobile">{{ element.location }}</span>
                  </div>

                  <div *ngIf="element.branchName" class="d-flex align-items-center m-b-10">
                    <span class="f-s-13 text-muted d-flex align-items-center">
                      <i-tabler name="building" class="icon-16 m-r-4"></i-tabler>
                      <span class="branch-badge f-s-12 m-l-4">{{ element.branchName }}</span>
                    </span>
                  </div>

                  <mat-divider class="m-b-12"></mat-divider>
                  <div class="d-flex align-items-center justify-content-between text-muted f-s-12">
                    <a *ngIf="element.website" [href]="'https://' + element.website" target="_blank" class="text-primary f-s-13 d-flex align-items-center" (click)="$event.stopPropagation()">
                      <i-tabler name="world" class="icon-14 m-r-4"></i-tabler> {{ element.website }}
                    </a>
                    <span *ngIf="!element.website" class="text-muted f-s-13">{{ 'companies.noWebsiteListed' | translate }}</span>
                  </div>
                </mat-card-content>
              </mat-card>

              <!-- Empty state for card view -->
              <div *ngIf="companies.length === 0" class="empty-state d-flex flex-column align-items-center justify-content-center p-y-48" style="grid-column: 1/-1">
                <i-tabler name="building-off" class="icon-48 text-muted m-b-12"></i-tabler>
                <h6 class="mat-subtitle-1 text-muted m-b-4">{{ 'companies.noCompaniesFound' | translate }}</h6>
                <p class="f-s-13 text-muted">{{ (selectedBranchId !== null ? 'companies.noMatchBranchFilter' : 'companies.getStarted') | translate }}</p>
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
    <button mat-fab color="primary" class="company-mobile-fab" (click)="addCompany()" [attr.aria-label]="'companies.addCompany' | translate">
      <i-tabler name="plus" class="icon-24"></i-tabler>
    </button>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .companies-page-container {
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
    .company-mobile-fab {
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

    .cursor-pointer { cursor: pointer; }

    .company-avatar {
      width: 40px; height: 40px; flex-shrink: 0; border-radius: 50%;
      background: rgba(var(--brand-primary-rgb), 0.1);
    }

    .view-container { animation: fadeIn 0.4s ease-in-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; @media (max-width: 576px) { grid-template-columns: 1fr; padding: 16px !important; } }
    .company-card { transition: transform 0.2s ease, box-shadow 0.2s ease; &:hover { transform: translateY(-4px); box-shadow: 0 10px 20px rgba(0,0,0,0.08) !important; } }

    .view-mode-toggle {
      background-color: #ffffff; border-radius: 6px; border: 1px solid #e2e8f0; display: flex; overflow: hidden;
      .toggle-btn {
        width: 42px; height: 36px; padding: 0; display: flex; align-items: center; justify-content: center;
        color: #64748b; background: transparent; border: none; cursor: pointer; transition: all 0.2s ease;
        &.active { background-color: var(--brand-primary); color: #ffffff; }
        &:hover:not(.active) { background-color: #f1f5f9; }
      }
    }

    .branch-badge {
      background: rgba(var(--brand-primary-rgb), 0.12); color: var(--brand-primary);
      border-radius: 4px; padding: 3px 8px; font-weight: 600;
    }

    .status-badge {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 6px; text-transform: capitalize;
      &.active { background-color: rgba(19, 222, 185, 0.1); color: #13deb9; }
      &.pending { background-color: rgba(255, 174, 31, 0.1); color: #ffae1f; }
      &.inactive { background-color: rgba(250, 137, 107, 0.1); color: #fa896b; }
    }

    .search-box {
      position: relative; display: flex; align-items: center; background-color: #f1f5f9;
      border-radius: 8px; padding: 0 12px; border: 1px solid #e2e8f0; width: 240px; height: 38px; transition: all 0.2s ease-in-out;
      @media (max-width: 576px) { width: calc(100% - 140px); }
      &:focus-within { background-color: #ffffff; border-color: var(--brand-primary); box-shadow: 0 0 0 3px rgba(var(--brand-primary-rgb), 0.1); }
      .search-icon { color: #64748b; margin-right: 8px; }
      .search-input { border: none; background: transparent; outline: none; width: 100%; font-size: 13px; color: #1e293b; &::placeholder { color: #94a3b8; } }
    }

    .empty-state { width: 100%; }
    .gap-12 { gap: 12px; }
    .m-r-12 { margin-right: 12px; } .m-r-8 { margin-right: 8px; } .m-r-4 { margin-right: 4px; } .m-l-4 { margin-left: 4px; }
    .m-b-10 { margin-bottom: 10px; } .m-b-12 { margin-bottom: 12px; } .m-b-16 { margin-bottom: 16px; }
    .p-0 { padding: 0 !important; }
    .text-danger { color: #fa896b !important; }
    .text-success { color: #13deb9 !important; }

    @media (max-width: 576px) {
      .line-clamp-2-mobile {
        display: -webkit-box !important;
        -webkit-line-clamp: 2 !important;
        /* autoprefixer: ignore next */
        -webkit-box-orient: vertical !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: pre-line !important;
        word-break: break-word !important;
      }
    }

    :host-context(.dark-theme) {
      .element-row:hover { background-color: var(--dark-hoverbgcolor); }
      .search-box { background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor); .search-input { color: #f8fafc; } }
      .view-mode-toggle {
        background-color: var(--dark-sidebarbg); border-color: var(--dark-formborderColor);
        .toggle-btn { color: #94a3b8; &.active { background-color: var(--brand-primary); color: #ffffff; } &:hover:not(.active) { background-color: var(--dark-hoverbgcolor); } }
      }
      .status-badge {
        &.active { background-color: rgba(19, 222, 185, 0.2); color: #80f1d4; }
        &.pending { background-color: rgba(255, 174, 31, 0.2); color: #ffe082; }
        &.inactive { background-color: rgba(250, 137, 107, 0.2); color: #ffab91; }
      }
      .company-avatar { background: rgba(var(--brand-primary-rgb), 0.2); }
    }
  `]
})
export class CompaniesComponent implements OnInit, AfterViewInit {
  viewMode: 'table' | 'card' = 'table';

  tableColumns: TableColumn<Company>[] = [
    { key: 'companyName', header: 'Company Name', type: 'custom', filter: { type: 'text', getValue: r => r.companyName || '' } },
    { key: 'industry', header: 'Industry', type: 'text', valueFn: r => r.industry || '—', maxWidth: '140px', filter: { type: 'text' } },
    { key: 'location', header: 'Location', type: 'text', valueFn: r => r.location || '—', maxWidth: '160px', filter: { type: 'text' } },
    { key: 'website', header: 'Website', type: 'custom', maxWidth: '150px', filter: { type: 'text', getValue: r => r.website || '' } },
    {
      key: 'branch', header: 'Branch', type: 'custom',
      filter: { type: 'select', serverKey: 'branchId', getValue: r => (r.branchId != null ? String(r.branchId) : '') },
    },
    {
      key: 'status', header: 'Status', type: 'pill',
      valueFn: r => this.titleCase(r.status),
      classFn: r => this.statusPillClass(r.status),
      filter: {
        type: 'select',
        options: [
          { value: 'ACTIVE', label: 'Active' },
          { value: 'PENDING', label: 'Pending' },
          { value: 'INACTIVE', label: 'Inactive' },
        ],
        getValue: r => (r.status || 'ACTIVE').toUpperCase(),
      },
    },
    { key: 'actions', header: 'Actions', type: 'actions', align: 'right' },
  ];

  private searchText = '';

  companies: Company[] = [];
  dataSource = new MatTableDataSource<Company>([]);
  branches: BranchOption[] = [];

  isLoading = false;
  totalElements = 0;
  pageSize = 10;
  currentPage = 0;
  selectedBranchId: number | null = null;

  get totalCompaniesCount(): number {
    return this.totalElements || this.companies?.length || 0;
  }

  get activeCompaniesCount(): number {
    return this.companies ? this.companies.filter(c => (c.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length : 0;
  }

  get totalPartnerStaffCount(): number {
    return this.companies ? this.companies.reduce((acc, c) => acc + (c.totalStaffs || 0), 0) : 0;
  }

  get totalPartnerStudentsCount(): number {
    return this.companies ? this.companies.reduce((acc, c) => acc + (c.totalStudents || 0), 0) : 0;
  }

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private companyService: CompanyService,
    private masterDataService: MasterDataService,
    private authService: AuthService,
    private notificationService: NotificationService,
    private dialog: MatDialog,
    private translate: TranslateService
  ) {
    this.dataSource.filterPredicate = createSearchPredicate();
  }

  ngOnInit(): void {
    this.loadBranches();
    this.loadCompanies();
  }

  ngAfterViewInit(): void {}

  loadBranches(): void {
    this.masterDataService.getBranches(true).subscribe({
      next: (res) => {
        if (res?.data) {
          this.branches = res.data.map((b: any) => ({ id: b.id, name: b.name }));
        }
      },
      error: (err) => console.error('Failed to load branches for filter', err)
    });
  }

  loadCompanies(): void {
    this.isLoading = true;
    this.companyService.getCompanies(this.currentPage, this.pageSize, this.selectedBranchId).subscribe({
      next: (res) => {
        // Handle various possible paginated response shapes
        const rawList: any[] =
          res?.content ??
          res?.data?.content ??
          (Array.isArray(res?.data) ? res.data : null) ??
          (Array.isArray(res) ? res : []);

        this.companies = rawList.map((c: any) => this.mapCompany(c));
        this.dataSource.data = this.companies;
        this.totalElements =
          res?.totalElements ?? res?.data?.totalElements ?? rawList.length;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load companies', err);
        this.notificationService.showErrorToast(this.translate.instant('companies.toast.loadFailed'), this.translate.instant('employees.toast.errorTitle'));
        this.isLoading = false;
      },
    });
  }

  private mapCompany(c: any): Company {
    const details = c.companyDetails || {};
    return {
      id: c.id,
      companyName: details.companyName || c.firstName || c.companyName || c.name || 'Unknown',
      logo: c.logo || c.logoUrl || '',
      industry: details.industry || c.industry || '',
      location: details.address || c.location || '',
      website: details.website || c.website || '',
      status: c.status || 'ACTIVE',
      branchName: c.branchName || c.branch?.name || null,
      branchId: c.branchId || c.branch?.id || null,
      contactPerson: details.contactPerson || null,
      email: c.email || null,
      phone: c.phone || null,
      mobileCountryCodeId: c.mobileCountryCodeId || null,
      totalStaffs: c.userCounts?.totalStaffs || 0,
      totalStudents: c.userCounts?.totalStudents || 0,
      assignedTo: details.assignedTo || c.assignedTo || null,
      firstName: c.firstName || null,
      lastName: c.lastName || null
    };
  }

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadCompanies();
  }

  onBranchFilterChange(): void {
    this.currentPage = 0;
    if (this.paginator) this.paginator.firstPage();
    this.loadCompanies();
  }

  /** Async-loaded options for the 'branch' header filter — see tableColumns. */
  get filterOptionsMap(): Record<string, TableFilterOption[]> {
    return {
      branch: this.branches.map(b => ({ value: String(b.id), label: b.name })),
    };
  }

  /**
   * All columns filter client-side inside the table itself. 'branch' also
   * carries serverKey: 'branchId' (see tableColumns), so a change there
   * additionally refetches from the API — same getCompanies(page, size,
   * branchId) call the old bespoke branch-filter menu used.
   */
  onTableFilterChange(event: TableFilterChangeEvent): void {
    if (event.cleared) {
      this.selectedBranchId = null;
      this.onBranchFilterChange();
      return;
    }
    if (event.serverKey === 'branchId') {
      const branchValue = event.filters['branch'];
      this.selectedBranchId = branchValue ? Number(branchValue) : null;
      this.onBranchFilterChange();
    }
  }

  applyFilter(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
    this.dataSource.filter = encodeSearch(this.searchText);
  }

  titleCase(value?: string | null): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }

  statusPillClass(status?: string | null): string {
    switch ((status || '').toLowerCase()) {
      case 'active': return 'pill--success';
      case 'pending': return 'pill--warning';
      case 'inactive': return 'pill--danger';
      default: return 'pill--neutral';
    }
  }

  addCompany(): void {
    const dialogRef = this.dialog.open(AddCompanyDialogComponent, {
      width: '650px',
      maxWidth: '95vw',
      panelClass: 'dialog-container-custom'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadCompanies();
      }
    });
  }

  viewDetails(company: Company): void {
    const dialogRef = this.dialog.open(CompanyDetailDialogComponent, {
      data: {
        company,
        onToggleStatus: (c: Company) => this.toggleStatus(c)
      },
      width: '650px',
      maxWidth: '95vw',
      panelClass: 'dialog-container-custom'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === 'statusChanged') {
        // Status changed was already handled by toggleStatus which reloads the list
      }
    });
  }

  editCompany(company: Company): void {
    const dialogRef = this.dialog.open(AddCompanyDialogComponent, {
      data: company,
      width: '650px',
      maxWidth: '95vw',
      panelClass: 'dialog-container-custom'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadCompanies();
      }
    });
  }

  toggleStatus(company: Company): void {
    if (!company.id) return;
    
    const currentStatus = (company.status || 'ACTIVE').toUpperCase();
    const actionText = currentStatus === 'ACTIVE' ? 'deactivate' : 'activate';

    this.companyService.toggleCompanyStatus(company.id).subscribe({
      next: () => {
        this.notificationService.showSuccessToast(
          this.translate.instant(currentStatus === 'ACTIVE' ? 'employees.toast.deactivated' : 'employees.toast.activated'),
          this.translate.instant('employees.toast.statusUpdated')
        );
        this.loadCompanies();
      },
      error: (err) => {
        console.error('Failed to update status', err);
        this.notificationService.showErrorToast(
          this.translate.instant(currentStatus === 'ACTIVE' ? 'employees.toast.deactivateFailed' : 'employees.toast.activateFailed'),
          this.translate.instant('employees.toast.errorTitle')
        );
      }
    });
  }

  deleteCompany(company: Company): void {
    if (!company.id) return;

    this.notificationService.showErrorPopup(
      this.translate.instant('companies.confirmDeleteMessage', { name: company.companyName }),
      this.translate.instant('companies.confirmDeleteTitle'),
      this.translate.instant('common.delete')
    ).subscribe(confirmed => {
      if (confirmed) {
        this.companyService.deleteCompany(company.id!).subscribe({
          next: () => {
            this.notificationService.showSuccessToast(this.translate.instant('companies.toast.deleted'), this.translate.instant('leads.toast.deleted'));
            this.loadCompanies();
          },
          error: (err) => {
            console.error('Failed to delete company', err);
            this.notificationService.showErrorToast(this.translate.instant('companies.toast.deleteFailed'), this.translate.instant('employees.toast.errorTitle'));
          }
        });
      }
    });
  }
}
