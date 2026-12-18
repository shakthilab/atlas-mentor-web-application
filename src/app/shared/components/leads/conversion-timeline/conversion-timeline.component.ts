import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TablerIconsModule } from 'angular-tabler-icons';

/** One row from GET /students/{id}/conversion-history (LeadConversionActivityDto on the backend). */
export interface ConversionActivity {
  id: number;
  action: 'REQUESTED' | 'REJECTED' | 'ACKNOWLEDGED' | 'DISPUTED' | 'RE_REVIEW_REQUESTED' | 'APPROVED';
  reason?: string | null;
  doneByName?: string | null;
  doneByRole?: string | null;
  doneAt?: string | null;
}

/**
 * Readable narrative of a lead's conversion history — request → rejection reason → dispute
 * reason → re-rejection or approval.
 */
@Component({
  selector: 'app-conversion-timeline',
  standalone: true,
  imports: [CommonModule, TablerIconsModule],
  template: `
    <div class="timeline-list">
      <div *ngIf="!history?.length" class="text-muted f-s-13 p-y-24 text-center">
        No conversion activity recorded yet.
      </div>

      <div *ngFor="let item of history; let last = last" class="timeline-item" [class.is-last]="last">
        <div class="timeline-node">
          <div class="timeline-icon-badge" [ngClass]="item.action.toLowerCase()">
            <i-tabler [name]="getIconName(item.action)" class="icon-14"></i-tabler>
          </div>
          <div *ngIf="!last" class="timeline-line"></div>
        </div>

        <div class="timeline-content flex-1 min-w-0">
          <div class="d-flex align-items-center justify-content-between flex-wrap gap-8 m-b-4">
            <h6 class="timeline-item-title f-w-700 f-s-14 text-dark m-b-0">{{ title(item.action) }}</h6>
            <span class="timeline-item-date f-s-12 text-muted" *ngIf="item.doneAt">
              {{ item.doneAt | date:'mediumDate' }} · {{ item.doneAt | date:'shortTime' }}
            </span>
          </div>

          <div *ngIf="item.reason" class="timeline-reason-box m-b-6" [ngClass]="item.action.toLowerCase()">
            <p class="reason-text m-b-0">“{{ item.reason }}”</p>
          </div>

          <div class="timeline-meta d-flex align-items-center gap-6 f-s-12 text-muted m-t-4">
            <i-tabler name="user" class="icon-13 text-muted flex-shrink-0"></i-tabler>
            <span class="f-w-600 text-dark">{{ item.doneByName || 'System' }}</span>
            <span *ngIf="item.doneByRole" class="role-pill">{{ roleLabel(item.doneByRole) }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .timeline-list {
      position: relative;
      width: 100%;
    }
    .timeline-item {
      display: flex;
      gap: 14px;
      position: relative;
    }
    .timeline-node {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex-shrink: 0;
      width: 28px;
    }
    .timeline-icon-badge {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);

      &.requested, &.re_review_requested {
        background-color: rgba(93, 135, 254, 0.15);
        color: #5d87ff;
      }
      &.rejected {
        background-color: rgba(239, 68, 68, 0.15);
        color: #ef4444;
      }
      &.disputed {
        background-color: rgba(245, 158, 11, 0.15);
        color: #f59e0b;
      }
      &.acknowledged {
        background-color: rgba(14, 165, 233, 0.15);
        color: #0ea5e9;
      }
      &.approved {
        background-color: rgba(16, 185, 129, 0.15);
        color: #10b981;
      }
    }
    .timeline-line {
      width: 2px;
      background-color: rgba(0, 0, 0, 0.08);
      flex-grow: 1;
      margin: 4px 0;
    }
    .timeline-content {
      padding-bottom: 20px;
      width: 100%;
    }
    .timeline-item-title {
      line-height: 1.3;
    }
    .timeline-reason-box {
      background: rgba(0, 0, 0, 0.03);
      border-left: 3px solid #5d87ff;
      border-radius: 6px;
      padding: 8px 12px;
      width: 100%;
      box-sizing: border-box;

      &.rejected {
        background: rgba(239, 68, 68, 0.06);
        border-left-color: #ef4444;
        .reason-text { color: #991b1b; }
      }
      &.disputed {
        background: rgba(245, 158, 11, 0.06);
        border-left-color: #f59e0b;
        .reason-text { color: #92400e; }
      }
      &.approved {
        background: rgba(16, 185, 129, 0.06);
        border-left-color: #10b981;
        .reason-text { color: #065f46; }
      }
    }
    .reason-text {
      font-size: 13px;
      line-height: 1.4;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .role-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(0, 0, 0, 0.06);
      color: #64748b;
      text-transform: uppercase;
    }
    :host-context(.dark-theme) {
      .timeline-line { background-color: rgba(255, 255, 255, 0.1); }
      .timeline-item-title { color: #f8fafc !important; }
      .timeline-reason-box {
        background: rgba(255, 255, 255, 0.04);
        &.rejected { background: rgba(239, 68, 68, 0.15); .reason-text { color: #fca5a5; } }
        &.disputed { background: rgba(245, 158, 11, 0.15); .reason-text { color: #fde68a; } }
        &.approved { background: rgba(16, 185, 129, 0.15); .reason-text { color: #a7f3d0; } }
      }
      .role-pill { background: rgba(255, 255, 255, 0.1); color: #cbd5e1; }
    }
  `]
})
export class ConversionTimelineComponent {
  @Input() history: ConversionActivity[] | null = [];

  title(action: ConversionActivity['action']): string {
    switch (action) {
      case 'REQUESTED': return 'Conversion requested';
      case 'RE_REVIEW_REQUESTED': return 'Resubmitted for conversion';
      case 'REJECTED': return 'Conversion rejected';
      case 'ACKNOWLEDGED': return 'Rejection acknowledged by partner';
      case 'DISPUTED': return 'Rejection disputed by partner';
      case 'APPROVED': return 'Conversion approved';
      default: return action;
    }
  }

  getIconName(action: ConversionActivity['action']): string {
    switch (action) {
      case 'REQUESTED':
      case 'RE_REVIEW_REQUESTED': return 'refresh';
      case 'REJECTED': return 'x';
      case 'ACKNOWLEDGED': return 'check';
      case 'DISPUTED': return 'flag';
      case 'APPROVED': return 'check';
      default: return 'circle-dot';
    }
  }

  roleLabel(role: string): string {
    if (!role) return '';
    const clean = role.replace(/_/g, ' ').toLowerCase();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
}

