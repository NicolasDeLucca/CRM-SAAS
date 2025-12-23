import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Account, User } from '../models';
import { Enterprise } from './company.service';

export interface DashboardData {
  totalEnterprises: number;
  totalAccounts: number;
  totalUsers: number;
  enterprises: Enterprise[];
  recentAccounts: Account[];
  recentUsers: User[];
  usersByRole: { role: string; count: number }[];
  accountsByIndustry: { industry: string; count: number }[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  getDashboardData(): Observable<DashboardData> {
    const enterprises$ = this.http.get<{ success: boolean; data: Enterprise[]; message: string }>(`${this.baseUrl}/enterprises`);
    const accounts$ = this.http.get<Account[]>(`${this.baseUrl}/accounts`);
    const users$ = this.http.get<User[]>(`${this.baseUrl}/users`);

    return forkJoin({
      enterprises: enterprises$,
      accounts: accounts$,
      users: users$
    }).pipe(
      map(({ enterprises, accounts, users }) => {
        const enterpriseData = enterprises.data || [];
        
        // Calculate statistics
        const usersByRole = this.calculateUsersByRole(users);
        const accountsByIndustry = this.calculateAccountsByIndustry(accounts);
        
        return {
          totalEnterprises: enterpriseData.length,
          totalAccounts: accounts.length,
          totalUsers: users.length,
          enterprises: enterpriseData,
          recentAccounts: accounts.slice(-5), // Last 5 accounts
          recentUsers: users.slice(-5), // Last 5 users
          usersByRole,
          accountsByIndustry
        };
      })
    );
  }

  private calculateUsersByRole(users: User[]): { role: string; count: number }[] {
    const roleCount = new Map<string, number>();
    
    users.forEach(user => {
      user.roles.forEach(role => {
        const currentCount = roleCount.get(role.name) || 0;
        roleCount.set(role.name, currentCount + 1);
      });
    });

    return Array.from(roleCount.entries()).map(([role, count]) => ({ role, count }));
  }

  private calculateAccountsByIndustry(accounts: Account[]): { industry: string; count: number }[] {
    const industryCount = new Map<string, number>();
    
    accounts.forEach(account => {
      const industry = account.industry || 'Not specified';
      const currentCount = industryCount.get(industry) || 0;
      industryCount.set(industry, currentCount + 1);
    });

    return Array.from(industryCount.entries()).map(([industry, count]) => ({ industry, count }));
  }
}