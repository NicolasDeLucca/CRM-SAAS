import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, of, delay } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { 
  Account, 
  Contact, 
  CreateAccountRequest, 
  UpdateAccountRequest,
  CreateContactRequest,
  UpdateContactRequest,
  ApiError,
  PaginatedResponse,
  PaginationParams
} from '../models';
import { environment } from '../../environments/environment';
import { MockDataService } from './mock-data.service';

@Injectable({
  providedIn: 'root'
})
export class CrmService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';

  constructor(
    private http: HttpClient,
    private mockDataService: MockDataService
  ) { }

  getAccounts(): Observable<Account[]> {
    if (environment.useMockData) {
      return of(this.mockDataService.getMockAccounts()).pipe(delay(500));
    }
    return this.http.get<Account[]>(`${this.baseUrl}/accounts`)
      .pipe(catchError(this.handleError));
  }

  getAccountById(id: number): Observable<Account> {
    if (environment.useMockData) {
      const account = this.mockDataService.getMockAccounts().find(a => a.id === id);
      return account ? of(account).pipe(delay(300)) : throwError(() => new Error('Account not found'));
    }
    return this.http.get<Account>(`${this.baseUrl}/accounts/${id}`)
      .pipe(catchError(this.handleError));
  }

  createAccount(account: CreateAccountRequest): Observable<Account> {
    if (environment.useMockData) {
      const newAccount: Account = {
        ...account,
        id: Date.now()
      };
      return of(newAccount).pipe(delay(800));
    }
    return this.http.post<Account>(`${this.baseUrl}/accounts`, account)
      .pipe(catchError(this.handleError));
  }

  updateAccount(id: number, account: UpdateAccountRequest): Observable<Account> {
    if (environment.useMockData) {
      const updatedAccount: Account = { ...account, id, enterpriseId: 1 }; // Add default enterpriseId for mock
      return of(updatedAccount).pipe(delay(600));
    }
    return this.http.put<Account>(`${this.baseUrl}/accounts/${id}`, account)
      .pipe(catchError(this.handleError));
  }

  deleteAccount(id: number): Observable<void> {
    if (environment.useMockData) {
      return of(undefined).pipe(delay(400));
    }
    return this.http.delete<void>(`${this.baseUrl}/accounts/${id}`)
      .pipe(catchError(this.handleError));
  }

  getAccountsPaginated(params: PaginationParams): Observable<PaginatedResponse<Account>> {
    if (environment.useMockData) {
      const allAccounts = this.mockDataService.getMockAccounts();
      const startIndex = (params.page - 1) * params.size;
      const endIndex = startIndex + params.size;
      const paginatedAccounts = allAccounts.slice(startIndex, endIndex);
      const totalPages = Math.ceil(allAccounts.length / params.size);
      
      const response: PaginatedResponse<Account> = {
        content: paginatedAccounts,
        totalElements: allAccounts.length,
        totalPages,
        currentPage: params.page,
        pageSize: params.size,
        hasNext: params.page < totalPages,
        hasPrevious: params.page > 1
      };
      return of(response).pipe(delay(500));
    }
    
    const url = `${this.baseUrl}/accounts/paginated?page=${params.page}&size=${params.size}`;
    return this.http.get<PaginatedResponse<Account>>(url)
      .pipe(catchError(this.handleError));
  }

  getContactsByAccount(accountId: number): Observable<Contact[]> {
    if (environment.useMockData) {
      const contacts = this.mockDataService.getMockContacts().filter(c => c.accountId === accountId);
      return of(contacts).pipe(delay(400));
    }
    return this.http.get<Contact[]>(`${this.baseUrl}/contacts/account/${accountId}`)
      .pipe(catchError(this.handleError));
  }

  getContactsPaginated(params: PaginationParams): Observable<PaginatedResponse<Contact>> {
    if (environment.useMockData) {
      const allContacts = this.mockDataService.getMockContacts();
      const startIndex = (params.page - 1) * params.size;
      const endIndex = startIndex + params.size;
      const paginatedContacts = allContacts.slice(startIndex, endIndex);
      const totalPages = Math.ceil(allContacts.length / params.size);
      
      const response: PaginatedResponse<Contact> = {
        content: paginatedContacts,
        totalElements: allContacts.length,
        totalPages,
        currentPage: params.page,
        pageSize: params.size,
        hasNext: params.page < totalPages,
        hasPrevious: params.page > 1
      };
      return of(response).pipe(delay(500));
    }
    
    return this.http.get<Contact[]>(`${this.baseUrl}/contacts/account/1`)
      .pipe(
        catchError(this.handleError),
        delay(500)
      ).pipe(
        (contacts: any) => {
          const allContacts = contacts;
          const startIndex = (params.page - 1) * params.size;
          const endIndex = startIndex + params.size;
          const paginatedContacts = allContacts.slice(startIndex, endIndex);
          const totalPages = Math.ceil(allContacts.length / params.size);
          
          const response: PaginatedResponse<Contact> = {
            content: paginatedContacts,
            totalElements: allContacts.length,
            totalPages,
            currentPage: params.page,
            pageSize: params.size,
            hasNext: params.page < totalPages,
            hasPrevious: params.page > 1
          };
          return of(response);
        }
      );
  }

  getContactById(id: number): Observable<Contact> {
    if (environment.useMockData) {
      const contact = this.mockDataService.getMockContacts().find(c => c.id === id);
      return contact ? of(contact).pipe(delay(300)) : throwError(() => new Error('Contact not found'));
    }
    return this.http.get<Contact>(`${this.baseUrl}/contacts/${id}`)
      .pipe(catchError(this.handleError));
  }

  createContact(contact: CreateContactRequest): Observable<Contact> {
    if (environment.useMockData) {
      const newContact: Contact = {
        ...contact,
        id: Date.now()
      };
      return of(newContact).pipe(delay(700));
    }
    return this.http.post<Contact>(`${this.baseUrl}/contacts`, contact)
      .pipe(catchError(this.handleError));
  }

  updateContact(id: number, contact: UpdateContactRequest): Observable<Contact> {
    if (environment.useMockData) {
      const updatedContact: Contact = { ...contact, id, accountId: contact.accountId || 1 }; // Ensure accountId is provided
      return of(updatedContact).pipe(delay(600));
    }
    return this.http.put<Contact>(`${this.baseUrl}/contacts/${id}`, contact)
      .pipe(catchError(this.handleError));
  }

  deleteContact(id: number): Observable<void> {
    if (environment.useMockData) {
      return of(undefined).pipe(delay(400));
    }
    return this.http.delete<void>(`${this.baseUrl}/contacts/${id}`)
      .pipe(catchError(this.handleError));
  }

  getContacts(): Observable<Contact[]> {
    if (environment.useMockData) {
      return of(this.mockDataService.getMockContacts()).pipe(delay(500));
    }
    return this.http.get<Contact[]>(`${this.baseUrl}/contacts`)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred!';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else {
      errorMessage = error.error?.error || error.message || 'Server error';
    }
    console.error('CRM Service Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
