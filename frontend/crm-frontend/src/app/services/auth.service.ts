import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of, delay } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { LoginRequest, LoginResponse, AuthUser } from '../models';
import { environment } from '../../environments/environment';
import { MockDataService } from './mock-data.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';
  private readonly TOKEN_KEY = 'crm_token';
  private readonly USER_KEY = 'crm_user';
  
  private currentUserSubject = new BehaviorSubject<AuthUser | null>(this.getCurrentUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
    private mockDataService: MockDataService
  ) { }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    if (environment.useMockData) {
      const mockUser = this.mockDataService.getMockUsers()[0];
      const mockResponse: LoginResponse = {
        token: 'mock-jwt-token-' + Date.now(),
        user: mockUser
      };
      
      return of(mockResponse).pipe(
        delay(1000),
        tap(response => {
          this.setToken(response.token);
          this.setUser(response.user);
          this.currentUserSubject.next({
            id: response.user.id!,
            email: response.user.email,
            roles: response.user.roles,
            enterpriseId: response.user.enterpriseId
          });
        })
      );
    }
    
    return this.http.post<LoginResponse>(`${this.baseUrl}/auth/login`, credentials)
      .pipe(
        tap(response => {
          if (response.token && response.user) {
            this.setToken(response.token);
            this.setUser(response.user);
            this.currentUserSubject.next({
              id: response.user.id!,
              email: response.user.email,
              roles: response.user.roles,
              enterpriseId: response.user.enterpriseId
            });
          }
        }),
        catchError(this.handleError)
      );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.router.navigate(['/auth/login']);
  }

  isAuthenticated(): boolean {
    if (environment.useMockData) {
      return true;
    }
    const token = this.getToken();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const isExpired = payload.exp * 1000 < Date.now();
      return !isExpired;
    } catch {
      return false;
    }
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): AuthUser | null {
    const userStr = localStorage.getItem(this.USER_KEY);
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
        return null;
      }
    }
    return null;
  }

  public setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  public setUser(user: any): void {
    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      roles: user.roles || [],
      enterpriseId: user.enterpriseId
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(authUser));
    this.currentUserSubject.next(authUser);
  }

  public autoLogin(token: string): void {
    this.setToken(token);
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const authUser: AuthUser = {
        id: payload.userId,
        email: payload.email,
        roles: payload.roles || [],
        enterpriseId: payload.enterpriseId
      };
      
      localStorage.setItem(this.USER_KEY, JSON.stringify(authUser));
      this.currentUserSubject.next(authUser);
      
      console.log('Auto-login successful for user:', authUser);
    } catch (error) {
      console.error('Error extracting user from JWT token:', error);
    }
  }

  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.roles?.some(r => r.name === role) || false;
  }

  isAdmin(): boolean {
    return this.hasRole('admin') || this.hasRole('saas_admin');
  }

  isMember(): boolean {
    return this.hasRole('member');
  }

  isSaasAdmin(): boolean {
    return this.hasRole('saas_admin');
  }

  canInviteUsers(): boolean {
    return this.isAdmin();
  }

  canManageApiKeys(): boolean {
    return this.isMember();
  }

  canManageAccounts(): boolean {
    return this.isMember();
  }

  canManageContacts(): boolean {
    return this.isMember();
  }

  canManageOpportunities(): boolean {
    return this.isMember();
  }

  canAccessInviteUsers(): boolean {
    return this.isAuthenticated() && this.canInviteUsers();
  }

  canAccessApiKeys(): boolean {
    return this.isAuthenticated() && this.canManageApiKeys();
  }

  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user?.roles?.[0]?.name || null; // Return first role name or null
  }

  getUserRoleDisplay(): string {
    const role = this.getUserRole();
    switch (role) {
      case 'saas_admin': return 'SaaS Administrator';
      case 'admin': return 'Administrator';
      case 'member': return 'Member';
      default: return 'Unknown';
    }
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred!';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else {
      errorMessage = error.error?.error || error.error?.message || 'Authentication failed';
    }
    console.error('Auth Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
