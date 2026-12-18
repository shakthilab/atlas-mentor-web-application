import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';

export interface ConversionDisputeDialogData {
  leadName?: string;
  rejectionReason?: string;
}

/**
 * Partner disputes a conversion rejection — a single required reason, same simple shape as the
 * payout lead-legitimacy dispute form. Sends the lead back to Admin's queue flagged as disputed.
 */
@Component({
  selector: 'app-conversion-dispute-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, FormsModule],
  template: `
    <h2 mat-dialog-title>Dispute Rejection</h2>
    <mat-dialog-content class="mat-typography p-t-16">
      <div *ngIf="data?.rejectionReason" class="rejection-quote m-b-16">
        <span class="quote-label">Admin's reason{{ data.leadName ? ' for ' + data.leadName : '' }}</span>
        <p class="m-0">{{ data.rejectionReason }}</p>
      </div>
      <p class="m-b-16">Tell Admin why this rejection should be reconsidered. The lead goes back into their queue for a second look.</p>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>Your reason</mat-label>
        <textarea matInput [(ngModel)]="reason" rows="4" required placeholder="E.g., We did submit the required document, please check again"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="!reason.trim()" (click)="submit()">Dispute this rejection</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .w-100 { width: 100%; } .m-b-16 { margin-bottom: 16px; } .p-t-16 { padding-top: 16px; } .m-0 { margin: 0; }
    .rejection-quote {
      border-left: 3px solid #fa896b; background: rgba(250, 137, 107, 0.08);
      padding: 10px 12px; border-radius: 6px; font-size: 13px;
    }
    .quote-label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #d9381e; margin-bottom: 4px; }
  `]
})
export class ConversionDisputeDialogComponent {
  reason = '';

  constructor(
    public dialogRef: MatDialogRef<ConversionDisputeDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConversionDisputeDialogData
  ) {}

  submit(): void {
    const reason = this.reason.trim();
    if (!reason) return;
    this.dialogRef.close({ confirmed: true, reason });
  }
}
