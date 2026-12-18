import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { LeadService } from '../../../core/services/lead.service';
import { AuthService } from '../../../core/services/auth.service';
import { LeadDetailsDialogComponent } from './lead-details-dialog/lead-details-dialog.component';
import { ReasonDialogComponent } from './reason-dialog/reason-dialog.component';
import { AddLeadDialogComponent } from './add-lead-dialog/add-lead-dialog.component';
import { ImportLeadsDialogComponent } from './import-leads-dialog/import-leads-dialog.component';
import { TableColumn, TableFilterOption } from '../data-table/data-table.models';
import { createSearchPredicate, encodeSearch } from '../data-table/table-filter.util';
import { MasterDataService } from '../../../core/services/master-data.service';
import { SourceDialogComponent } from './source-dialog/source-dialog.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { ConversionDisputeDialogComponent } from './conversion-dispute-dialog/conversion-dispute-dialog.component';
import { ConversionHistoryDialogComponent } from './conversion-timeline/conversion-history-dialog.component';
import { getPriorityTierLabel, getPrioritySubCategoryLabel, LEAD_PRIORITY_TIERS, getSubCategoriesForTier } from '../../../shared/constants/lead-classification.constants';
import { TranslateService } from '@ngx-translate/core';

// A lead in PENDING_CONVERSION_APPROVAL is a machine-managed transitional status, entered only
// via the dedicated "Convert to Student" action (LeadConversionService.requestConversion on the
// backend), which stamps conversionRequestedAt/By and notifies Admin. It's deliberately excluded
// from the generic status-editor dropdown below — picking it there wouldn't set any of that.
const STATUS_HIDDEN_FROM_GENERIC_MENU = 'PENDING_CONVERSION_APPROVAL';

export interface Lead {
  id?: number;
  name: string;
  role: string;
  avatar: string;
  email: string;
  phone: string;
  status: string;
  assignedTo: string;
  assignedAvatar: string;
  addedBy: string;
  addedByRole: string;
  country: string;
  university: string;
  leadDate: string;
  leadDateRaw?: string;
  isUpdatingStatus?: boolean;
  isUpdatingSource?: boolean;
  branchId?: number;
  countryCode?: string;
  counsellorId?: number;
  countryId?: number;
  universityId?: number;
  course?: string;
  intake?: string;
  source?: string;
  priority?: string;
  priorityDisplayName?: string;
  prioritySubCategory?: string;
  prioritySubCategoryDisplayName?: string;
  isUpdatingPriority?: boolean;
  isUpdatingSubCategory?: boolean;
  // Conversion approval gate — REJECTED means Admin sent it back and the partner hasn't yet
  // acknowledged or disputed; drives the "Conversion rejected: <reason>" banner.
  conversionState?: string | null;
  conversionRejectionReason?: string | null;
  isRespondingToRejection?: boolean;
}

@Component({
  selector: 'app-leads',
  template: `
    <div class="leads-page-container">
      <!-- Page Header -->
      <div class="page-head m-b-20">
        <div>
          <div class="eyebrow">Management</div>
          <h1 class="page-title">Leads Directory</h1>
          <p class="page-sub">Every lead across all branches, in one place.</p>
        </div>
      </div>

      <!-- Business Professional KPI Summary Bar -->
      <div class="kpi-grid m-b-24">
        <!-- Card 1: Total Leads -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Total Pipeline Leads</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-dark">{{ totalLeadsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-primary text-primary">
              <i-tabler name="users" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-primary f-w-600">Active pipeline</span> across all branches
          </div>
        </div>

        <!-- Card 2: Registered Students -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Registered Students</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-success">{{ registeredLeadsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-success text-success">
              <i-tabler name="circle-check" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-success f-w-600">{{ conversionRatePercentage }}%</span> conversion rate
          </div>
        </div>

        <!-- Card 3: Pending Approvals -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Pending Approvals</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-indigo">{{ pendingConversionsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-indigo text-indigo">
              <i-tabler name="clock" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-indigo f-w-600">Awaiting admin review</span>
          </div>
        </div>

        <!-- Card 4: High Priority Leads -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">High Priority Leads</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-warning">{{ highPriorityLeadsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-warning text-warning">
              <i-tabler name="flame" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-warning f-w-600">Requires follow-up</span>
          </div>
        </div>
      </div>

      <!-- Main Table Card -->
      <mat-card class="cardWithShadow">
        <mat-card-header class="d-flex align-items-center justify-content-between p-x-24 p-y-16">
          <mat-card-title>
            <h5 class="mat-headline-6 f-w-600 m-b-0">{{ 'leads.title' | translate }}</h5>
          </mat-card-title>
          <div class="header-actions d-flex align-items-center gap-12">
            <div class="search-box flex-1-auto">
              <i-tabler name="search" class="icon-16 search-icon"></i-tabler>
              <input (keyup)="applyFilter($event)" [placeholder]="'leads.searchPlaceholder' | translate" class="search-input" />
            </div>
            <div class="view-mode-toggle d-flex align-items-center">
              <button (click)="viewMode = 'table'" class="toggle-btn" [class.active]="viewMode === 'table'" [title]="'leads.listView' | translate">
                <i-tabler name="list" class="icon-18"></i-tabler>
              </button>
              <button (click)="viewMode = 'card'" class="toggle-btn" [class.active]="viewMode === 'card'" [title]="'leads.cardView' | translate">
                <i-tabler name="layout-grid" class="icon-18"></i-tabler>
              </button>
            </div>
            <button mat-stroked-button color="primary" class="d-flex align-items-center import-btn desktop-import-btn m-r-8" (click)="openImportDialog()" style="border-radius: 8px; border-width: 1.5px; height: 38px;">
              <i-tabler name="upload" class="icon-18 m-r-4"></i-tabler>
              <span class="import-btn-text">{{ 'leads.importData' | translate }}</span>
            </button>
            <button mat-flat-button color="primary" class="d-flex align-items-center add-btn desktop-add-btn" (click)="addLead()">
              <i-tabler name="plus" class="icon-18 m-r-4"></i-tabler>
              <span class="add-btn-text">{{ 'leads.addLead' | translate }}</span>
            </button>
          </div>
        </mat-card-header>


        <mat-card-content class="p-0">

          <!-- Loading State -->
          <div *ngIf="isLoading" class="d-flex justify-content-center align-items-center p-24">
            <i-tabler name="loader" class="icon-24 spinning text-primary m-r-8"></i-tabler>
            <span class="f-s-14 text-muted">{{ 'leads.loading' | translate }}</span>
          </div>

          <!-- Error State -->
          <div *ngIf="!isLoading && hasError" class="d-flex flex-column justify-content-center align-items-center p-24">
            <i-tabler name="alert-circle" class="icon-48 text-danger m-b-8"></i-tabler>
            <h6 class="mat-subtitle-1 m-b-4">{{ 'leads.loadFailedTitle' | translate }}</h6>
            <span class="f-s-14 text-muted m-b-16">{{ 'leads.loadFailedDesc' | translate }}</span>
            <button mat-stroked-button color="primary" (click)="loadLeads()">{{ 'common.tryAgain' | translate }}</button>
          </div>

          <!-- Empty State -->
          <div *ngIf="!isLoading && !hasError && dataSource.data.length === 0" class="d-flex flex-column justify-content-center align-items-center p-24">
            <i-tabler name="inbox" class="icon-48 text-muted m-b-8"></i-tabler>
            <h6 class="mat-subtitle-1 m-b-4">{{ 'leads.noLeadsFound' | translate }}</h6>
            <span class="f-s-14 text-muted">{{ 'leads.getStarted' | translate }}</span>
          </div>

          <div *ngIf="!isLoading && !hasError && dataSource.data.length > 0 && viewMode === 'table'" class="view-container">
            <app-data-table
              [columns]="tableColumns"
              [rows]="dataSource.filteredData"
              trackByKey="id"
              [clickableRows]="true"
              [mobileColumns]="['contactInfo', 'status', 'priority', 'subCategory', 'source', 'assignedTo', 'countryUniversity', 'leadDate']"
              exportFileName="leads"
              [filterOptions]="filterOptionsMap"
              noFilterResultsMessage="No leads match the current filters."
              (rowClick)="viewDetails($event)"
            >
              <ng-template appCellDef="lead" let-element="row">
                <div class="d-flex align-items-center">
                  <img [src]="element.avatar" class="rounded-circle m-r-12 object-cover avatar-animated flex-shrink-0" width="40" height="40" />
                  <div class="min-w-0">
                    <div class="d-flex align-items-center gap-6 flex-wrap">
                      <span class="f-w-600 text-dark f-s-14 text-truncate">{{ element.name }}</span>
                      <span *ngIf="isConversionRejected(element)" class="conversion-rejected-chip" [title]="element.conversionRejectionReason || 'Conversion rejected by admin'">
                        <i-tabler name="alert-triangle" class="icon-12 flex-shrink-0"></i-tabler>
                        <span>Rejected</span>
                      </span>
                    </div>
                    <span class="text-muted f-s-12 d-block text-truncate m-t-2">{{ element.role }}</span>
                  </div>
                </div>
              </ng-template>

              <ng-template appCellDef="contactInfo" let-element="row">
                <div class="contact-info-cell">
                  <span class="d-flex align-items-center f-w-500 text-dark f-s-13 m-b-4 text-truncate">
                    <i-tabler name="mail" class="icon-14 m-r-4 text-muted flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.email || ('leads.notAvailable' | translate) }}</span>
                  </span>
                  <span class="d-flex align-items-center text-muted f-s-12 text-truncate">
                    <i-tabler name="phone" class="icon-14 m-r-4 flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.phone || ('leads.notAvailable' | translate) }}</span>
                  </span>
                </div>
              </ng-template>

              <!-- Shared dummy empty menu used when a column is in loading state -->
              <mat-menu #loadingMenu="matMenu"></mat-menu>

              <ng-template appCellDef="status" let-element="row">
                <span (click)="$event.stopPropagation()">
                  <span class="status-badge cursor-pointer d-inline-flex align-items-center" [ngClass]="getStatusClass(element.status)" [matMenuTriggerFor]="element.isUpdatingStatus ? loadingMenu : statusMenu">
                    {{ getStatusDisplayName(element.status) }}
                    <i-tabler *ngIf="!element.isUpdatingStatus" name="chevron-down" class="icon-14 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingStatus" name="loader" class="icon-14 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #statusMenu="matMenu" class="status-menu-panel" xPosition="before">
                    <button mat-menu-item *ngFor="let s of availableStatuses" (click)="changeStatus(element, s.enum)" class="status-menu-btn">
                      <div class="d-flex align-items-center gap-12">
                        <span class="status-menu-dot" [ngClass]="getStatusClass(s.enum)"></span>
                        <span class="status-menu-text f-w-500">{{ s.displayName }}</span>
                      </div>
                    </button>
                  </mat-menu>
                </span>
              </ng-template>

              <ng-template appCellDef="source" let-element="row">
                <span (click)="$event.stopPropagation()">
                  <span class="source-badge cursor-pointer d-inline-flex align-items-center" [matMenuTriggerFor]="element.isUpdatingSource ? loadingMenu : sourceMenu">
                    {{ element.source || ('leads.notSet' | translate) }}
                    <i-tabler *ngIf="!element.isUpdatingSource" name="chevron-down" class="icon-14 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingSource" name="loader" class="icon-14 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #sourceMenu="matMenu" class="source-menu-panel" xPosition="before">
                    <button mat-menu-item *ngFor="let s of availableSources" (click)="changeSource(element, s.displayName, s.enum)" class="source-menu-btn">
                        <span class="source-menu-text f-w-500">{{ s.displayName }}</span>
                    </button>
                  </mat-menu>
                </span>
              </ng-template>

              <ng-template appCellDef="priority" let-element="row">
                <span (click)="$event.stopPropagation()">
                  <span class="priority-badge cursor-pointer d-inline-flex align-items-center"
                        [ngClass]="element.priority ? element.priority.toLowerCase() : 'none'"
                        [matMenuTriggerFor]="element.isUpdatingPriority ? loadingMenu : priorityMenu">
                    {{ element.priority ? (element.priorityDisplayName || getPriorityLabel(element.priority)) : ('leads.notSet' | translate) }}
                    <i-tabler *ngIf="!element.isUpdatingPriority" name="chevron-down" class="icon-14 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingPriority" name="loader" class="icon-14 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #priorityMenu="matMenu" class="priority-menu-panel" xPosition="before">
                    <ng-container *ngFor="let t of priorityTiers">
                      <button mat-menu-item [matMenuTriggerFor]="tierSubMenu" class="priority-menu-btn">
                        <div class="d-flex align-items-center gap-8">
                          <span class="priority-menu-dot" [ngClass]="t.value.toLowerCase()"></span>
                          <span class="f-w-500">{{ t.label }}</span>
                        </div>
                      </button>
                      <mat-menu #tierSubMenu="matMenu" class="subcategory-menu-panel">
                        <button mat-menu-item *ngFor="let sc of t.subCategories" (click)="changePriorityAndSubCategory(element, t.value, sc.value)">
                          <span class="f-w-500">{{ sc.label }}</span>
                        </button>
                      </mat-menu>
                    </ng-container>
                  </mat-menu>
                </span>
              </ng-template>

              <ng-template appCellDef="subCategory" let-element="row">
                <span (click)="$event.stopPropagation()">
                  <span class="subcategory-badge cursor-pointer d-inline-flex align-items-center"
                        [matMenuTriggerFor]="element.isUpdatingSubCategory ? loadingMenu : subCatMenu">
                    {{ element.prioritySubCategory ? (element.prioritySubCategoryDisplayName || getSubCategoryLabel(element.prioritySubCategory)) : ('leads.notSet' | translate) }}
                    <i-tabler *ngIf="!element.isUpdatingSubCategory" name="chevron-down" class="icon-14 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingSubCategory" name="loader" class="icon-14 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #subCatMenu="matMenu" class="subcategory-menu-panel" xPosition="before">
                    <ng-container *ngIf="getSubCategoriesForPriority(element.priority) as subs">
                      <button mat-menu-item *ngFor="let sc of subs" (click)="changeSubCategory(element, sc.value)" class="subcategory-menu-btn">
                        <span class="f-w-500">{{ sc.label }}</span>
                      </button>
                      <div *ngIf="subs.length === 0" class="p-x-16 p-y-8 text-muted f-s-12">Set priority first</div>
                    </ng-container>
                  </mat-menu>
                </span>
              </ng-template>

              <ng-template appCellDef="assignedTo" let-element="row">
                <div class="d-flex align-items-center">
                  <img [src]="element.assignedAvatar" class="rounded-circle m-r-8 object-cover flex-shrink-0" width="28" height="28" />
                  <span class="f-w-500 text-dark f-s-13 text-truncate">{{ element.assignedTo }}</span>
                </div>
              </ng-template>

              <ng-template appCellDef="countryUniversity" let-element="row">
                <div class="country-uni-cell">
                  <span class="d-flex align-items-center f-w-500 text-dark f-s-13 m-b-4 text-truncate">
                    <i-tabler name="map-pin" class="icon-14 m-r-4 text-muted flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.country || ('leads.notAvailable' | translate) }}</span>
                  </span>
                  <span class="d-flex align-items-center text-muted f-s-12 text-truncate">
                    <i-tabler name="building" class="icon-14 m-r-4 flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.university || ('leads.notAvailable' | translate) }}</span>
                  </span>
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
                  <button mat-menu-item (click)="editLead(element)">
                    <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                    <span>{{ 'leads.editLead' | translate }}</span>
                  </button>
                  <button *ngIf="canConvertToStudent(element)" mat-menu-item (click)="convertToStudent(element)">
                    <i-tabler name="user-check" class="icon-16 m-r-8"></i-tabler>
                    <span>Convert to Student</span>
                  </button>
                  <ng-container *ngIf="isPartnerRole && isConversionRejected(element)">
                    <button mat-menu-item (click)="acknowledgeRejection(element)">
                      <i-tabler name="check" class="icon-16 m-r-8"></i-tabler>
                      <span>Acknowledge Rejection</span>
                    </button>
                    <button mat-menu-item (click)="disputeRejection(element)">
                      <i-tabler name="flag" class="icon-16 m-r-8"></i-tabler>
                      <span>Dispute Rejection</span>
                    </button>
                  </ng-container>
                  <button *ngIf="element.conversionState" mat-menu-item (click)="viewConversionHistory(element)">
                    <i-tabler name="history" class="icon-16 m-r-8"></i-tabler>
                    <span>Conversion History</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item class="text-danger" (click)="deleteLead(element)">
                    <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                    <span>{{ 'common.delete' | translate }}</span>
                  </button>
                </mat-menu>
              </ng-template>
            </app-data-table>
          </div>

          <!-- Card View -->
          <div *ngIf="!isLoading && !hasError && dataSource.data.length > 0 && viewMode === 'card'" class="card-grid view-container p-24">
            <mat-card *ngFor="let element of dataSource.connect() | async" class="lead-card cardWithShadow cursor-pointer" (click)="viewDetails(element)">
              <mat-card-content class="p-16">
                <!-- Card Header -->
                <div class="d-flex align-items-center m-b-16">
                  <img [src]="element.avatar" class="rounded-circle m-r-12 object-cover avatar-animated flex-shrink-0" width="48" height="48" />
                  <div class="min-w-0 flex-1-auto">
                    <h6 class="mat-subtitle-1 f-w-600 m-b-0 text-truncate">{{ element.name }}</h6>
                    <span class="f-s-13 text-muted text-truncate d-block">{{ element.role }}</span>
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
                      <button mat-menu-item (click)="editLead(element)">
                        <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                        <span>{{ 'leads.editLead' | translate }}</span>
                      </button>
                      <button *ngIf="canConvertToStudent(element)" mat-menu-item (click)="convertToStudent(element)">
                        <i-tabler name="user-check" class="icon-16 m-r-8"></i-tabler>
                        <span>Convert to Student</span>
                      </button>
                      <button *ngIf="element.conversionState" mat-menu-item (click)="viewConversionHistory(element)">
                        <i-tabler name="history" class="icon-16 m-r-8"></i-tabler>
                        <span>Conversion History</span>
                      </button>
                      <mat-divider></mat-divider>
                      <button mat-menu-item class="text-danger" (click)="deleteLead(element)">
                        <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                        <span>{{ 'common.delete' | translate }}</span>
                      </button>
                    </mat-menu>
                  </div>
                </div>

                <!-- Conversion rejected: reason + actions right on the card -->
                <div *ngIf="isConversionRejected(element)" class="card-rejection-banner m-b-14" (click)="$event.stopPropagation()">
                  <div class="f-s-12 f-w-700 m-b-4">
                    <i-tabler name="alert-triangle" class="icon-14 m-r-4 align-text-bottom"></i-tabler> Conversion rejected
                  </div>
                  <div class="f-s-13 m-b-8 banner-reason">{{ element.conversionRejectionReason || 'No reason recorded.' }}</div>
                  <div *ngIf="isPartnerRole" class="d-flex gap-8 flex-wrap">
                    <button mat-stroked-button class="f-s-12" [disabled]="element.isRespondingToRejection" (click)="acknowledgeRejection(element)">Acknowledge</button>
                    <button mat-flat-button color="warn" class="f-s-12" [disabled]="element.isRespondingToRejection" (click)="disputeRejection(element)">Dispute</button>
                  </div>
                </div>

                <!-- Badges Row: Status + Priority + Source -->
                <div class="d-flex align-items-center flex-wrap gap-8 m-b-14" (click)="$event.stopPropagation()">
                  <span class="status-badge cursor-pointer d-inline-flex align-items-center" [ngClass]="getStatusClass(element.status)" [matMenuTriggerFor]="element.isUpdatingStatus ? null : cardStatusMenu">
                    {{ getStatusDisplayName(element.status) }}
                    <i-tabler *ngIf="!element.isUpdatingStatus" name="chevron-down" class="icon-14 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingStatus" name="loader" class="icon-14 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #cardStatusMenu="matMenu" class="status-menu-panel" xPosition="before">
                    <button mat-menu-item *ngFor="let s of availableStatuses" (click)="changeStatus(element, s.enum)" class="status-menu-btn">
                      <div class="d-flex align-items-center gap-12">
                        <span class="status-menu-dot" [ngClass]="getStatusClass(s.enum)"></span>
                        <span class="status-menu-text f-w-500">{{ s.displayName }}</span>
                      </div>
                    </button>
                  </mat-menu>

                  <span class="priority-badge cursor-pointer d-inline-flex align-items-center"
                        [ngClass]="element.priority ? element.priority.toLowerCase() : 'none'"
                        [matMenuTriggerFor]="element.isUpdatingPriority ? null : cardPriorityMenu">
                    {{ element.priority ? (element.priorityDisplayName || getPriorityLabel(element.priority)) : ('leads.notSet' | translate) }}
                    <i-tabler *ngIf="!element.isUpdatingPriority" name="chevron-down" class="icon-14 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingPriority" name="loader" class="icon-14 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #cardPriorityMenu="matMenu" class="priority-menu-panel" xPosition="before">
                    <ng-container *ngFor="let t of priorityTiers">
                      <button mat-menu-item [matMenuTriggerFor]="cardTierSubMenu" class="priority-menu-btn">
                        <div class="d-flex align-items-center gap-8">
                          <span class="priority-menu-dot" [ngClass]="t.value.toLowerCase()"></span>
                          <span class="f-w-500">{{ t.label }}</span>
                        </div>
                      </button>
                      <mat-menu #cardTierSubMenu="matMenu" class="subcategory-menu-panel">
                        <button mat-menu-item *ngFor="let sc of t.subCategories" (click)="changePriorityAndSubCategory(element, t.value, sc.value)">
                          <span class="f-w-500">{{ sc.label }}</span>
                        </button>
                      </mat-menu>
                    </ng-container>
                  </mat-menu>

                  <span class="source-badge d-inline-flex align-items-center" *ngIf="element.source">
                    {{ element.source }}
                  </span>
                </div>

                <!-- Contact Info Rows -->
                <div class="card-contacts m-b-14">
                  <div class="d-flex align-items-center m-b-8">
                    <i-tabler name="mail" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span class="f-s-13 text-dark text-truncate">{{ element.email || ('leads.notAvailable' | translate) }}</span>
                  </div>
                  <div class="d-flex align-items-center">
                    <i-tabler name="phone" class="icon-15 m-r-8 text-muted flex-shrink-0"></i-tabler>
                    <span class="f-s-13 text-dark text-truncate">{{ element.phone || ('leads.notAvailable' | translate) }}</span>
                  </div>
                </div>

                <mat-divider class="m-b-12"></mat-divider>

                <!-- Counsellor & Meta Details -->
                <div class="d-flex align-items-center justify-content-between m-b-8 f-s-12">
                  <div class="d-flex align-items-center min-w-0">
                    <img [src]="element.assignedAvatar" class="rounded-circle m-r-6 object-cover flex-shrink-0" width="22" height="22" />
                    <span class="text-muted text-truncate">{{ element.assignedTo }}</span>
                  </div>
                  <span class="text-muted d-flex align-items-center flex-shrink-0">
                    <i-tabler name="calendar" class="icon-13 m-r-4"></i-tabler>
                    {{ element.leadDate || ('leads.notAvailable' | translate) }}
                  </span>
                </div>

                <div class="d-flex align-items-center justify-content-between text-muted f-s-12">
                  <span class="d-flex align-items-center text-truncate me-2" *ngIf="element.country || element.university">
                    <i-tabler name="map-pin" class="icon-13 m-r-4 flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.country }}{{ element.university ? ' · ' + element.university : '' }}</span>
                  </span>
                  <span class="d-flex align-items-center flex-shrink-0 ms-auto" *ngIf="element.addedBy">
                    <span class="text-muted" style="font-size: 11px;">By: {{ element.addedBy }}</span>
                  </span>
                </div>
              </mat-card-content>
            </mat-card>
          </div>

          <mat-paginator [pageSizeOptions]="[5, 10, 15]" [pageSize]="10" showFirstLastButtons class="p-y-12"></mat-paginator>
        </mat-card-content>
      </mat-card>

      <!-- Mobile Floating Action Button -->
      <button mat-fab color="primary" class="mobile-fab" (click)="addLead()" title="Add Lead">
        <i-tabler name="plus" class="icon-24"></i-tabler>
      </button>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .leads-page-container {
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
    .rejection-banner-stack { display: flex; flex-direction: column; gap: 12px; }
    .conversion-rejected-banner {
      display: flex; align-items: flex-start; gap: 16px; flex-wrap: wrap;
      padding: 16px 20px; border-radius: 12px;
      background: linear-gradient(135deg, rgba(254, 242, 242, 0.95), rgba(254, 226, 226, 0.7));
      border: 1px solid rgba(248, 113, 113, 0.35); border-left: 5px solid #ef4444;
      box-shadow: 0 4px 15px -2px rgba(239, 68, 68, 0.08);

      .banner-icon-box {
        width: 40px; height: 40px; border-radius: 10px;
        background: rgba(239, 68, 68, 0.12); color: #dc2626;
        display: flex; align-items: center; justify-content: center;
      }
      .banner-tag {
        font-size: 10px; font-weight: 800; letter-spacing: 0.6px; text-transform: uppercase;
        padding: 2px 8px; border-radius: 6px; background: #ef4444; color: #ffffff;
      }
      .banner-lead-name {
        font-size: 15px; font-weight: 700; color: #991b1b;
        &:hover { text-decoration: underline; }
      }
      .banner-reason-box {
        background: rgba(255, 255, 255, 0.75); border: 1px solid rgba(248, 113, 113, 0.2);
        border-radius: 8px; padding: 8px 12px; margin-top: 6px;
      }
      .reason-title {
        font-size: 11px; font-weight: 700; color: #b91c1c; text-transform: uppercase; display: block; margin-bottom: 2px;
      }
      .banner-reason { font-size: 13px; color: #7f1d1d; line-height: 1.4; white-space: pre-wrap; word-break: break-word; }
      .banner-history-link {
        background: transparent; border: none; padding: 0; font-size: 12px; font-weight: 600; color: #dc2626; cursor: pointer;
        &:hover { text-decoration: underline; }
      }
      .banner-ack-btn {
        background: #ffffff !important; border-color: rgba(220, 38, 38, 0.3) !important; color: #dc2626 !important; font-weight: 600;
        &:hover { background: rgba(254, 226, 226, 0.5) !important; }
      }
      .banner-dispute-btn {
        background: #ef4444 !important; color: #ffffff !important; font-weight: 600;
        &:hover { background: #dc2626 !important; }
      }
    }
    .conversion-rejected-chip {
      display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700;
      white-space: nowrap; padding: 2px 8px; border-radius: 6px;
      background: rgba(239, 68, 68, 0.1); color: #dc2626; border: 1px solid rgba(239, 68, 68, 0.25);
      line-height: 1.2; vertical-align: middle;
      &:hover { background: rgba(239, 68, 68, 0.18); }
    }
    .card-rejection-banner {
      padding: 10px 12px; border-radius: 8px; color: #b42318;
      background: rgba(250, 137, 107, 0.1); border: 1px solid rgba(250, 137, 107, 0.4);
      .banner-reason { color: #7a271a; white-space: pre-wrap; word-break: break-word; }
    }
    :host-context(.dark-theme) {
      .conversion-rejected-banner {
        background: linear-gradient(135deg, rgba(127, 29, 29, 0.35), rgba(153, 27, 27, 0.2));
        border-color: rgba(248, 113, 113, 0.3);
        .banner-lead-name { color: #fca5a5; }
        .banner-reason-box { background: rgba(0, 0, 0, 0.25); border-color: rgba(248, 113, 113, 0.2); }
        .reason-title { color: #fca5a5; }
        .banner-reason { color: #fecaca; }
        .banner-history-link { color: #fca5a5; }
        .banner-ack-btn { background: #1e293b !important; color: #fca5a5 !important; border-color: rgba(248, 113, 113, 0.3) !important; }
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
      padding: 18px 24px !important;
      border-bottom: 1px solid var(--border, #e5e9f0);

      @media (max-width: 768px) {
        padding: 14px 16px !important;
      }

      @media (max-width: 576px) {
        padding: 12px !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 12px;
      }
    }
    
    .header-actions {
      @media (max-width: 576px) {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      button.desktop-import-btn,
      button.desktop-add-btn {
        white-space: nowrap;
        flex-shrink: 0;
        @media (max-width: 576px) {
          display: none !important;
        }
      }
    }
    
    .view-container {
      animation: fadeIn 0.4s ease-in-out;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    
    .avatar-animated {
      transition: transform 0.3s ease;
    }
    
    .lead-card:hover .avatar-animated {
      transform: scale(1.1) rotate(5deg);
      animation: gentle-bounce 1s infinite alternate ease-in-out;
    }
    
    @keyframes gentle-bounce {
      0% { transform: scale(1.1) rotate(3deg) translateY(0); }
      100% { transform: scale(1.1) rotate(7deg) translateY(-3px); }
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

    .lead-card {
      border-radius: 14px;
      border: 1px solid var(--border, #e5e9f0);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 3px 10px rgba(0, 0, 0, 0.02);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;

      @media (max-width: 576px) {
        border-radius: 12px;
      }

      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08) !important;
      }
    }

    .view-mode-toggle {
      background-color: #ffffff;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      display: flex;
      overflow: hidden;
      flex-shrink: 0;
      
      .toggle-btn {
        width: 38px;
        height: 36px;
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

    .contact-info-cell,
    .country-uni-cell {
      min-width: 0;
      max-width: 100%;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 600;
      border-radius: 6px;
      text-transform: capitalize;
      
      &.active, &.won, &.enrolled, &.registered, &.contacted {
        background-color: rgba(19, 222, 185, 0.1);
        color: #13deb9;
      }
      
      &.lost, &.inactive {
        background-color: rgba(250, 137, 107, 0.1);
        color: #fa896b;
      }
      
      &.pending, &.lead, &.prospective, &.followup {
        background-color: rgba(255, 174, 31, 0.1);
        color: #ffae1f;
      }

      &.in-progress, &.document-submitted {
        background-color: rgba(var(--brand-primary-rgb), 0.1);
        color: var(--brand-primary);
      }

      &.pending-conversion-approval {
        background-color: rgba(99, 102, 241, 0.1);
        color: #6366f1;
      }
    }

    .source-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 600;
      border-radius: 6px;
      background-color: #f1f5f9;
      color: #334155;
      border: 1px solid #e2e8f0;
      transition: all 0.2s ease;
      &:hover {
        background-color: #e2e8f0;
      }
    }

    .priority-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 700;
      border-radius: 6px;
      transition: all 0.2s ease;

      &.p1 {
        background-color: rgba(250, 137, 107, 0.12);
        color: #fa896b;
      }
      &.p2 {
        background-color: rgba(255, 174, 31, 0.12);
        color: #ffae1f;
      }
      &.p3 {
        background-color: rgba(45, 46, 50, 0.1);
        color: #2D2E32;
      }
      &.none {
        background-color: rgba(148, 163, 184, 0.1);
        color: #94a3b8;
      }
      &:hover { opacity: 0.85; }
    }

    .subcategory-badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 500;
      border-radius: 6px;
      background-color: rgba(99, 102, 241, 0.08);
      color: #6366f1;
      border: 1px solid rgba(99, 102, 241, 0.15);
      transition: all 0.2s ease;
      &:hover { opacity: 0.85; }
    }

    ::ng-deep .priority-menu-panel {
      min-width: 170px !important;
      border-radius: 12px !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.06), 0 8px 10px -6px rgba(0,0,0,0.06) !important;
      background-color: #ffffff !important;
      padding: 6px 0 !important;
      overflow: hidden !important;

      .priority-menu-btn {
        height: 40px !important;
        line-height: 40px !important;
        padding: 0 16px !important;
        transition: all 0.15s ease !important;
        &:hover { background-color: #f8fafc !important; }
      }
    }

    .priority-menu-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      &.p1 { background-color: #fa896b; }
      &.p2 { background-color: #ffae1f; }
      &.p3 { background-color: #94a3b8; }
    }

    ::ng-deep .subcategory-menu-panel {
      min-width: 200px !important;
      max-width: 300px !important;
      border-radius: 12px !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.06), 0 8px 10px -6px rgba(0,0,0,0.06) !important;
      background-color: #ffffff !important;
      padding: 6px 0 !important;
      overflow: hidden !important;

      .subcategory-menu-btn {
        height: 38px !important;
        line-height: 38px !important;
        padding: 0 16px !important;
        font-size: 13px !important;
        transition: all 0.15s ease !important;
        white-space: normal !important;
        &:hover { background-color: #f8fafc !important; }
      }
    }

    ::ng-deep .source-menu-panel {
      min-width: 160px !important;
      border-radius: 12px !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.06), 0 8px 10px -6px rgba(0,0,0,0.06) !important;
      background-color: #ffffff !important;
      padding: 6px 0 !important;
      overflow: hidden !important;
      
      .source-menu-btn {
        height: 40px !important;
        line-height: 40px !important;
        padding: 0 16px !important;
        transition: all 0.15s ease !important;
        
        &:hover {
          background-color: #f8fafc !important;
        }
      }
      .source-menu-text {
        font-size: 13px;
        color: #334155;
      }
    }

    ::ng-deep .status-menu-panel {
      min-width: 190px !important;
      border-radius: 12px !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.06), 0 8px 10px -6px rgba(0,0,0,0.06) !important;
      background-color: #ffffff !important;
      padding: 6px 0 !important;
      overflow: hidden !important;
      
      .status-menu-btn {
        height: 40px !important;
        line-height: 40px !important;
        padding: 0 16px !important;
        transition: all 0.15s ease !important;
        
        &:hover {
          background-color: #f8fafc !important;
        }
      }

      .status-menu-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
        flex-shrink: 0;
        
        &.active, &.won, &.enrolled, &.registered, &.contacted {
          background-color: #13deb9 !important;
          box-shadow: 0 0 0 3px rgba(19, 222, 185, 0.15);
        }
        
        &.lost, &.inactive {
          background-color: #fa896b !important;
          box-shadow: 0 0 0 3px rgba(250, 137, 107, 0.15);
        }
        
        &.pending, &.lead, &.prospective, &.followup {
          background-color: #ffae1f !important;
          box-shadow: 0 0 0 3px rgba(255, 174, 31, 0.15);
        }
  
        &.in-progress, &.document-submitted {
          background-color: var(--brand-primary) !important;
          box-shadow: 0 0 0 3px rgba(var(--brand-primary-rgb), 0.15);
        }

        &.pending-conversion-approval {
          background-color: #6366f1 !important;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
        }
      }

      .status-menu-text {
        font-size: 13.5px;
        color: #334155;
        font-weight: 500;
      }
    }

    .cursor-pointer { cursor: pointer; }

    /* Header Actions */
    .search-box {
      position: relative;
      display: flex;
      align-items: center;
      background-color: #f1f5f9;
      border-radius: 8px;
      padding: 0 12px;
      border: 1px solid #e2e8f0;
      min-width: 0;
      height: 38px;
      transition: all 0.2s ease-in-out;
      
      &:focus-within {
        background-color: #ffffff;
        border-color: var(--brand-primary);
        box-shadow: 0 0 0 3px rgba(var(--brand-primary-rgb), 0.1);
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
    .m-l-4 { margin-left: 4px; }
    .m-b-0 { margin-bottom: 0 !important; }
    .p-0 { padding: 0 !important; }
    .object-cover { object-fit: cover; }
    .text-success { color: #13deb9 !important; }
    .text-danger { color: #fa896b !important; }

    /* Mobile FAB */
    .mobile-fab {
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
      .search-box {
        background-color: var(--dark-sidebarbg);
        border-color: var(--dark-formborderColor);
        .search-input {
          color: #f8fafc;
        }
      }
      .view-mode-toggle {
        background-color: var(--dark-sidebarbg);
        border-color: var(--dark-formborderColor);
        .toggle-btn {
          color: #94a3b8;
          &.active { background-color: var(--brand-primary); color: #ffffff; }
          &:hover:not(.active) { background-color: var(--dark-hoverbgcolor); }
        }
      }
      .status-badge {
        &.active, &.won, &.enrolled, &.registered, &.contacted {
          background-color: rgba(19, 222, 185, 0.2);
          color: #80f1d4;
        }
        &.lost, &.inactive {
          background-color: rgba(250, 137, 107, 0.2);
          color: #ffab91;
        }
        &.pending, &.lead, &.prospective, &.followup {
          background-color: rgba(255, 174, 31, 0.2);
          color: #ffca70;
        }
        &.in-progress, &.document-submitted {
          background-color: rgba(var(--brand-primary-rgb), 0.2);
          color: #a5a2ff;
        }
        &.pending-conversion-approval {
          background-color: rgba(99, 102, 241, 0.2);
          color: #a5b4fc;
        }
      }
      ::ng-deep .status-menu-panel {
        background-color: var(--dark-sidebarbg, #1e293b) !important;
        border-color: var(--dark-formborderColor, #334155) !important;
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3), 0 8px 10px -6px rgba(0,0,0,0.3) !important;
        
        .status-menu-btn {
          &:hover {
            background-color: var(--dark-hoverbgcolor, #334155) !important;
          }
        }
        
        .status-menu-text {
          color: #f8fafc;
        }

        .status-menu-dot {
          &.active, &.won, &.enrolled, &.registered, &.contacted {
            background-color: #80f1d4 !important;
            box-shadow: 0 0 0 3px rgba(128, 241, 212, 0.2);
          }
          
          &.lost, &.inactive {
            background-color: #ffab91 !important;
            box-shadow: 0 0 0 3px rgba(255, 171, 145, 0.2);
          }
          
          &.pending, &.lead, &.prospective, &.followup {
            background-color: #ffca70 !important;
            box-shadow: 0 0 0 3px rgba(255, 202, 112, 0.2);
          }
    
          &.in-progress, &.document-submitted {
            background-color: #ffffff !important;
            box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.2);
          }

          &.pending-conversion-approval {
            background-color: #a5b4fc !important;
            box-shadow: 0 0 0 3px rgba(165, 180, 252, 0.2);
          }
        }
      }

      .source-badge {
        background-color: var(--dark-sidebarbg, #1e293b);
        color: #f8fafc;
        border-color: var(--dark-formborderColor, #334155);
        &:hover {
          background-color: var(--dark-hoverbgcolor, #334155);
        }
      }

      .priority-badge {
        &.p1 {
          background-color: rgba(250, 137, 107, 0.2);
          color: #ffab91;
        }
        &.p2 {
          background-color: rgba(255, 174, 31, 0.2);
          color: #ffca70;
        }
        &.p3 {
          background-color: rgba(255, 255, 255, 0.1);
          color: #ffffff;
        }
        &.none {
          background-color: rgba(148, 163, 184, 0.15);
          color: #94a3b8;
        }
      }

      .subcategory-badge {
        background-color: rgba(99, 102, 241, 0.15);
        color: #a5b4fc;
        border-color: rgba(99, 102, 241, 0.25);
      }

      ::ng-deep .priority-menu-panel {
        background-color: var(--dark-sidebarbg, #1e293b) !important;
        border-color: var(--dark-formborderColor, #334155) !important;
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3), 0 8px 10px -6px rgba(0,0,0,0.3) !important;
        .priority-menu-btn {
          &:hover {
            background-color: var(--dark-hoverbgcolor, #334155) !important;
          }
          span { color: #f8fafc; }
        }
      }

      ::ng-deep .subcategory-menu-panel {
        background-color: var(--dark-sidebarbg, #1e293b) !important;
        border-color: var(--dark-formborderColor, #334155) !important;
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3), 0 8px 10px -6px rgba(0,0,0,0.3) !important;
        .subcategory-menu-btn {
          &:hover {
            background-color: var(--dark-hoverbgcolor, #334155) !important;
          }
          span { color: #f8fafc; }
        }
        .text-muted { color: #94a3b8 !important; }
      }

      ::ng-deep .source-menu-panel {
        background-color: var(--dark-sidebarbg, #1e293b) !important;
        border-color: var(--dark-formborderColor, #334155) !important;
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3), 0 8px 10px -6px rgba(0,0,0,0.3) !important;
        .source-menu-btn {
          &:hover {
            background-color: var(--dark-hoverbgcolor, #334155) !important;
          }
        }
        .source-menu-text {
          color: #f8fafc;
        }
      }
    }
  `]
})
export class LeadsComponent implements OnInit, AfterViewInit {
  viewMode: 'table' | 'card' = 'table';
  isLoading = true;
  hasError = false;

  availableStatuses: { id: number; enum: string; displayName: string }[] = [];
  availableSources: any[] = [];
  priorityTiers = LEAD_PRIORITY_TIERS;

  tableColumns: TableColumn<Lead>[] = [
    { key: 'lead', header: 'Lead', type: 'custom', exportValueFn: r => `${r.name} (${r.role})`, filter: { type: 'text' } },
    { key: 'contactInfo', header: 'Contact Info', type: 'custom', maxWidth: '170px', exportValueFn: r => `${r.email || 'N/A'} / ${r.phone || 'N/A'}`, filter: { type: 'text' } },
    {
      key: 'status', header: 'Status', type: 'custom', exportValueFn: r => this.getStatusDisplayName(r.status),
      filter: { type: 'select', getValue: r => (r.status || '').toUpperCase() },
    },
    { key: 'source', header: 'Source', type: 'custom', exportValueFn: r => r.source || '—', maxWidth: '140px', filter: { type: 'text' } },
    {
      key: 'priority', header: 'Priority', type: 'custom', exportValueFn: r => r.priorityDisplayName || this.getPriorityLabel(r.priority || '') || '—',
      filter: { type: 'text' },
    },
    {
      key: 'subCategory', header: 'Sub Category', type: 'custom', maxWidth: '150px',
      exportValueFn: r => r.prioritySubCategoryDisplayName || this.getSubCategoryLabel(r.prioritySubCategory || '') || '—',
      filter: { type: 'text' },
    },
    { key: 'assignedTo', header: 'Assigned To', type: 'custom', exportValueFn: r => r.assignedTo, filter: { type: 'text' } },
    {
      key: 'addedBy', header: 'Added By', type: 'two-line', valueFn: r => r.addedBy, subFn: r => r.addedByRole, maxWidth: '150px',
      filter: { type: 'text', getValue: r => `${r.addedBy} ${r.addedByRole}` },
    },
    { key: 'countryUniversity', header: 'Country / University', type: 'custom', maxWidth: '170px', exportValueFn: r => `${r.country || 'N/A'} / ${r.university || 'N/A'}`, filter: { type: 'text' } },
    {
      key: 'leadDate', header: 'Lead Date', type: 'date', valueFn: r => r.leadDate,
      filter: { type: 'date-range', getValue: r => (r.leadDateRaw ? new Date(r.leadDateRaw) : null) },
    },
    { key: 'actions', header: 'Actions', type: 'actions', align: 'right' },
  ];

  private searchText = '';

  dataSource = new MatTableDataSource<Lead>([]);

  /**
   * Options for the 'status' header filter, from the same availableStatuses
   * loaded for the status-change menu.
   *
   * NOTE: this table view is fed `dataSource.filteredData` (post-search,
   * pre-pagination) while `MatPaginator` below only actually drives the
   * separate card view — the table view already shows all ~100 fetched
   * leads unpaginated today, independent of this filter feature. Header
   * filters apply on top of whatever rows are already there, consistent
   * with the existing search box; this pre-existing quirk is unrelated to
   * filtering and intentionally left as-is.
   */
  get totalLeadsCount(): number {
    return this.dataSource?.data?.length || 0;
  }

  get registeredLeadsCount(): number {
    return (this.dataSource?.data || []).filter(l => {
      const st = (l.status || '').toUpperCase();
      return st === 'REGISTERED' || st === 'WON' || st === 'ACTIVE' || st === 'ENROLLED';
    }).length;
  }

  get conversionRatePercentage(): number {
    const total = this.totalLeadsCount;
    if (!total) return 0;
    return Math.round((this.registeredLeadsCount / total) * 100);
  }

  get pendingConversionsCount(): number {
    return (this.dataSource?.data || []).filter(l => (l.status || '').toUpperCase() === 'PENDING_CONVERSION_APPROVAL').length;
  }

  get highPriorityLeadsCount(): number {
    return (this.dataSource?.data || []).filter(l => (l.priority || '').toUpperCase() === 'HIGH').length;
  }

  get filterOptionsMap(): Record<string, TableFilterOption[]> {
    return {
      status: this.availableStatuses.map(s => ({ value: s.enum, label: s.displayName })),
    };
  }

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private notificationService: NotificationService,
    private leadService: LeadService,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private masterDataService: MasterDataService,
    private translate: TranslateService,
    private authService: AuthService
  ) {
    this.dataSource.filterPredicate = createSearchPredicate();
  }

  ngOnInit(): void {
    this.loadStudentStatuses();
    this.loadLeadSources();
    this.loadLeads();
    this.route.queryParams.subscribe(params => {
      if (params['openAdd'] === 'true') {
        setTimeout(() => this.addLead(), 100);
      }
    });
  }

  loadStudentStatuses(): void {
    this.leadService.getStudentStatuses().subscribe({
      next: (res) => {
        // PENDING_CONVERSION_APPROVAL is reached only through the dedicated Convert-to-Student
        // flow (see STATUS_HIDDEN_FROM_GENERIC_MENU above) — never offered as a manual pick here.
        this.availableStatuses = (res.data || []).filter((s: any) => s.enum !== STATUS_HIDDEN_FROM_GENERIC_MENU);
      },
      error: (err) => {
        console.error('Failed to load student statuses:', err);
        this.availableStatuses = [
          { id: 1, enum: 'LEAD', displayName: 'Lead' },
          { id: 2, enum: 'REGISTERED', displayName: 'Registered' },
          { id: 3, enum: 'LOST', displayName: 'Lost' },
          { id: 4, enum: 'PROSPECTIVE', displayName: 'Prospective' },
          { id: 5, enum: 'CONTACTED', displayName: 'Contacted' },
          { id: 6, enum: 'IN_PROGRESS', displayName: 'In Progress' },
          { id: 7, enum: 'FOLLOWUP', displayName: 'Followup' },
          { id: 8, enum: 'DOCUMENT_SUBMITTED', displayName: 'Document Submitted' }
        ];
      }
    });
  }

  get isPartnerRole(): boolean {
    const role = (this.authService.currentUserValue?.role || '').toUpperCase();
    return role === 'REFERRAL' || role === 'COMPANY';
  }

  /** Own-lead-only, and only from plain LEAD status — matches LeadConversionService's own check
   *  on the backend exactly, so this button is never shown for a state the API would reject. */
  canConvertToStudent(lead: Lead): boolean {
    return this.isPartnerRole && (lead.status || '').toUpperCase() === 'LEAD';
  }

  /** Admin rejected this lead's conversion and the partner hasn't acknowledged or disputed yet. */
  isConversionRejected(lead: Lead): boolean {
    return lead.conversionState === 'REJECTED' && (lead.status || '').toUpperCase() === 'LEAD';
  }

  get rejectedConversionLeads(): Lead[] {
    return this.dataSource.data.filter(l => this.isConversionRejected(l));
  }

  acknowledgeRejection(lead: Lead): void {
    if (!lead.id) return;
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Acknowledge Rejection?',
        message: 'The lead stays editable — fix the issue and use "Convert to Student" to resubmit whenever you\'re ready.',
        confirmText: 'Acknowledge',
        icon: 'check'
      }
    });
    dialogRef.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      lead.isRespondingToRejection = true;
      this.leadService.acknowledgeConversionRejection(lead.id!).subscribe({
        next: () => {
          this.notificationService.showSuccessToast('Rejection acknowledged.', 'Success');
          this.loadLeads();
        },
        error: (err) => {
          lead.isRespondingToRejection = false;
          const errorMessage = err.error?.message || err.message || 'Failed to acknowledge rejection.';
          this.notificationService.showErrorPopup(errorMessage, 'Request Failed', 'Close').subscribe();
        }
      });
    });
  }

  disputeRejection(lead: Lead): void {
    if (!lead.id) return;
    const dialogRef = this.dialog.open(ConversionDisputeDialogComponent, {
      width: '480px',
      maxWidth: '95vw',
      disableClose: true,
      data: { leadName: lead.name, rejectionReason: lead.conversionRejectionReason }
    });
    dialogRef.afterClosed().subscribe((result: { confirmed: boolean; reason: string } | undefined) => {
      if (!result?.confirmed) return;
      lead.isRespondingToRejection = true;
      this.leadService.disputeConversionRejection(lead.id!, result.reason).subscribe({
        next: () => {
          this.notificationService.showSuccessToast('Rejection disputed — sent back to Admin for re-review.', 'Success');
          this.loadLeads();
        },
        error: (err) => {
          lead.isRespondingToRejection = false;
          const errorMessage = err.error?.message || err.message || 'Failed to dispute rejection.';
          this.notificationService.showErrorPopup(errorMessage, 'Request Failed', 'Close').subscribe();
        }
      });
    });
  }

  viewConversionHistory(lead: Lead): void {
    if (!lead.id) return;
    this.dialog.open(ConversionHistoryDialogComponent, {
      width: '460px',
      maxWidth: '92vw',
      panelClass: 'conversion-history-dialog',
      data: { studentId: lead.id, leadName: lead.name }
    });
  }

  convertToStudent(lead: Lead): void {
    if (!lead.id) return;
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Convert to Student?',
        message: 'Submit this lead for Admin approval to become an active student?',
        confirmText: 'Submit for Approval',
        icon: 'user-check'
      }
    });

    dialogRef.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.leadService.requestConversion(lead.id!).subscribe({
        next: () => {
          this.notificationService.showSuccessToast('Submitted for Admin approval.', 'Success');
          this.loadLeads();
        },
        error: (err) => {
          const errorMessage = err.error?.message || err.message || 'Failed to submit for conversion.';
          this.notificationService.showErrorPopup(errorMessage, 'Request Failed', 'Close').subscribe();
        }
      });
    });
  }

  loadLeadSources(): void {
    this.masterDataService.getLeadSources().subscribe({
      next: (res) => {
        this.availableSources = res.data || [];
      },
      error: (err) => {
        console.error('Failed to load lead sources:', err);
        this.availableSources = [
          { id: 1, enum: 'INSTAGRAM', displayName: 'Instagram' },
          { id: 2, enum: 'FACEBOOK', displayName: 'Facebook' },
          { id: 3, enum: 'GOOGLE_SEARCH', displayName: 'Google Search' },
          { id: 4, enum: 'WHATSAPP', displayName: 'WhatsApp' },
          { id: 5, enum: 'REFERRAL', displayName: 'Referral' },
          { id: 6, enum: 'COLLEGE_SEMINAR', displayName: 'College Seminar' },
          { id: 7, enum: 'FLYERS', displayName: 'Flyers' },
          { id: 8, enum: 'OTHER', displayName: 'Other' }
        ];
      }
    });
  }

  getStatusDisplayName(status: string): string {
    if (!status) return this.translate.instant('leads.notAvailable');
    const cleanStatus = status.trim().toUpperCase();
    const match = this.availableStatuses.find(s => s.enum === cleanStatus);
    if (match) return match.displayName;
    return status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }

  getStatusClass(status: string): string {
    if (!status) return 'lead';
    return status.toLowerCase().replace(/_/g, '-');
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  loadLeads(): void {
    this.isLoading = true;
    this.hasError = false;
    this.leadService.getLeads(0, 100).subscribe({
      next: (res) => {
        this.isLoading = false;
        const raw: any[] = res?.data?.content || res?.data || res?.content || (Array.isArray(res) ? res : []);
        this.dataSource.data = raw.map(l => this.mapLead(l));
        if (this.paginator) {
          this.dataSource.paginator = this.paginator;
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.hasError = true;
        console.error('Failed to load leads:', err);
      }
    });
  }

  /** Map a raw API lead object to the Lead display model */
  private mapLead(l: any): Lead {
    const u = l.user || {};
    const fullName = u.fullName || (u.firstName ? u.firstName + ' ' + (u.lastName || '') : '').trim() || l.fullName || 'Unknown User';

    const assignedEmployee = l.assignedBy || {};
    const assignedName = assignedEmployee.fullName || (assignedEmployee.firstName ? assignedEmployee.firstName + ' ' + (assignedEmployee.lastName || '') : '').trim() || 'Unassigned';
    const assignedAvatar = assignedEmployee.profilePicture || assignedEmployee.avatar || '/assets/images/profile/user-1.jpg';

    const addedByUser = l.createdByUser || {};
    const addedByName = addedByUser.fullName || (addedByUser.firstName ? addedByUser.firstName + ' ' + (addedByUser.lastName || '') : '').trim() || 'System';
    const addedByRole = l.branchName || addedByUser.role || addedByUser.roleName || 'System';

    const rawDate = l.createdAt || l.leadDate || '';
    const leadDate = rawDate ? new Date(rawDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

    return {
      id: l.id,
      name: fullName,
      role: l.courseName || u.role || 'Lead',
      avatar: u.profilePicture || u.avatar || '/assets/images/profile/user-1.jpg',
      email: u.email || l.email || '',
      phone: u.phone || l.phone || '',
      status: (l.status || 'pending').toLowerCase(),
      assignedTo: assignedName,
      assignedAvatar: assignedAvatar,
      addedBy: addedByName,
      addedByRole: addedByRole,
      country: l.countryName || l.country || '',
      university: l.universityName || l.university || '',
      leadDate: leadDate,
      leadDateRaw: rawDate,
      branchId: l.branch?.id || l.branchId || u.branchId || null,
      countryCode: l.mcc?.mobileCode || u.mcc?.mobileCode || l.countryCode || u.countryCode || '+91',
      counsellorId: l.assignedTo?.id || l.assignedBy?.id || l.counsellorId || null,
      countryId: l.country?.id || l.countryId || null,
      universityId: l.university?.id || l.universityId || null,
      source: l.source || '—',
      course: l.courseName || l.course || '',
      intake: l.intakePeriod || l.intake || '',
      priority: l.priority || '',
      priorityDisplayName: l.priorityDisplayName || '',
      prioritySubCategory: l.prioritySubCategory || '',
      prioritySubCategoryDisplayName: l.prioritySubCategoryDisplayName || '',
      conversionState: l.conversionState || null,
      conversionRejectionReason: l.conversionRejectionReason || null
    };
  }

  getPriorityLabel(priority: string): string {
    return getPriorityTierLabel(priority);
  }

  getSubCategoryLabel(subCategory: string): string {
    return getPrioritySubCategoryLabel(subCategory);
  }

  getSubCategoriesForPriority(priority: string | undefined): { value: string; label: string }[] {
    return getSubCategoriesForTier(priority);
  }

  changePriority(lead: Lead, newPriority: string): void {
    if (lead.priority === newPriority) return;
    if (!lead.id) return;
    lead.isUpdatingPriority = true;
    this.leadService.updateStudentPriority(lead.id, { priority: newPriority }).subscribe({
      next: () => {
        lead.isUpdatingPriority = false;
        this.notificationService.showSuccessToast(`Priority updated to ${getPriorityTierLabel(newPriority)}.`, 'Success');
        this.loadLeads();
      },
      error: (err) => {
        lead.isUpdatingPriority = false;
        console.error('Failed to update priority:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to update priority.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  changePriorityAndSubCategory(lead: Lead, newPriority: string, newSubCategory: string): void {
    if (lead.priority === newPriority && lead.prioritySubCategory === newSubCategory) return;
    if (!lead.id) return;
    lead.isUpdatingPriority = true;
    lead.isUpdatingSubCategory = true;
    this.leadService.updateStudentPriority(lead.id, { priority: newPriority, prioritySubCategory: newSubCategory }).subscribe({
      next: () => {
        lead.isUpdatingPriority = false;
        lead.isUpdatingSubCategory = false;
        this.notificationService.showSuccessToast(`Priority updated to ${getPriorityTierLabel(newPriority)} and sub-category to ${getPrioritySubCategoryLabel(newSubCategory)}.`, 'Success');
        this.loadLeads();
      },
      error: (err) => {
        lead.isUpdatingPriority = false;
        lead.isUpdatingSubCategory = false;
        console.error('Failed to update priority and sub-category:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to update priority and sub-category.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  changeSubCategory(lead: Lead, newSubCategory: string): void {
    if (lead.prioritySubCategory === newSubCategory) return;
    if (!lead.id) return;
    lead.isUpdatingSubCategory = true;
    this.leadService.updateStudentPriority(lead.id, { prioritySubCategory: newSubCategory }).subscribe({
      next: () => {
        lead.isUpdatingSubCategory = false;
        this.notificationService.showSuccessToast(`Sub-category updated to ${getPrioritySubCategoryLabel(newSubCategory)}.`, 'Success');
        this.loadLeads();
      },
      error: (err) => {
        lead.isUpdatingSubCategory = false;
        console.error('Failed to update sub-category:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to update sub-category.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  applyFilter(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
    this.dataSource.filter = encodeSearch(this.searchText);
  }

  openImportDialog(): void {
    const dialogRef = this.dialog.open(ImportLeadsDialogComponent, {
      width: '760px',
      maxWidth: '95vw',
      panelClass: 'import-leads-dialog-panel',
      disableClose: true
    });

    // Refresh immediately when import succeeds, while dialog is still open
    dialogRef.componentInstance.importSuccess.subscribe(() => {
      this.loadLeads();
    });

    dialogRef.afterClosed().subscribe(hasUploaded => {
      if (hasUploaded) {
        this.loadLeads();
      }
    });
  }

  addLead(): void {
    const dialogRef = this.dialog.open(AddLeadDialogComponent, {
      width: '1000px',
      maxWidth: '95vw',
      height: '680px',
      maxHeight: '95vh',
      panelClass: 'onboarding-dialog',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Send payload to backend API here
        this.leadService.createLead(result).subscribe({
          next: () => {
            this.notificationService.showSuccessPopup(
              'New sales lead created and assigned to the queue.',
              'Lead Created',
              'Done'
            ).subscribe(() => {
              this.notificationService.showSuccessToast(this.translate.instant('leads.toast.leadCreated'), this.translate.instant('common.success'));
              this.loadLeads(); // Refresh list
            });
          },
          error: (err) => {
             console.error('Failed to create lead:', err);
             const errorMessage = err.error?.message || err.message || 'Failed to create student lead.';
             this.notificationService.showErrorPopup(errorMessage, 'Creation Failed', 'Close').subscribe();
          }
        });
      }
    });
  }

  viewDetails(lead: Lead): void {
    const dialogRef = this.dialog.open(LeadDetailsDialogComponent, {
      data: lead,
      width: '600px',
      maxWidth: '95vw',
      panelClass: 'lead-details-dialog'
    });
    // The details dialog can submit / acknowledge / dispute a conversion — refresh if it did.
    dialogRef.afterClosed().subscribe(result => {
      if (result === 'refresh') this.loadLeads();
    });
  }

  editLead(lead: Lead): void {
    if (!lead.id) return;

    this.leadService.getLead(lead.id).subscribe({
      next: (res) => {
        const fullLead = res?.data || res;
        const dialogRef = this.dialog.open(AddLeadDialogComponent, {
          width: '1000px',
          maxWidth: '95vw',
          height: '680px',
          maxHeight: '95vh',
          panelClass: 'onboarding-dialog',
          disableClose: true,
          data: fullLead
        });

        dialogRef.afterClosed().subscribe(result => {
          if (result) {
            this.leadService.updateLead(lead.id!, result).subscribe({
              next: () => {
                this.notificationService.showSuccessToast(this.translate.instant('leads.toast.updatesSaved', { name: lead.name }), this.translate.instant('leads.toast.changesSaved'));
                this.loadLeads(); // Refresh the list
              },
              error: (err) => {
                console.error('Failed to update lead:', err);
                const errorMessage = err.error?.message || err.message || 'Failed to update student lead.';
                this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
              }
            });
          }
        });
      },
      error: (err) => {
        console.error('Failed to load lead details:', err);
        this.notificationService.showErrorPopup('Failed to load lead details.', 'Error', 'Close').subscribe();
      }
    });
  }

  changeStatus(lead: Lead, newStatus: string): void {
    if (lead.status.toUpperCase() === newStatus) return;

    if (newStatus === 'LOST') {
      const dialogRef = this.dialog.open(ReasonDialogComponent, {
        width: '400px',
        panelClass: 'reason-dialog'
      });

      dialogRef.afterClosed().subscribe((reason) => {
        if (reason) {
          this.executeStatusUpdate(lead, newStatus, reason);
        }
      });
    } else {
      this.executeStatusUpdate(lead, newStatus);
    }
  }

  changeSource(lead: Lead, displayName: string, sourceEnum: string): void {
    const requiresInput = ['PERSON', 'OTHER'].includes(sourceEnum?.toUpperCase());
    if (requiresInput) {
      // Defer dialog open until after the mat-menu has fully closed and Angular Material
      // has finished restoring focus — otherwise the dialog intermittently fails to open.
      setTimeout(() => {
        const dialogRef = this.dialog.open(SourceDialogComponent, {
          width: '420px',
          panelClass: 'source-dialog',
          data: { sourceType: displayName }
        });
        dialogRef.afterClosed().subscribe((customText: string | undefined) => {
          if (customText) {
            this.executeSourceUpdate(lead, customText);
          }
        });
      }, 150);
    } else {
      if (lead.source === displayName) return;
      this.executeSourceUpdate(lead, displayName);
    }
  }

  private executeSourceUpdate(lead: Lead, source: string): void {
    if (!lead.id) return;
    lead.isUpdatingSource = true;
    this.leadService.updateLeadSource(lead.id, source).subscribe({
      next: () => {
        lead.isUpdatingSource = false;
        this.notificationService.showSuccessToast(this.translate.instant('leads.toast.sourceUpdated', { source }), this.translate.instant('common.success'));
        this.loadLeads();
      },
      error: (err) => {
        lead.isUpdatingSource = false;
        console.error('Failed to update source:', err);
        const errorMessage = err.error?.message || err.message || 'An unexpected error occurred while updating the source.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  private executeStatusUpdate(lead: Lead, status: string, reason?: string): void {
    if (!lead.id) return;
    lead.isUpdatingStatus = true;
    this.leadService.updateLeadStatus(lead.id, status, reason).subscribe({
      next: () => {
        lead.isUpdatingStatus = false;
        this.notificationService.showSuccessToast(this.translate.instant('leads.toast.statusUpdated', { status }), this.translate.instant('common.success'));
        this.loadLeads();
      },
      error: (err) => {
        lead.isUpdatingStatus = false;
        console.error('Failed to update status:', err);
        const errorMessage = err.error?.message || err.message || 'An unexpected error occurred while updating the status.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  deleteLead(lead: Lead): void {
    if (!lead.id) return;
    this.notificationService.showErrorPopup(
      this.translate.instant('leads.confirmDeleteMessage', { name: lead.name }),
      this.translate.instant('leads.confirmDeleteTitle'),
      this.translate.instant('common.delete')
    ).subscribe(() => {
      this.leadService.deleteLead(lead.id!).subscribe({
        next: () => {
          this.notificationService.showSuccessToast(this.translate.instant('leads.toast.leadDeleted', { name: lead.name }), this.translate.instant('leads.toast.deleted'));
          this.loadLeads();
        },
        error: (err) => {
          console.error('Failed to delete lead:', err);
          const errorMessage = err.error?.message || err.message || this.translate.instant('leads.toast.deleteFailed');
          this.notificationService.showErrorPopup(errorMessage, this.translate.instant('leads.toast.deletionFailedTitle'), this.translate.instant('common.close')).subscribe();
        }
      });
    });
  }
}
