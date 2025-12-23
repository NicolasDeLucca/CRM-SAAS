import { Request } from "express";
import { Document as DocumentEntity } from "../../domain/document.js";
import { DocumentCreateInDto, DocumentCreateOutDto, DocumentListOutDto } from "../../models/create-document.js";
import { Readable } from 'stream';

export interface IDocumentService {
    // New improved methods for handling uploads from controllers
    uploadDocumentFromController(file: Express.Multer.File | undefined, leadId: number): Promise<DocumentEntity>;
    
    // Existing methods - keep for backward compatibility
    uploadDocument(fileToUpload: DocumentEntity): Promise<DocumentEntity>;
    getDocumentUrl(documentId: number): Promise<string>;
    getDocumentFilePath(documentId: number): Promise<string>;
    getDocumentsByLeadId(leadId: number, userEmail?: string): Promise<DocumentEntity[]>;
    
    // Additional helper methods
    deleteDocument(documentId: number): Promise<void>;
    getDocumentPreviewUrl(documentId: number, expiresIn?: number): Promise<string>;
    getDocumentById(documentId: number): Promise<DocumentEntity | null>;
    getDocumentStream(documentId: number): Promise<Readable>;
}