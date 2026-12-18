import { Component } from '@angular/core';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';

/**
 * Admin's reject action on a pending conversion. The reason is REQUIRED (the backend returns 400
 * without one) — it's shown to the partner, who can acknowledge it or dispute it.
 */
@Component({
  selector: 'app-conversion-reject-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, FormsModule],
  template: `
    <h2 mat-dialog-title>Reject Conversion</h2>
    <mat-dialog-content class="mat-typography p-t-16">
      <p class="m-b-16">The lead will revert to an editable lead. The partner will see your reason and can fix and resubmit, or dispute the rejection.</p>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>Reason</mat-label>
        <textarea matInput [(ngModel)]="reason" rows="3" required placeholder="E.g., Missing academic documents"></textarea>
        <mat-hint>Required — the partner sees this.</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="warn" [disabled]="!reason.trim()" (click)="submit()">Reject Conversion</button>
    </mat-dialog-actions>
  `,
  styles: [`.w-100 { width: 100%; } .m-b-16 { margin-bottom: 16px; } .p-t-16 { padding-top: 16px; }`]
})
export class ConversionRejectDialogComponent {
  reason = '';

  constructor(public dialogRef: MatDialogRef<ConversionRejectDialogComponent>) {}

  submit(): void {
    const reason = this.reason.trim();
    if (!reason) return;
    // Cancel/backdrop-dismiss close with `undefined`, so the caller can tell a confirmed rejection
    // apart from the admin backing out.
    this.dialogRef.close({ confirmed: true, reason });
  }
}
