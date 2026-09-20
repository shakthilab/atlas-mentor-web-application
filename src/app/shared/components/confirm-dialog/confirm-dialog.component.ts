import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { TablerIconsModule } from 'angular-tabler-icons';
import { CommonModule } from '@angular/common';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  icon?: string;
}

/**
 * A generic two-button confirm dialog for a meaningful state transition that shouldn't fire on
 * a casual click (e.g. "Convert to Student", "Approve conversion") — distinct from the
 * single-button NotificationDialogComponent used for plain success/error acknowledgement.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, TablerIconsModule],
  template: `
    <div class="confirm-dialog-card">
      <div class="dialog-icon-circle">
        <i-tabler [name]="data.icon || 'help-circle'" class="icon-24"></i-tabler>
      </div>
      <h3 class="dialog-title">{{ data.title }}</h3>
      <p class="dialog-message">{{ data.message }}</p>
      <div class="dialog-actions">
        <button type="button" class="btn-cancel" mat-dialog-close>{{ data.cancelText || 'Cancel' }}</button>
        <button type="button" class="btn-confirm" (click)="dialogRef.close(true)">{{ data.confirmText || 'Confirm' }}</button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .confirm-dialog-card {
      background: #fff; border-radius: 16px; padding: 28px 24px; display: flex;
      flex-direction: column; align-items: center; text-align: center; max-width: 380px;
    }
    .dialog-icon-circle {
      width: 52px; height: 52px; border-radius: 50%; background-color: rgba(45,46,50,0.08);
      color: #2D2E32; display: flex; align-items: center; justify-content: center; margin-bottom: 16px;
    }
    .dialog-title { font-size: 17px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0; }
    .dialog-message { font-size: 13.5px; color: #64748b; line-height: 1.5; margin: 0 0 24px 0; }
    .dialog-actions { display: flex; align-items: center; gap: 12px; width: 100%; }
    .dialog-actions button {
      flex: 1; padding: 10px 16px; border-radius: 10px; font-size: 13.5px; font-weight: 600;
      cursor: pointer; border: 1px solid transparent;
    }
    .btn-cancel { background: #f1f5f9; color: #475569; border-color: #e2e8f0; }
    .btn-cancel:hover { background: #e2e8f0; }
    .btn-confirm { background: #2D2E32; color: #fff; }
    .btn-confirm:hover { background: #1c1d20; }
    :host-context(.dark-theme) {
      .confirm-dialog-card { background: #1e293b; }
      .dialog-title { color: #f8fafc; }
      .btn-cancel { background: #334155; color: #cbd5e1; border-color: #475569; }
    }
  `]
})
export class ConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData
  ) {}
}
