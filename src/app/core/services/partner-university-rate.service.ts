import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Matches PartnerUniversityRateResponse exactly.
export interface PartnerUniversityRate {
  id: number;
  partnerId: number;
  partnerName: string;
  universityId: number;
  universityName: string;
  packageAmount: number;
  currencyCode: string;
  currencySymbol: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PartnerUniversityRateRequest {
  universityId: number;
  packageAmount: number;
  currencyCode: string;
  currencySymbol: string;
}

/**
 * The pre-agreed per-university package rate card behind auto-assignment — see
 * ClientPayoutService#createClientPayoutForStudent on the backend. A partner holds many of
 * these (one per university), added and edited independently; editing one never touches a
 * payout already created from it (snapshot principle — see the backend service's own notes).
 */
@Injectable({ providedIn: 'root' })
export class PartnerUniversityRateService {
  private baseUrl = `${environment.apiUrl}/partners`;

  constructor(private http: HttpClient) {}

  getRates(partnerId: number): Observable<PartnerUniversityRate[]> {
    return this.http
      .get<ApiResponse<PartnerUniversityRate[]>>(`${this.baseUrl}/${partnerId}/university-rates`)
      .pipe(map(res => res.data || []));
  }

  addRates(partnerId: number, rates: PartnerUniversityRateRequest[]): Observable<PartnerUniversityRate[]> {
    return this.http
      .post<ApiResponse<PartnerUniversityRate[]>>(`${this.baseUrl}/${partnerId}/university-rates`, rates)
      .pipe(map(res => res.data || []));
  }

  updateRate(rateId: number, rate: PartnerUniversityRateRequest): Observable<PartnerUniversityRate> {
    return this.http
      .put<ApiResponse<PartnerUniversityRate>>(`${this.baseUrl}/university-rates/${rateId}`, rate)
      .pipe(map(res => res.data));
  }

  deleteRate(rateId: number): Observable<void> {
    return this.http
      .delete<ApiResponse<string>>(`${this.baseUrl}/university-rates/${rateId}`)
      .pipe(map(() => undefined));
  }
}
