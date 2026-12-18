import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TablerIconsModule } from 'angular-tabler-icons';
import { LeadService } from '../../../../core/services/lead.service';
import { ConversionActivity, ConversionTimelineComponent } from './conversion-timeline.component';

export interface ConversionHistoryDialogData {
  studentId: number;
  leadName?: string;
  /** Already-loaded history (e.g. from the pending-conversions row); fetched when absent. */
  history?: ConversionActivity[];
}

@Component({
  selector: 'app-conversion-history-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    TablerIconsModule,
    ConversionTimelineComponent
  ],
  template: `
    <div class="dialog-container p-20">
      <!-- Header -->
      <div class="dialog-header d-flex align-items-center justify-content-between m-b-16">
        <div>
          <h5 class="mat-headline-6 f-w-700 m-b-2 f-s-16">Conversion History</h5>
          <span *ngIf="data.leadName" class="lead-name-badge">{{ data.leadName }}</span>
        </div>
        <button mat-icon-button (click)="close()" class="close-btn text-muted" type="button">
          <i-tabler name="x" class="icon-18"></i-tabler>
        </button>
      </div>

      <!-- Body -->
      <div class="dialog-body">
        <div *ngIf="loading" class="d-flex justify-content-center align-items-center p-24">
          <mat-spinner diameter="32" strokeWidth="3"></mat-spinner>
        </div>
        <p *ngIf="error" class="text-danger f-s-13 m-b-0 p-y-12 text-center">{{ error }}</p>
        <app-conversion-timeline *ngIf="!loading && !error" [history]="history"></app-conversion-timeline>
      </div>

      <!-- Footer -->
      <div class="dialog-footer d-flex justify-content-end m-t-16 p-t-12 border-top">
        <button mat-flat-button color="primary" class="close-action-btn f-s-13" (click)="close()">Close</button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .dialog-container {
      width: 100%;
      box-sizing: border-box;
      background: var(--mat-dialog-container-color, #ffffff);
      color: var(--mat-dialog-container-text-color, #1e293b);
    }
    .lead-name-badge {
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      color: #5d87ff;
      background: rgba(93, 135, 254, 0.1);
      padding: 2px 8px;
      border-radius: 6px;
    }
    .close-btn {
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      &:hover { background: rgba(0, 0, 0, 0.05); }
    }
    .dialog-footer {
      border-top-color: rgba(0, 0, 0, 0.08) !important;
    }
    .close-action-btn {
      border-radius: 6px;
      padding: 4px 18px;
    }
    :host-context(.dark-theme) {
      .dialog-container { background: #1e293b; color: #f8fafc; }
      .dialog-footer { border-top-color: rgba(255, 255, 255, 0.08) !important; }
      .close-btn:hover { background: rgba(255, 255, 255, 0.08); }
    }
  `]
})
export class ConversionHistoryDialogComponent implements OnInit {
  history: ConversionActivity[] = [];
  loading = false;
  error = '';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ConversionHistoryDialogData,
    public dialogRef: MatDialogRef<ConversionHistoryDialogComponent>,
    private leadService: LeadService
  ) { }

  ngOnInit(): void {
    if (this.data.history) {
      this.history = this.data.history;
      return;
    }
    this.loading = true;
    this.leadService.getConversionHistory(this.data.studentId).subscribe({
      next: (res) => {
        this.history = res?.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load conversion history.';
        this.loading = false;
      }
    });
  }

  close(): void {
    this.dialogRef.close();
  }
}

