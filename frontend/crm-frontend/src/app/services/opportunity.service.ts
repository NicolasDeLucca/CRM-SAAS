import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { 
  Lead,
  Opportunity, 
  CreateLeadRequest,
  CreateOpportunityRequest, 
  UpdateLeadRequest,
  UpdateOpportunityRequest,
  UpdateStageRequest,
  StageChange,
  OpportunityStage,
  PaginatedResponse,
  PaginationParams
} from '../models';
import { environment } from '../../environments/environment';
import { MockDataService } from './mock-data.service';

@Injectable({
  providedIn: 'root'
})
export class OpportunityService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';

  constructor(
    private http: HttpClient,
    private mockDataService: MockDataService
  ) { }

  getLeads(): Observable<Lead[]> {
    if (environment.useMockData) {
      return of(this.mockDataService.getMockOpportunities()).pipe(delay(500));
    }
    return this.http.get<Lead[]>(`${this.baseUrl}/leads`);
  }

  getLeadsPaginated(page: number = 0, size: number = 10): Observable<any> {
    if (environment.useMockData) {
      const allLeads = this.mockDataService.getMockOpportunities();
      const startIndex = page * size;
      const endIndex = startIndex + size;
      const content = allLeads.slice(startIndex, endIndex);
      
      return of({
        content,
        totalElements: allLeads.length,
        totalPages: Math.ceil(allLeads.length / size),
        currentPage: page,
        pageSize: size,
        hasNext: endIndex < allLeads.length,
        hasPrevious: page > 0
      }).pipe(delay(500));
    }
    return this.http.get<any>(`${this.baseUrl}/leads/paginated?page=${page}&size=${size}`);
  }

  getOpportunities(): Observable<Opportunity[]> {
    return this.getLeads();
  }

  getOpportunitiesPaginated(params: PaginationParams): Observable<PaginatedResponse<Opportunity>> {
    const backendPage = Math.max(0, (params.page || 1) - 1);
    return this.getLeadsPaginated(backendPage, params.size);
  }

  getLeadById(id: number): Observable<Lead> {
    if (environment.useMockData) {
      const opportunity = this.mockDataService.getMockOpportunities().find(o => o.id === id);
      return opportunity ? of(opportunity).pipe(delay(300)) : of({} as Lead);
    }
    return this.http.get<Lead>(`${this.baseUrl}/leads/${id}`);
  }

  getOpportunityById(id: number): Observable<Opportunity> {
    return this.getLeadById(id);
  }

  createLead(lead: CreateLeadRequest): Observable<Lead> {
    if (environment.useMockData) {
      const newLead: Lead = {
        ...lead,
        id: Date.now()
      };
      return of(newLead).pipe(delay(800));
    }
    return this.http.post<Lead>(`${this.baseUrl}/leads`, lead);
  }

  createOpportunity(opportunity: CreateOpportunityRequest): Observable<Opportunity> {
    return this.createLead(opportunity);
  }

  updateLead(leadId: number, leadUpdate: UpdateLeadRequest): Observable<Lead> {
    if (environment.useMockData) {
      return of({} as Lead).pipe(delay(500));
    }
    return this.http.put<Lead>(`${this.baseUrl}/leads/${leadId}`, leadUpdate);
  }

  updateOpportunity(opportunityId: number, opportunity: UpdateOpportunityRequest): Observable<Opportunity> {
    return this.updateLead(opportunityId, opportunity);
  }

  updateStage(leadId: number, stageUpdate: UpdateStageRequest): Observable<any> {
    if (environment.useMockData) {
      return of({ success: true }).pipe(delay(500));
    }
    return this.http.put(`${this.baseUrl}/leads/stages/${leadId}`, stageUpdate);
  }

  getStageChanges(leadId: number): Observable<StageChange[]> {
    if (environment.useMockData) {
      return of([]).pipe(delay(300));
    }
    return this.http.get<StageChange[]>(`${this.baseUrl}/leads/${leadId}/stage-changes`);
  }

  getLeadsByStageAndDates(stage: OpportunityStage, startDate: string, endDate: string): Observable<Lead[]> {
    if (environment.useMockData) {
      return of([]).pipe(delay(500));
    }
    return this.http.get<Lead[]>(`${this.baseUrl}/leads/stages/${stage}/${startDate}/${endDate}`);
  }

  deleteOpportunity(opportunityId: number): Observable<any> {
    if (environment.useMockData) {
      return of({ success: true }).pipe(delay(500));
    }
    return this.http.delete(`${this.baseUrl}/leads/${opportunityId}`);
  }

  private handleError(error: any): Observable<never> {
    console.error('OpportunityService error:', error);
    throw error;
  }
}