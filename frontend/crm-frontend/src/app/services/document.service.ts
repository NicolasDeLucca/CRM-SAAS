import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { UIDocument, DocumentUploadRequest } from '../models/opportunity.model';

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private readonly baseUrl = environment.apiUrl || 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  getLeadDocuments(leadId: number): Observable<UIDocument[]> {
    if (environment.useMockData) {
      const mockDocuments: UIDocument[] = [
        {
          id: 1,
          name: 'Propuesta Comercial',
          fileName: 'Propuesta_Comercial.pdf',
          fileSize: 2621440, // 2.5 MB
          fileType: 'application/pdf',
          uploadedAt: '2025-10-01T10:30:00.000Z',
          uploadedBy: 'Juan Pérez',
          leadId: leadId
        },
        {
          id: 2,
          name: 'Contrato Preliminar',
          fileName: 'Contrato_Preliminar.docx',
          fileSize: 1258291, // 1.2 MB
          fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          uploadedAt: '2025-10-03T14:15:00.000Z',
          uploadedBy: 'María González',
          leadId: leadId
        }
      ];
      return of(mockDocuments).pipe(delay(500));
    }

    return this.http.get<UIDocument[]>(`${this.baseUrl}/leads/${leadId}/documents`, {
      headers: this.getAuthHeaders()
    });
  }

  uploadDocument(leadId: number, uploadRequest: DocumentUploadRequest): Observable<UIDocument> {
    if (environment.useMockData) {
      const mockDocument: UIDocument = {
        id: Date.now(),
        name: uploadRequest.name,
        fileName: uploadRequest.file.name,
        fileSize: uploadRequest.file.size,
        fileType: uploadRequest.file.type,
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'Usuario Actual',
        leadId: leadId
      };
      return of(mockDocument).pipe(delay(1000));
    }

    const formData = new FormData();
    formData.append('document', uploadRequest.file);
    formData.append('name', uploadRequest.name);

    return this.http.post<UIDocument>(`${this.baseUrl}/leads/${leadId}/documents`, formData, {
      headers: this.getAuthHeaders()
    });
  }

  downloadDocument(leadId: number, documentId: number): Observable<Blob> {
    console.log(`Descargando documento: leadId=${leadId}, documentId=${documentId}`);
    
    if (environment.useMockData) {
      const blob = new Blob(['Mock document content'], { type: 'application/pdf' });
      return of(blob).pipe(delay(500));
    }

    // El backend ahora sirve el archivo directamente como proxy
    return this.http.get(`${this.baseUrl}/leads/${leadId}/documents/${documentId}`, {
      responseType: 'blob',
      headers: this.getAuthHeaders()
    });
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  getDocumentDownloadUrl(leadId: number, documentId: number): string {
    return `${this.baseUrl}/leads/${leadId}/documents/${documentId}`;
  }

  previewDocument(leadId: number, documentId: number): Observable<Blob> {
    if (environment.useMockData) {
      const blob = new Blob(['Mock document content'], { type: 'application/pdf' });
      return of(blob).pipe(delay(500));
    }

    // El backend ahora sirve el archivo directamente como proxy
    return this.http.get(`${this.baseUrl}/leads/${leadId}/documents/${documentId}`, {
      responseType: 'blob'
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}