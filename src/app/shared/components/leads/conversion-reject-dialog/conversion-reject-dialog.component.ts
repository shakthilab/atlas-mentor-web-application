import { Component } from '@angular/core';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';

/**
 * Admin's reject action on a pending conversion. The reason is optional on the backend — a bare
 * rejection with no explanation would leave the partner unable to fix whatever the issue was, so
 * this is offered but never required.
 */
@Component({
  selector: 'app-conversion-reject-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, FormsModule],
  template: `
    <h2 mat-dialog-title>Reject Conversion</h2>
    <mat-dialog-content class="mat-typography p-t-16">
      <p class="m-b-16">The lead will revert to an editable lead — the partner can fix it and resubmit. Let them know what to change (optional).</p>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>Reason (optional)</mat-label>
        <textarea matInput [(ngModel)]="reason" rows="3" placeholder="E.g., Missing academic documents"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="warn" (click)="submit()">Reject Conversion</button>
    </mat-dialog-actions>
  `,
  styles: [`.w-100 { width: 100%; } .m-b-16 { margin-bottom: 16px; } .p-t-16 { padding-top: 16px; }`]
})
export class ConversionRejectDialogComponent {
  reason = '';

  constructor(public dialogRef: MatDialogRef<ConversionRejectDialogComponent>) {}

  submit(): void {
    // { confirmed: true } even with an empty reason — distinct from `undefined`, which is what
    // Cancel/backdrop-dismiss close with, so the caller can tell "reject with no reason
    // supplied" apart from "the admin backed out of rejecting at all".
    this.dialogRef.close({ confirmed: true, reason: this.reason.trim() || undefined });
  }
}
