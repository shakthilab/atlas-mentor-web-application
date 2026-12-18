import { Component, OnInit, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationService } from '../../../core/services/notification.service';
import { StudentService, RegisteredStudentDto } from '../../../core/services/student.service';
import { LeadService } from '../../../core/services/lead.service';
import { StudentDetailsDialogComponent } from './student-details-dialog/student-details-dialog.component';
import { AddLeadDialogComponent } from '../leads/add-lead-dialog/add-lead-dialog.component';
import { TableColumn } from '../data-table/data-table.models';
import { createSearchPredicate, encodeSearch } from '../data-table/table-filter.util';
import { getPriorityTierLabel, getPrioritySubCategoryLabel, LEAD_PRIORITY_TIERS, getSubCategoriesForTier } from '../../constants/lead-classification.constants';
import { TranslateService } from '@ngx-translate/core';

export interface Student {
  id: number;
  name: string;
  major: string;
  avatar: string;
  email: string;
  phone: string;
  status: 'enrolled' | 'pending' | 'completed';
  counsellor: string;
  counsellorAvatar: string;
  addedBy: string;
  addedByRole: string;
  country: string;
  university: string;
  joinedDate: string;
  joinedDateRaw?: string;
  rawStatus?: string;
  isActive?: boolean;
  source?: string;
  priority?: string;
  priorityDisplayName?: string;
  prioritySubCategory?: string;
  prioritySubCategoryDisplayName?: string;
  isUpdatingPriority?: boolean;
  isUpdatingSubCategory?: boolean;
}

@Component({
  selector: 'app-students',
  template: `
    <div class="students-page-container">
      <!-- Page Header -->
      <div class="page-head m-b-20">
        <div>
          <div class="eyebrow">Management</div>
          <h1 class="page-title">Students Directory</h1>
          <p class="page-sub">Track every enrolled and prospective student in one place.</p>
        </div>
      </div>

      <!-- KPI Summary Bar -->
      <div class="kpi-grid m-b-24">
        <!-- Card 1: Total Registered -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Registered Students</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-dark">{{ totalStudentsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-primary text-primary">
              <i-tabler name="school" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-primary f-w-600">Total enrolled</span> across branches
          </div>
        </div>

        <!-- Card 2: Active Enrollment -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Active Enrolled</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-success">{{ enrolledStudentsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-success text-success">
              <i-tabler name="user-check" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-success f-w-600">Active status</span> students
          </div>
        </div>

        <!-- Card 3: Pending Review -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">Pending Review</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-indigo">{{ pendingReviewCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-indigo text-indigo">
              <i-tabler name="clock" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-indigo f-w-600">Awaiting processing</span>
          </div>
        </div>

        <!-- Card 4: High Priority -->
        <div class="kpi-card cardWithShadow p-20">
          <div class="d-flex align-items-center justify-content-between">
            <div>
              <span class="kpi-label text-muted f-s-13 f-w-600 d-block m-b-4">High Priority (P1)</span>
              <h3 class="kpi-value f-w-700 f-s-24 m-b-0 text-warning">{{ highPriorityStudentsCount }}</h3>
            </div>
            <div class="kpi-icon-box bg-light-warning text-warning">
              <i-tabler name="flame" class="icon-24"></i-tabler>
            </div>
          </div>
          <div class="kpi-footer m-t-12 f-s-12 text-muted">
            <span class="text-warning f-w-600">Requires focus</span>
          </div>
        </div>
      </div>

      <mat-card class="cardWithShadow">
        <mat-card-header class="d-flex align-items-center justify-content-between p-x-24 p-y-16">
          <mat-card-title>
            <h5 class="mat-headline-6 f-w-600 m-b-0">{{ 'students.title' | translate }}</h5>
          </mat-card-title>
          <div class="header-actions d-flex align-items-center gap-12">
            <div class="search-box">
              <i-tabler name="search" class="icon-16 search-icon"></i-tabler>
              <input (keyup)="applyFilter($event)" [placeholder]="'students.searchPlaceholder' | translate" class="search-input" />
            </div>
            <div class="view-mode-toggle d-flex align-items-center">
              <button (click)="viewMode = 'table'" class="toggle-btn" [class.active]="viewMode === 'table'" title="Table View">
                <i-tabler name="list" class="icon-18"></i-tabler>
              </button>
              <button (click)="viewMode = 'card'" class="toggle-btn" [class.active]="viewMode === 'card'" title="Card View">
                <i-tabler name="layout-grid" class="icon-18"></i-tabler>
              </button>
            </div>
            <button mat-flat-button color="primary" class="add-btn desktop-add-btn d-flex align-items-center" (click)="addStudent()">
              <i-tabler name="plus" class="icon-18 m-r-4"></i-tabler>
              {{ 'students.addStudent' | translate }}
            </button>
          </div>
        </mat-card-header>

        <mat-card-content class="p-0">
          <!-- Shared dummy empty menu used when a column is in loading state -->
          <mat-menu #loadingMenu="matMenu"></mat-menu>

          <!-- Loading State -->
          <div *ngIf="isLoading" class="d-flex justify-content-center align-items-center p-24">
            <i-tabler name="loader" class="icon-24 spinning text-primary m-r-8"></i-tabler>
            <span class="f-s-14 text-muted">{{ 'students.loading' | translate }}</span>
          </div>

          <!-- Error State -->
          <div *ngIf="!isLoading && hasError" class="d-flex flex-column justify-content-center align-items-center p-24">
            <i-tabler name="alert-circle" class="icon-48 text-danger m-b-8"></i-tabler>
            <h6 class="mat-subtitle-1 m-b-4">{{ 'students.loadFailedTitle' | translate }}</h6>
            <span class="f-s-14 text-muted m-b-16">{{ 'leads.loadFailedDesc' | translate }}</span>
            <button mat-stroked-button color="primary" (click)="loadStudents(0, 10)">{{ 'common.tryAgain' | translate }}</button>
          </div>

          <!-- Empty State -->
          <div *ngIf="!isLoading && !hasError && dataSource.data.length === 0" class="d-flex flex-column justify-content-center align-items-center p-24">
            <i-tabler name="inbox" class="icon-48 text-muted m-b-8"></i-tabler>
            <h6 class="mat-subtitle-1 m-b-4">{{ 'students.noStudentsFound' | translate }}</h6>
            <span class="f-s-14 text-muted">{{ 'students.noRegisteredStudents' | translate }}</span>
          </div>

          <div *ngIf="!isLoading && !hasError && dataSource.data.length > 0 && viewMode === 'table'" class="view-container">
            <app-data-table
              [columns]="tableColumns"
              [mobileColumns]="['contactInfo', 'status', 'activeStatus', 'priority', 'subCategory', 'counsellor', 'countryUniversity', 'joinedDate']"
              [rows]="dataSource.filteredData"
              trackByKey="id"
              [clickableRows]="true"
              exportFileName="students"
              noFilterResultsMessage="No students on this page match the current filters."
              (rowClick)="viewProfile($event)"
            >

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

              <ng-template appRowActions let-element="row">
                <button mat-icon-button [matMenuTriggerFor]="menu" class="text-muted" (click)="$event.stopPropagation()">
                  <i-tabler name="dots" class="icon-18"></i-tabler>
                </button>
                <mat-menu #menu="matMenu" class="cardWithShadow">
                  <button mat-menu-item (click)="viewProfile(element)">
                    <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                    <span>View profile</span>
                  </button>
                  <button mat-menu-item (click)="editDetails(element)">
                    <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                    <span>Edit details</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item *ngIf="!element.isActive" (click)="toggleStatus(element)">
                    <i-tabler name="user-check" class="icon-16 m-r-8 text-success"></i-tabler>
                    <span>Activate</span>
                  </button>
                  <button mat-menu-item *ngIf="element.isActive" (click)="toggleStatus(element)">
                    <i-tabler name="user-x" class="icon-16 m-r-8 text-warning"></i-tabler>
                    <span>Deactivate</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item class="text-danger" (click)="removeStudent(element)">
                    <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                    <span>Remove</span>
                  </button>
                </mat-menu>
              </ng-template>
            </app-data-table>
          </div>

          <!-- Card View -->
          <div *ngIf="!isLoading && !hasError && dataSource.data.length > 0 && viewMode === 'card'" class="card-grid view-container p-24">
            <mat-card *ngFor="let element of dataSource.filteredData" class="student-card cardWithShadow cursor-pointer" (click)="viewProfile(element)">
              <mat-card-content class="p-16">
                <div class="d-flex align-items-center m-b-16">
                  <img [src]="element.avatar" class="rounded-circle m-r-12 object-cover flex-shrink-0" width="48" height="48" />
                  <div class="min-w-0 flex-grow-1">
                    <h6 class="mat-subtitle-1 f-w-600 m-b-0 text-truncate">{{ element.name }}</h6>
                    <span class="f-s-13 text-muted text-truncate d-block">{{ element.major || 'No Course' }}</span>
                  </div>
                  <div class="m-l-auto flex-shrink-0">
                    <button mat-icon-button [matMenuTriggerFor]="cardMenu" class="text-muted" (click)="$event.stopPropagation()">
                      <i-tabler name="dots-vertical" class="icon-18"></i-tabler>
                    </button>
                    <mat-menu #cardMenu="matMenu" class="cardWithShadow">
                      <button mat-menu-item (click)="viewProfile(element)">
                        <i-tabler name="eye" class="icon-16 m-r-8"></i-tabler>
                        <span>{{ 'students.viewProfile' | translate }}</span>
                      </button>
                      <button mat-menu-item (click)="editDetails(element)">
                        <i-tabler name="edit" class="icon-16 m-r-8"></i-tabler>
                        <span>{{ 'employees.editDetails' | translate }}</span>
                      </button>
                      <mat-divider></mat-divider>
                      <button mat-menu-item *ngIf="!element.isActive" (click)="toggleStatus(element)">
                        <i-tabler name="user-check" class="icon-16 m-r-8 text-success"></i-tabler>
                        <span>{{ 'common.activate' | translate }}</span>
                      </button>
                      <button mat-menu-item *ngIf="element.isActive" (click)="toggleStatus(element)">
                        <i-tabler name="user-x" class="icon-16 m-r-8 text-warning"></i-tabler>
                        <span>{{ 'common.deactivate' | translate }}</span>
                      </button>
                      <mat-divider></mat-divider>
                      <button mat-menu-item class="text-danger" (click)="removeStudent(element)">
                        <i-tabler name="trash" class="icon-16 m-r-8 text-danger"></i-tabler>
                        <span>{{ 'students.remove' | translate }}</span>
                      </button>
                    </mat-menu>
                  </div>
                </div>

                <div class="d-flex align-items-center justify-content-between m-b-8">
                  <span class="f-s-13 text-muted d-flex align-items-center text-truncate">
                    <i-tabler name="mail" class="icon-15 m-r-6 flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.email || '—' }}</span>
                  </span>
                </div>
                <div class="d-flex align-items-center justify-content-between m-b-14">
                  <span class="f-s-13 text-muted d-flex align-items-center text-truncate">
                    <i-tabler name="phone" class="icon-15 m-r-6 flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.phone || '—' }}</span>
                  </span>
                </div>

                <!-- Priority & SubCategory in Card View -->
                <div class="d-flex align-items-center gap-8 flex-wrap m-b-12" (click)="$event.stopPropagation()">
                  <span class="priority-badge cursor-pointer d-inline-flex align-items-center"
                        [ngClass]="element.priority ? element.priority.toLowerCase() : 'none'"
                        [matMenuTriggerFor]="element.isUpdatingPriority ? loadingMenu : cardPriorityMenu">
                    {{ element.priority ? (element.priorityDisplayName || getPriorityLabel(element.priority)) : ('leads.notSet' | translate) }}
                    <i-tabler *ngIf="!element.isUpdatingPriority" name="chevron-down" class="icon-13 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingPriority" name="loader" class="icon-13 m-l-4 spinning"></i-tabler>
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

                  <span *ngIf="element.prioritySubCategory" class="subcategory-badge cursor-pointer d-inline-flex align-items-center"
                        [matMenuTriggerFor]="element.isUpdatingSubCategory ? loadingMenu : cardSubCatMenu">
                    {{ element.prioritySubCategoryDisplayName || getSubCategoryLabel(element.prioritySubCategory) }}
                    <i-tabler *ngIf="!element.isUpdatingSubCategory" name="chevron-down" class="icon-13 m-l-4"></i-tabler>
                    <i-tabler *ngIf="element.isUpdatingSubCategory" name="loader" class="icon-13 m-l-4 spinning"></i-tabler>
                  </span>
                  <mat-menu #cardSubCatMenu="matMenu" class="subcategory-menu-panel" xPosition="before">
                    <ng-container *ngIf="getSubCategoriesForPriority(element.priority) as subs">
                      <button mat-menu-item *ngFor="let sc of subs" (click)="changeSubCategory(element, sc.value)" class="subcategory-menu-btn">
                        <span class="f-w-500">{{ sc.label }}</span>
                      </button>
                    </ng-container>
                  </mat-menu>
                </div>

                <div class="d-flex align-items-center justify-content-between m-b-14">
                  <div class="d-flex align-items-center min-w-0 me-2">
                    <img [src]="element.counsellorAvatar" class="rounded-circle m-r-8 object-cover flex-shrink-0" width="22" height="22" />
                    <span class="f-s-13 text-muted text-truncate">{{ element.counsellor }}</span>
                  </div>
                  <div class="d-flex gap-8 flex-shrink-0">
                    <span class="status-badge" [ngClass]="element.isActive ? 'active' : 'inactive'">
                      {{ (element.isActive ? 'common.active' : 'common.inactive') | translate }}
                    </span>
                    <span class="status-badge" [ngClass]="element.status">
                      {{ (element.status === 'enrolled' ? 'students.enrolled' : element.status === 'pending' ? 'taskAccountability.pendingReview.pending' : 'students.completed') | translate }}
                    </span>
                  </div>
                </div>

                <mat-divider class="m-b-10"></mat-divider>
                <div class="d-flex align-items-center justify-content-between text-muted f-s-12 m-b-6">
                  <span class="d-flex align-items-center text-truncate me-2" *ngIf="element.country || element.university">
                    <i-tabler name="map-pin" class="icon-13 m-r-4 flex-shrink-0"></i-tabler>
                    <span class="text-truncate">{{ element.country }}{{ element.university ? ' · ' + element.university : '' }}</span>
                  </span>
                  <span class="d-flex align-items-center flex-shrink-0 ms-auto">
                    <i-tabler name="calendar" class="icon-13 m-r-4"></i-tabler>
                    {{ element.joinedDate }}
                  </span>
                </div>
                <div class="d-flex align-items-center text-muted f-s-12" *ngIf="element.source">
                  <span class="d-flex align-items-center"><i-tabler name="world" class="icon-13 m-r-4"></i-tabler> {{ 'leads.colSource' | translate }}: {{ element.source }}</span>
                </div>
              </mat-card-content>
            </mat-card>
          </div>

          <mat-paginator [pageSizeOptions]="[5, 10, 15]" [pageSize]="10" [length]="totalElements" showFirstLastButtons class="p-y-12"></mat-paginator>
        </mat-card-content>
      </mat-card>

      <!-- Mobile FAB -->
      <button mat-fab color="primary" class="mobile-fab" (click)="addStudent()" title="Add Student" aria-label="Add Student">
        <i-tabler name="plus" class="icon-24"></i-tabler>
      </button>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .students-page-container {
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

    .view-container {
      animation: fadeIn 0.4s ease-in-out;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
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

    .student-card {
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

      button.desktop-add-btn {
        white-space: nowrap;
        flex-shrink: 0;
        @media (max-width: 768px) {
          display: none !important;
        }
      }
    }
    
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
    
    /* Status Badges (card view) */
    .status-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 600;
      border-radius: 6px;
      text-transform: capitalize;
      
      &.enrolled {
        background-color: rgba(var(--brand-primary-rgb), 0.1);
        color: var(--brand-primary);
      }
      
      &.pending {
        background-color: rgba(255, 174, 31, 0.1);
        color: #ffae1f;
      }
      
      &.completed {
        background-color: rgba(19, 222, 185, 0.1);
        color: #13deb9;
      }
      
      &.active {
        background-color: rgba(19, 222, 185, 0.1);
        color: #13deb9;
      }
      
      &.inactive {
        background-color: rgba(250, 137, 107, 0.1);
        color: #fa896b;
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

    /* Header Actions */
    .search-box {
      position: relative;
      display: flex;
      align-items: center;
      background-color: #f1f5f9;
      border-radius: 8px;
      padding: 0 12px;
      border: 1px solid #e2e8f0;
      width: 240px;
      height: 38px;
      transition: all 0.2s ease-in-out;
      
      @media (max-width: 576px) {
        width: 100%;
        flex: 1;
        min-width: 0;
      }
      
      &:focus-within {
        background-color: #ffffff;
        border-color: var(--brand-primary);
        box-shadow: 0 0 0 3px rgba(var(--brand-primary-rgb), 0.1);
      }
      
      .search-icon {
        color: #64748b;
        margin-right: 8px;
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

    .gap-12 {
      gap: 12px;
    }
    .m-r-12 { margin-right: 12px; }
    .m-r-8 { margin-right: 8px; }
    .m-r-6 { margin-right: 6px; }
    .m-r-4 { margin-right: 4px; }
    .p-0 { padding: 0 !important; }
    .object-cover { object-fit: cover; }
    .cursor-pointer { cursor: pointer; }
    .text-success { color: #13deb9 !important; }
    .text-warning { color: #ffae1f !important; }

    :host-context(.dark-theme) {
      .student-row:hover {
        background-color: var(--dark-hoverbgcolor);
      }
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
        &.enrolled {
          background-color: rgba(var(--brand-primary-rgb), 0.2);
          color: #a5a2ff;
        }
        &.pending {
          background-color: rgba(255, 174, 31, 0.2);
          color: #ffe082;
        }
        &.completed {
          background-color: rgba(19, 222, 185, 0.2);
          color: #80f1d4;
        }
        &.active {
          background-color: rgba(19, 222, 185, 0.2);
          color: #80f1d4;
        }
        &.inactive {
          background-color: rgba(250, 137, 107, 0.2);
          color: #ffab91;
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
    }
  `]
})
export class StudentsComponent implements OnInit, AfterViewInit, OnDestroy {
  viewMode: 'table' | 'card' = 'table';
  isLoading = false;
  hasError = false;
  totalElements = 0;

  get totalStudentsCount(): number {
    return this.totalElements || this.dataSource?.data?.length || 0;
  }

  get enrolledStudentsCount(): number {
    return this.dataSource?.data ? this.dataSource.data.filter(s => s.status === 'enrolled' || s.isActive !== false).length : 0;
  }

  get pendingReviewCount(): number {
    return this.dataSource?.data ? this.dataSource.data.filter(s => s.status === 'pending').length : 0;
  }

  get highPriorityStudentsCount(): number {
    return this.dataSource?.data ? this.dataSource.data.filter(s => s.priority === 'P1').length : 0;
  }

  tableColumns: TableColumn<Student>[] = [
    {
      key: 'student', header: 'Student', type: 'avatar',
      avatarFn: r => r.avatar, valueFn: r => r.name, subFn: r => r.major,
      filter: { type: 'text', getValue: r => `${r.name} ${r.major}` },
    },
    {
      key: 'contactInfo', header: 'Contact Info', type: 'two-line',
      valueFn: r => r.email, subFn: r => r.phone, maxWidth: '170px',
      filter: { type: 'text', getValue: r => `${r.email} ${r.phone}` },
    },
    {
      key: 'status', header: 'Status', type: 'pill',
      valueFn: r => r.status === 'enrolled' ? 'Enrolled' : r.status === 'pending' ? 'Pending' : 'Completed',
      classFn: r => r.status === 'enrolled' ? 'pill--info' : r.status === 'pending' ? 'pill--warning' : 'pill--success',
      filter: {
        type: 'select',
        options: [
          { value: 'enrolled', label: 'Enrolled' },
          { value: 'pending', label: 'Pending' },
          { value: 'completed', label: 'Completed' },
        ],
        getValue: r => r.status,
      },
    },
    { key: 'source', header: 'Source', type: 'text', valueFn: r => r.source || '—', maxWidth: '110px', filter: { type: 'text' } },
    {
      key: 'priority', header: 'Priority', type: 'custom',
      exportValueFn: r => r.priority ? (r.priorityDisplayName || this.getPriorityLabel(r.priority)) : '—',
      filter: { type: 'text' },
    },
    {
      key: 'subCategory', header: 'Sub Category', type: 'custom',
      exportValueFn: r => r.prioritySubCategoryDisplayName || this.getSubCategoryLabel(r.prioritySubCategory || '') || '—',
      filter: { type: 'text' },
    },
    {
      key: 'activeStatus', header: 'Active', type: 'pill',
      valueFn: r => r.isActive ? 'Active' : 'Inactive',
      classFn: r => r.isActive ? 'pill--success' : 'pill--danger',
      filter: { type: 'boolean', trueLabel: 'Active', falseLabel: 'Inactive', getValue: r => !!r.isActive },
    },
    {
      key: 'counsellor', header: 'Counsellor', type: 'avatar',
      avatarFn: r => r.counsellorAvatar, valueFn: r => r.counsellor,
      filter: { type: 'text' },
    },
    {
      key: 'addedBy', header: 'Added By', type: 'two-line',
      valueFn: r => r.addedBy, subFn: r => r.addedByRole, maxWidth: '150px',
      filter: { type: 'text', getValue: r => `${r.addedBy} ${r.addedByRole}` },
    },
    {
      key: 'countryUniversity', header: 'Country / University', type: 'two-line',
      valueFn: r => r.country, subFn: r => r.university, maxWidth: '170px',
      filter: { type: 'text', getValue: r => `${r.country} ${r.university}` },
    },
    {
      key: 'joinedDate', header: 'Joined Date', type: 'date',
      valueFn: r => r.joinedDate,
      filter: { type: 'date-range', getValue: r => (r.joinedDateRaw ? new Date(r.joinedDateRaw) : null) },
    },
    {
      key: 'actions', header: 'Actions', type: 'actions', align: 'right',
    },
  ];

  private searchText = '';

  dataSource = new MatTableDataSource<Student>([]);
  priorityTiers = LEAD_PRIORITY_TIERS;

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  private destroy$ = new Subject<void>();

  constructor(
    private notificationService: NotificationService,
    private studentService: StudentService,
    private leadService: LeadService,
    private dialog: MatDialog,
    private router: Router,
    private route: ActivatedRoute,
    private translate: TranslateService
  ) {
    this.dataSource.filterPredicate = createSearchPredicate();
  }

  ngOnInit(): void {
    this.loadStudents(0, 10);
  }

  ngAfterViewInit(): void {
    this.paginator.page.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loadStudents(this.paginator.pageIndex, this.paginator.pageSize);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadStudents(page: number, size: number): void {
    this.isLoading = true;
    this.hasError = false;
    this.studentService.getRegisteredStudents(page, size).subscribe({
      next: (res) => {
        this.dataSource.data = res.content.map(mapToStudent);
        this.totalElements = res.totalElements;
        this.isLoading = false;
        this.hasError = false;
      },
      error: () => {
        this.isLoading = false;
        this.hasError = true;
        this.notificationService.showErrorToast(this.translate.instant('students.toast.loadFailed'), this.translate.instant('employees.toast.errorTitle'));
      }
    });
  }

  applyFilter(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
    this.dataSource.filter = encodeSearch(this.searchText);
  }

  addStudent(): void {
    this.router.navigate(['../leads'], { relativeTo: this.route, queryParams: { openAdd: 'true' } });
  }

  viewProfile(student: Student): void {
    this.dialog.open(StudentDetailsDialogComponent, {
      data: student,
      width: '600px',
      maxWidth: '95vw',
      panelClass: 'student-details-dialog'
    });
  }

  editDetails(student: Student): void {
    if (!student.id) return;

    this.leadService.getLead(student.id).subscribe({
      next: (res) => {
        const fullStudent = res?.data || res;
        const dialogRef = this.dialog.open(AddLeadDialogComponent, {
          width: '1000px',
          maxWidth: '95vw',
          height: '680px',
          maxHeight: '95vh',
          panelClass: 'onboarding-dialog',
          disableClose: true,
          data: fullStudent
        });

        dialogRef.afterClosed().subscribe(result => {
          if (result) {
            this.leadService.updateLead(student.id!, result).subscribe({
              next: () => {
                this.notificationService.showSuccessToast(this.translate.instant('leads.toast.updatesSaved', { name: student.name }), this.translate.instant('leads.toast.changesSaved'));
                this.loadStudents(this.paginator?.pageIndex || 0, this.paginator?.pageSize || 10);
              },
              error: (err) => {
                console.error('Failed to update student profile:', err);
                const errorMessage = err.error?.message || err.message || this.translate.instant('students.toast.saveUpdatesFailed');
                this.notificationService.showErrorPopup(errorMessage, this.translate.instant('students.toast.updateFailedTitle'), this.translate.instant('common.close')).subscribe();
              }
            });
          }
        });
      },
      error: (err) => {
        console.error('Failed to load student details:', err);
        this.notificationService.showErrorPopup(this.translate.instant('students.toast.loadDetailsFailed'), this.translate.instant('employees.toast.errorTitle'), this.translate.instant('common.close')).subscribe();
      }
    });
  }

  removeStudent(student: Student): void {
    if (!student.id) return;
    this.notificationService.showErrorPopup(
      this.translate.instant('students.confirmRemoveMessage', { name: student.name }),
      this.translate.instant('employees.confirmDeleteTitle'),
      this.translate.instant('common.delete')
    ).subscribe(() => {
      this.leadService.deleteLead(student.id).subscribe({
        next: () => {
          this.notificationService.showSuccessToast(this.translate.instant('students.toast.removed', { name: student.name }), this.translate.instant('leads.toast.deleted'));
          this.loadStudents(this.paginator?.pageIndex || 0, this.paginator?.pageSize || 10);
        },
        error: (err) => {
          console.error('Failed to remove student:', err);
          const errorMessage = err.error?.message || err.message || this.translate.instant('students.toast.removeFailed');
          this.notificationService.showErrorPopup(errorMessage, this.translate.instant('students.toast.deletionFailedTitle'), this.translate.instant('common.close')).subscribe();
        }
      });
    });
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

  changePriority(student: Student, newPriority: string): void {
    if (student.priority === newPriority) return;
    if (!student.id) return;
    student.isUpdatingPriority = true;
    this.studentService.updateStudentPriority(student.id, { priority: newPriority }).subscribe({
      next: () => {
        student.isUpdatingPriority = false;
        this.notificationService.showSuccessToast(`Priority updated to ${getPriorityTierLabel(newPriority)}.`, 'Success');
        this.loadStudents(this.paginator?.pageIndex || 0, this.paginator?.pageSize || 10);
      },
      error: (err) => {
        student.isUpdatingPriority = false;
        console.error('Failed to update priority:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to update priority.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  changePriorityAndSubCategory(student: Student, newPriority: string, newSubCategory: string): void {
    if (student.priority === newPriority && student.prioritySubCategory === newSubCategory) return;
    if (!student.id) return;
    student.isUpdatingPriority = true;
    student.isUpdatingSubCategory = true;
    this.studentService.updateStudentPriority(student.id, { priority: newPriority, prioritySubCategory: newSubCategory }).subscribe({
      next: () => {
        student.isUpdatingPriority = false;
        student.isUpdatingSubCategory = false;
        this.notificationService.showSuccessToast(`Priority updated to ${getPriorityTierLabel(newPriority)} and sub-category to ${getPrioritySubCategoryLabel(newSubCategory)}.`, 'Success');
        this.loadStudents(this.paginator?.pageIndex || 0, this.paginator?.pageSize || 10);
      },
      error: (err) => {
        student.isUpdatingPriority = false;
        student.isUpdatingSubCategory = false;
        console.error('Failed to update priority and sub-category:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to update priority and sub-category.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  changeSubCategory(student: Student, newSubCategory: string): void {
    if (student.prioritySubCategory === newSubCategory) return;
    if (!student.id) return;
    student.isUpdatingSubCategory = true;
    this.studentService.updateStudentPriority(student.id, { prioritySubCategory: newSubCategory }).subscribe({
      next: () => {
        student.isUpdatingSubCategory = false;
        this.notificationService.showSuccessToast(`Sub-category updated to ${getPrioritySubCategoryLabel(newSubCategory)}.`, 'Success');
        this.loadStudents(this.paginator?.pageIndex || 0, this.paginator?.pageSize || 10);
      },
      error: (err) => {
        student.isUpdatingSubCategory = false;
        console.error('Failed to update sub-category:', err);
        const errorMessage = err.error?.message || err.message || 'Failed to update sub-category.';
        this.notificationService.showErrorPopup(errorMessage, 'Update Failed', 'Close').subscribe();
      }
    });
  }

  toggleStatus(student: Student): void {
    if (!student.id) return;
    
    const newStatus = student.isActive ? 'INACTIVE' : 'ACTIVE';
    const actionText = newStatus === 'ACTIVE' ? 'activate' : 'deactivate';

    this.studentService.updateActiveStatus(student.id, newStatus).subscribe({
      next: () => {
        this.notificationService.showSuccessToast(
          this.translate.instant(newStatus === 'ACTIVE' ? 'employees.toast.activated' : 'employees.toast.deactivated'),
          this.translate.instant('employees.toast.statusUpdated')
        );
        this.loadStudents(this.paginator?.pageIndex || 0, this.paginator?.pageSize || 10);
      },
      error: (err) => {
        console.error(`Failed to ${actionText} student:`, err);
        const errorMessage = err.error?.message || err.message || this.translate.instant(newStatus === 'ACTIVE' ? 'employees.toast.activateFailed' : 'employees.toast.deactivateFailed');
        this.notificationService.showErrorToast(errorMessage, this.translate.instant('students.toast.updateFailedTitle'));
      }
    });
  }
}

function mapToStudent(dto: RegisteredStudentDto): Student {
  const joinedDate = dto.createdAt
    ? new Date(dto.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
  return {
    id: dto.id,
    name: dto.fullName || `${dto.firstName} ${dto.lastName}`.trim() || '—',
    major: dto.courseName || '—',
    avatar: '/assets/images/profile/user-1.jpg',
    email: dto.email,
    phone: dto.phone || '—',
    status: mapStatus(dto.status),
    counsellor: dto.assignedByName || '—',
    counsellorAvatar: '/assets/images/profile/user-1.jpg',
    addedBy: dto.createdByName || '—',
    addedByRole: dto.branchName || '—',
    country: dto.countryName || '—',
    university: dto.universityName || '—',
    joinedDate,
    joinedDateRaw: dto.createdAt,
    rawStatus: dto.status,
    isActive: dto.isActive,
    source: dto.source || '—',
    priority: dto.priority || '',
    priorityDisplayName: dto.priorityDisplayName || '',
    prioritySubCategory: dto.prioritySubCategory || '',
    prioritySubCategoryDisplayName: dto.prioritySubCategoryDisplayName || '',
  };
}

function mapStatus(status?: string): 'enrolled' | 'pending' | 'completed' {
  switch (status?.toUpperCase()) {
    case 'ENROLLED':
    case 'ACTIVE':
    case 'REGISTERED': return 'enrolled';
    case 'COMPLETED':
    case 'GRADUATED': return 'completed';
    default: return 'pending';
  }
}
