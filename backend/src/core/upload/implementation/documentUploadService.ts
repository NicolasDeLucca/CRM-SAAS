import { LoggerService } from '../../audit/logging/loggerService.js';
import { InvalidRequestDataException } from '../../audit/exceptions/exception.js';
import { S3Service, S3UploadResult } from './s3Service.js';
import { Readable } from 'stream';

export interface UploadedDocument {
  originalName: string;
  fileName: string;
  key: string;
  size: number;
  mimeType: string;
  url: string;
}

export class DocumentUploadService extends LoggerService {
  private maxFileSize: number;
  private allowedMimeTypes: string[];
  private s3Service: S3Service;

  constructor() {
    super("DocumentUploadService");
    this.maxFileSize = parseInt(process.env.MAX_DOCUMENT_SIZE || '52428800'); // 50MB default
    this.allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png'
    ];
    
    this.s3Service = new S3Service();
  }

  validateDocumentFile(file: Express.Multer.File): void {
    if (!file) {
      throw new InvalidRequestDataException("No file provided");
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new InvalidRequestDataException(
        `Invalid file type. Allowed types: ${this.allowedMimeTypes.join(', ')}`
      );
    }

    if (file.size > this.maxFileSize) {
      throw new InvalidRequestDataException(
        `File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`
      );
    }
  }

  async uploadDocument(file: Express.Multer.File, leadId: number): Promise<UploadedDocument> {
    this.logInfo("Uploading document", { 
      originalName: file.originalname, 
      size: file.size, 
      leadId 
    });

    try {
      this.validateDocumentFile(file);

      // Usar S3 para guardar el archivo
      const prefix = `leads/${leadId}/documents/`;
      const s3Result: S3UploadResult = await this.s3Service.uploadFile(file, prefix);

      const uploadedDocument: UploadedDocument = {
        originalName: file.originalname,
        fileName: s3Result.key.split('/').pop() || s3Result.key, // Extrae el nombre del archivo de la key
        key: s3Result.key,
        size: file.size,
        mimeType: file.mimetype,
        url: s3Result.url
      };

      this.logInfo("Document uploaded successfully", { 
        key: s3Result.key,
        size: uploadedDocument.size 
      });

      return uploadedDocument;
    } catch (error) {
      this.logError("Error uploading document", { error, leadId });
      throw error;
    }
  }

  async deleteDocument(documentUrl: string): Promise<void> {
    this.logInfo("Deleting document", { documentUrl });

    try {
      // Extraer la key de S3 desde la URL
      const key = this.s3Service.extractKeyFromUrl(documentUrl);
      
      if (!key) {
        this.logWarn("Could not extract S3 key from URL", { documentUrl });
        return;
      }

      // Verificar si el archivo existe antes de intentar eliminarlo
      const exists = await this.s3Service.fileExists(key);
      if (exists) {
        await this.s3Service.deleteObject(key);
        this.logInfo("Document deleted successfully", { key });
      } else {
        this.logWarn("Document file not found in S3", { key });
      }
    } catch (error) {
      this.logError("Error deleting document", { error, documentUrl });
      throw error;
    }
  }

  async getSignedDownloadUrl(documentUrl: string, expiresIn: number = 3600): Promise<string> {
    this.logInfo("Generating signed download URL", { documentUrl });

    try {
      const key = this.s3Service.extractKeyFromUrl(documentUrl);
      
      if (!key) {
        throw new InvalidRequestDataException("Invalid document URL");
      }

      return await this.s3Service.getSignedDownloadUrl(key, expiresIn);
    } catch (error) {
      this.logError("Error generating signed download URL", { error, documentUrl });
      throw error;
    }
  }

  getDocumentUrl(key: string): string {
    return this.s3Service.getPublicUrl(key);
  }

  async getDocumentStream(documentUrl: string): Promise<Readable> {
    this.logInfo("Getting document stream", { documentUrl });

    try {
      const key = this.s3Service.extractKeyFromUrl(documentUrl);
      
      if (!key) {
        throw new InvalidRequestDataException("Invalid document URL");
      }

      return await this.s3Service.getObjectStream(key);
    } catch (error) {
      this.logError("Error getting document stream", { error, documentUrl });
      throw error;
    }
  }
}