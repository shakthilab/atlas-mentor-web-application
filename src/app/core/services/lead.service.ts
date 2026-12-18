import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LeadApi {
  id?: number;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
  country?: string;
  university?: string;
  interestedCourse?: string;
  leadDate?: string;
  createdAt?: string;
  assignedTo?: any;
  addedBy?: any;
  avatar?: string;
  profilePicture?: string;
  // nested objects
  assignedEmployee?: any;
  createdByUser?: any;
  role?: any;
  // Lead priority/background classification — all optional (see StudentOnboardingRequest.leadClassification
  // and StudentResponse on the backend). priority/prioritySubCategory/background are the enum codes
  // (e.g. "P1", "HOT_LEADS", "EDUCATED"); the *DisplayName fields are the ready-to-render labels.
  priority?: string;
  priorityDisplayName?: string;
  prioritySubCategory?: string;
  prioritySubCategoryDisplayName?: string;
  background?: string;
  backgroundDisplayName?: string;
}

export interface LeadPage {
  content: LeadApi[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

@Injectable({
  providedIn: 'root'
})
export class LeadService {
  constructor(private http: HttpClient) {}

  getLeads(page: number = 0, size: number = 100, filters?: any): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (filters) {
      if (filters.status) params = params.set('status', filters.status);
      if (filters.search) params = params.set('search', filters.search);
    }

    return this.http.get<any>(`${environment.apiUrl}/students/non-registered`, { params });
  }

  getLead(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/students/${id}`);
  }

  createLead(lead: any): Observable<any> {
    const payload = { ...lead };
    if (payload && payload.personalInfo) {
      payload.personalInfo = {
        ...payload.personalInfo,
        email: (payload.personalInfo.email && payload.personalInfo.email.trim() !== '') ? payload.personalInfo.email : null
      };
    }
    return this.http.post<any>(`${environment.apiUrl}/students/onboarding`, payload);
  }

  updateLead(id: number, lead: any): Observable<any> {
    return this.http.put<any>(`${environment.apiUrl}/students/${id}`, lead);
  }

  updateLeadStatus(id: number, status: string, reason?: string): Observable<any> {
    const payload: any = { status };
    if (reason && status === 'LOST') {
      payload.reason = reason;
    }
    return this.http.put<any>(`${environment.apiUrl}/students/${id}/status`, payload);
  }

  updateLeadSource(id: number, source: string): Observable<any> {
    return this.http.put<any>(`${environment.apiUrl}/students/${id}/source`, { source });
  }

  deleteLead(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/students/${id}`);
  }

  importLeadsViaLink(link: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/leads/import/link`, { link });
  }

  importLeadsViaFile(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any>(`${environment.apiUrl}/leads/import/file`, formData);
  }

  downloadImportTemplate(): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/leads/import/template`, { responseType: 'blob' });
  }

  getStudentStatuses(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/students/statuses`);
  }

  updateStudentPriority(id: number, payload: { priority?: string; prioritySubCategory?: string }): Observable<any> {
    return this.http.put<any>(`${environment.apiUrl}/students/${id}/priority`, payload);
  }

  // ==================== LEAD-TO-STUDENT CONVERSION APPROVAL GATE ====================
  // Genuinely new, separate from the payment negotiation — see LeadConversionService on the
  // backend. Partner-facing: moves a lead from LEAD to PENDING_CONVERSION_APPROVAL.
  requestConversion(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/students/${id}/request-conversion`, {});
  }

  // Admin's review queue — each row carries both the lead's details and its current payout
  // status, since Admin needs both to decide.
  getPendingConversions(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/admin/pending-conversions`);
  }

  approveConversion(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/admin/pending-conversions/${id}/approve`, {});
  }

  // reason is required (400 without it) — surfaced back to the partner, who can then acknowledge
  // or dispute the rejection.
  rejectConversion(id: number, reason: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/admin/pending-conversions/${id}/reject`, { reason });
  }

  // Partner-facing, own lead only: accept the rejection; the lead stays editable for a later resubmit.
  acknowledgeConversionRejection(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/students/${id}/acknowledge-rejection`, {});
  }

  // Partner-facing, own lead only: push back with a reason — returns to Admin's queue flagged as disputed.
  disputeConversionRejection(id: number, reason: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/students/${id}/dispute-rejection`, { reason });
  }

  // Full request → rejection → dispute → decision timeline for one lead.
  getConversionHistory(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/students/${id}/conversion-history`);
  }
}
