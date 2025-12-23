import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface Enterprise {
  id: number;
  name: string;
  address: string;
  website: string;
  logo: string;
  ownerId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEnterpriseRequest {
  name: string;
  address: string;
  website: string;
  logo?: File;
}

export interface InvitationRequest {
  emails: string[];
  role: 'admin' | 'member';
  message?: string;
  enterpriseId: number;
}

export interface InvitationResponse {
  id: number;
  email: string;
  role: string;
  enterpriseId: number;
  isUsed: boolean;
  expiresAt: string;
  createdAt: string;
}

export interface AcceptInvitationRequest {
  token: string;
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  createEnterprise(enterprise: CreateEnterpriseRequest): Observable<Enterprise> {
    const formData = new FormData();
    formData.append('name', enterprise.name);
    formData.append('address', enterprise.address);
    formData.append('website', enterprise.website);
    if (enterprise.logo) {
      formData.append('logo', enterprise.logo);
    }
    
    return this.http.post<Enterprise>(`${this.baseUrl}/enterprises`, formData);
  }

  updateEnterpriseLogo(enterpriseId: number, logo: File): Observable<Enterprise> {
    const formData = new FormData();
    formData.append('logo', logo);
    
    return this.http.put<Enterprise>(`${this.baseUrl}/enterprises/${enterpriseId}/logo`, formData);
  }

  inviteUsers(request: InvitationRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/invitations`, request);
  }

  getActiveInvitations(enterpriseId?: string): Observable<InvitationResponse[]> {
    const params = enterpriseId ? { params: { enterpriseId } } : {};
    return this.http.get<InvitationResponse[]>(`${this.baseUrl}/invitations`, params);
  }

  acceptInvitation(acceptData: AcceptInvitationRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/invitations/accept`, acceptData);
  }

  getAllEnterprises(): Observable<{ success: boolean; data: Enterprise[]; message: string }> {
    return this.http.get<{ success: boolean; data: Enterprise[]; message: string }>(`${this.baseUrl}/enterprises`);
  }

  private handleError(error: any): Observable<never> {
    console.error('CompanyService error:', error);
    throw error;
  }
}
