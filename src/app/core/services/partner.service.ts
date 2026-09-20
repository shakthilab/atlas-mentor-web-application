import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Payout } from './student.service';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  statusCode?: string;
}

// Matches ClientPayoutKpiSummaryDto exactly — 3 values, no more. totalAssigned - totalPaid
// === totalPending always holds (the backend derives all three from the same per-payout
// figures rather than three independent sums).
export interface PayoutSummary {
  totalAssigned: number;
  totalPaid: number;
  totalPending: number;
  pendingPayoutCount: number;
}

@Injectable({ providedIn: 'root' })
export class PartnerService {
  private apiV1Url = `${environment.apiUrl}/v1/partners`;
  private dashboardApiUrl = `${environment.apiUrl}/dashboard`;
  private payoutsApiUrl = `${environment.apiUrl}/client-payouts`;
  private resourcesApiUrl = `${environment.apiUrl}/referral-resources`;

  constructor(private http: HttpClient) {}


  // 1. Main Dashboard
  getDashboard(partnerId: string | number, period: string): Observable<any> {
    const params = new HttpParams().set('period', period);
    return this.http.get<any>(`${this.apiV1Url}/${partnerId}/dashboard`, { params });
  }

  // 2. Referral Summary Stats
  getReferralSummary(): Observable<any> {
    return this.http.get<any>(`${this.dashboardApiUrl}/referral-summary`);
  }

  // 3. Commission Trend
  getCommissionTrend(range?: string, from?: string, to?: string): Observable<any> {
    let params = new HttpParams();
    if (range) params = params.set('range', range);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<any>(`${this.dashboardApiUrl}/referral-commission-trend`, { params });
  }

  // 4. Payouts List — role-scoped server-side (admin/manager/branch_partner/administrative_assistant
  // get every payout, referral/company get only their own). Safe to use as the single data source
  // for any payouts/payments screen regardless of who's viewing it.
  getPayouts(): Observable<Payout[]> {
    return this.http
      .get<ApiResponse<Payout[]>>(`${this.payoutsApiUrl}`)
      .pipe(map((res) => res.data));
  }

  // 5. Single Payout Detail
  getPayoutById(payoutId: number): Observable<Payout> {
    return this.http
      .get<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}`)
      .pipe(map((res) => res.data));
  }

  // 6. Payout Activity Trail
  getPayoutActivities(payoutId: number): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${this.payoutsApiUrl}/${payoutId}/activities`)
      .pipe(map((res) => (res && Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []))));
  }

  // 6b. Payout KPI Summary — the 3 dashboard cards (Total Assigned / Total Paid /
  // Total Pending) + pending payout count. Role-scoped server-side exactly like getPayouts()
  // (admin/manager/branch_partner/administrative_assistant see org-wide totals,
  // referral/company see only their own) — same underlying data, so this can never disagree
  // with the list. Prefer this over re-summing getPayouts() client-side: it always covers
  // the caller's FULL scoped set, not just whatever page of the list happens to be loaded.
  getPayoutSummary(): Observable<PayoutSummary> {
    return this.http
      .get<any>(`${this.payoutsApiUrl}/reports/summary`)
      .pipe(
        map((res: any) => {
          const d = (res && res.data != null) ? res.data : res;
          return {
            totalAssigned: Number(d?.totalAssigned ?? 0),
            totalPaid: Number(d?.totalPaid ?? 0),
            totalPending: Number(d?.totalPending ?? 0),
            pendingPayoutCount: Number(d?.pendingPayoutCount ?? 0)
          };
        })
      );
  }

  // 7. (removed) Assign Amount — the standalone "Admin manually assigns an amount to this
  // specific lead" action is gone. Every payout now reaches AMOUNT_ASSIGNED automatically at
  // lead submission from the partner's pre-agreed PartnerUniversityRate (see
  // PartnerUniversityRateService below). Correcting a figure goes through the dispute
  // endpoints (raiseDispute/acceptDispute/rejectDispute/counterDispute), unchanged.

  // 8. Record Payment
  addPayment(payoutId: number, payload: { amount: number; currencyCode: string; currencySymbol: string; paymentMethod: string; transactionReference?: string; notes?: string }): Observable<Payout> {
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/add-payment`, payload)
      .pipe(map((res) => res.data));
  }

  // 9. Staff Initiate Dispute — POST /{id}/initiate-dispute, body: DisputeRequest
  // { reason, requestedAmount? }. requestedAmount is required by the backend only when the
  // payout already has an assigned amount (post-assignment/amount dispute); omit it entirely
  // for a pre-assignment (lead-legitimacy) dispute — sending it there is rejected, not ignored.
  initiateDispute(payoutId: number, reason: string, requestedAmount?: number): Observable<Payout> {
    const body: any = { reason };
    if (requestedAmount != null) {
      body.requestedAmount = requestedAmount;
    }
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/initiate-dispute`, body)
      .pipe(map((res) => res.data));
  }

  // 10. Raise Dispute / Dispute Amount — POST /{id}/dispute, body: PaymentDisputeRequest
  // { disputeReason, requestedAmount? }. Same conditional-requiredness as #9 above.
  raiseDispute(payoutId: number, disputeReason: string, requestedAmount?: number): Observable<Payout> {
    const body: any = { disputeReason };
    if (requestedAmount != null) {
      body.requestedAmount = requestedAmount;
    }
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/dispute`, body)
      .pipe(map((res) => res.data));
  }

  // 11. Accept Amount — POST /{id}/accept-amount, body: AcceptAmountRequest { comment? }.
  // Only valid when payoutStatus = AMOUNT_ASSIGNED (no active dispute); for accepting an open
  // dispute round use acceptDispute() instead — no fallback here, the caller picks the right
  // one (see PaymentDetailsDialogComponent.respond()).
  acceptAmount(payoutId: number, comment?: string): Observable<Payout> {
    const body = comment ? { comment } : {};
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/accept-amount`, body)
      .pipe(map((res) => res.data));
  }

  // 11b. Accept Dispute — POST /{id}/accept-dispute, body: DisputeResponseRequest { response }.
  acceptDispute(payoutId: number, response?: string): Observable<Payout> {
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/accept-dispute`, { response: response || 'Accepted' })
      .pipe(map((res) => res.data));
  }

  // 12. Reject Dispute — POST /{id}/reject-dispute, body: DisputeResponseRequest { response }.
  // Moves the round to DISPUTE_REJECTED (not terminal) — the disputer can accept that or open
  // a new round. Not to be confused with rejectLead() below.
  rejectDispute(payoutId: number, response?: string): Observable<Payout> {
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/reject-dispute`, { response: response || 'Rejected' })
      .pipe(map((res) => res.data));
  }

  // 13. Counter Dispute — POST /{id}/counter-dispute, body: CounterDisputeRequest
  // { counterAmount, reason }. Legacy, single-round, still a dead end on the backend — kept
  // as-is, not extended.
  counterDispute(payoutId: number, counterAmount: number, reason: string): Observable<Payout> {
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/counter-dispute`, { counterAmount, reason })
      .pipe(map((res) => res.data));
  }

  // 13b. Respond to Lead-Legitimacy Dispute — POST /{id}/respond-to-dispute, body:
  // DisputeResponseRequest { response }. This is the ONE confirmed path (matches the backend
  // controller exactly) — no fallback/guessing. Records the partner's explanation only;
  // payoutStatus stays DISPUTE until Admin calls rejectLead() separately (assignAmount() no
  // longer exists — see the removal note near #7 above).
  respondLeadDispute(payoutId: number, response: string): Observable<Payout> {
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/respond-to-dispute`, { response })
      .pipe(map((res) => res.data));
  }

  // 13c. Reject Lead — POST /{id}/reject-lead, body: DisputeResponseRequest { response }.
  // Staff-only, terminal: closes a lead-legitimacy dispute out permanently as REJECTED. Do
  // not use rejectDispute() for this — that's the amount-dispute round-reject action and
  // does not terminate anything.
  rejectLead(payoutId: number, response: string): Observable<Payout> {
    return this.http
      .post<ApiResponse<Payout>>(`${this.payoutsApiUrl}/${payoutId}/reject-lead`, { response })
      .pipe(map((res) => res.data));
  }

  // 14. My Resources
  getMyResources(): Observable<any[]> {
    return this.http.get<any[]>(`${this.resourcesApiUrl}/my-resources`);
  }
}
