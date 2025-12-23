import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface ApiKey {
  id: number;
  name: string;
  keyHash?: string;
  isActive: boolean;
  userId: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApiKeyRequest {
  name: string;
}

export interface CreateApiKeyResponse extends ApiKey {
  key: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiKeyService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  createApiKey(request: CreateApiKeyRequest): Observable<CreateApiKeyResponse> {
    if (environment.useMockData) {
      const mockResponse: CreateApiKeyResponse = {
        id: Date.now(),
        name: request.name,
        key: `ak_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        isActive: true,
        userId: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      return of(mockResponse).pipe(delay(500));
    }
    
    return this.http.post<CreateApiKeyResponse>(`${this.baseUrl}/apikeys`, request);
  }

  getUserApiKeys(): Observable<ApiKey[]> {
    if (environment.useMockData) {
      const mockKeys: ApiKey[] = [
        {
          id: 1,
          name: 'Development Key',
          isActive: true,
          userId: 1,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        },
        {
          id: 2,
          name: 'Production Key',
          isActive: true,
          userId: 1,
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z'
        }
      ];
      return of(mockKeys).pipe(delay(300));
    }
    
    return this.http.get<ApiKey[]>(`${this.baseUrl}/apikeys`);
  }

  deleteApiKey(keyId: number): Observable<void> {
    if (environment.useMockData) {
      return of(undefined).pipe(delay(400));
    }
    
    return this.http.delete<void>(`${this.baseUrl}/apikeys/${keyId}`);
  }

  private handleError(error: any): Observable<never> {
    console.error('ApiKeyService error:', error);
    throw error;
  }
}