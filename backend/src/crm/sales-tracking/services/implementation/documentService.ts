import { OpportunityStage } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';

import { LoggerService } from '../../../../core/audit/logging/loggerService.js';
import { DocumentCreateInDto, DocumentCreateOutDto, DocumentListOutDto } from '../../models/create-document.js';
import { IDocumentService } from '../interfaces/iDocumentService.js';
import { IDocumentRepository } from '../../repositories/interfaces/iDocumentRepository.js';
import { ResourceNotFoundException } from '../../../../core/audit/exceptions/exception.js';
import { ILeadRepository } from '../../repositories/interfaces/iLeadRepository.js';
import { Document as DocumentEntity } from '../../domain/document.js';
import { DocumentUploadService } from '../../../../core/upload/implementation/documentUploadService.js';
import { BUCKET_NAME } from '../../config.js';

export class DocumentService extends LoggerService implements IDocumentService {
  private documentUploadService: DocumentUploadService;

  constructor(private documentRepo: IDocumentRepository, private leadRepo: ILeadRepository) {
      super("DocumentService");
      this.documentUploadService = new DocumentUploadService();
  }

  async uploadDocumentFromController(file: Express.Multer.File, leadId: number): Promise<DocumentEntity> {
    this.logInfo("Uploading document from controller", { 
      originalName: file.originalname, 
      size: file.size, 
      leadId 
    });
    
    try {
      // Validar que el lead existe y está en estado válido
      const lead = await this.leadRepo.findById(leadId);
      if (!lead) 
        throw new ResourceNotFoundException("Document's Lead not found");
      if (lead.stage === OpportunityStage.no_sale)
        throw new ResourceNotFoundException("Cannot upload document with a no sale lead");

      // Usar el servicio de upload para guardar el archivo en S3
      const uploadedFile = await this.documentUploadService.uploadDocument(file, leadId);
      
      // Crear la entidad documento con la información del archivo guardado
      const docEntity = new DocumentEntity(
        null,
        uploadedFile.key, // s3Key es la key completa
        BUCKET_NAME, // bucket name desde la configuración
        uploadedFile.originalName,
        uploadedFile.size,
        uploadedFile.mimeType,
        leadId
      );
      
      const createdDoc = await this.documentRepo.upload(docEntity);
      this.logInfo("Document uploaded successfully", { id: createdDoc.id });
      return createdDoc;
    }
    catch(error){
      this.logError("Error uploading document from controller", { error });
      throw error;
    }
  }

  async uploadDocument(fileToUpload: DocumentEntity): Promise<DocumentEntity> {
    this.logInfo("Creating document (legacy method)", { fileToUpload });
    try {
      const lead = await this.leadRepo.findById(fileToUpload.leadId);
      if (!lead) 
        throw new ResourceNotFoundException("Document's Lead not found");
      if (lead.stage === OpportunityStage.no_sale)
        throw new ResourceNotFoundException("Cannot upload document with a no sale lead");
      
      // Este método está deprecado - los controladores deberían usar uploadDocumentFromController
      this.logWarn("Using deprecated uploadDocument method. Use uploadDocumentFromController instead.", { leadId: fileToUpload.leadId });
      
      // Para backward compatibility, simplemente guardamos la entidad en la BD
      // Asumimos que el archivo ya fue procesado externamente
      const createdDoc = await this.documentRepo.upload(fileToUpload);
      this.logInfo("Document created successfully (legacy)", { id: createdDoc.id });
      return createdDoc;
    }
    catch(error){
      this.logError("Error creating document (legacy)", { error });
      throw error;
    }
  }

  async getDocumentUrl(documentId: number): Promise<string> {
    this.logInfo("Fetching document url", {});
    try {
      const doc = await this.documentRepo.findById(documentId);
      if (!doc) 
        throw new ResourceNotFoundException('Document not found')
      
      // Retornar la URL directa del archivo
      const url = this.documentUploadService.getDocumentUrl(doc.s3Key);
      this.logInfo("Document url fetched successfully", { id: documentId });
      return url;
    }
    catch(error){
      this.logError("Error fetching document url", { error });
      throw error;
    }
  }

  async getDocumentFilePath(documentId: number): Promise<string> {
    this.logInfo("Fetching document file path", { documentId });
    try {
      const doc = await this.documentRepo.findById(documentId);
      if (!doc) 
        throw new ResourceNotFoundException('Document not found');
      
      // En S3, no tenemos rutas de archivos locales, devolvemos la URL firmada
      const documentUrl = this.documentUploadService.getDocumentUrl(doc.s3Key);
      const signedUrl = await this.documentUploadService.getSignedDownloadUrl(documentUrl, 3600);
      
      this.logInfo("Document signed URL retrieved", { documentId });
      return signedUrl;
    }
    catch(error){
      this.logError("Error fetching document file path", { error });
      throw error;
    }
  }

  async getDocumentsByLeadId(leadId: number, userEmail?: string): Promise<DocumentEntity[]> {
    this.logInfo("Fetching documents for lead", { leadId });
    try {
      const documents = await this.documentRepo.findByLeadId(leadId);
      this.logInfo("Documents fetched successfully", { leadId, count: documents.length });
      return documents;
    }
    catch(error){
      this.logError("Error fetching documents for lead", { error });
      throw error;
    }
  }

  async deleteDocument(documentId: number): Promise<void> {
    this.logInfo("Deleting document", { documentId });
    try {
      const doc = await this.documentRepo.findById(documentId);
      if (!doc) 
        throw new ResourceNotFoundException('Document not found');
      
      // Eliminar archivo de S3
      const documentUrl = this.documentUploadService.getDocumentUrl(doc.s3Key);
      await this.documentUploadService.deleteDocument(documentUrl);
      
      // Eliminar registro de la base de datos
      await this.documentRepo.delete(documentId);
      
      this.logInfo("Document deleted successfully", { documentId });
    }
    catch(error){
      this.logError("Error deleting document", { error });
      throw error;
    }
  }

  async getDocumentPreviewUrl(documentId: number, expiresIn: number = 3600): Promise<string> {
    this.logInfo("Generating document preview URL", { documentId, expiresIn });
    try {
      const doc = await this.documentRepo.findById(documentId);
      if (!doc) 
        throw new ResourceNotFoundException('Document not found');
      
      // Generar URL firmada para preview
      const documentUrl = this.documentUploadService.getDocumentUrl(doc.s3Key);
      const previewUrl = await this.documentUploadService.getSignedDownloadUrl(documentUrl, expiresIn);
      
      this.logInfo("Document preview URL generated", { documentId });
      return previewUrl;
    }
    catch(error){
      this.logError("Error generating document preview URL", { error });
      throw error;
    }
  }

  async getDocumentById(documentId: number): Promise<DocumentEntity | null> {
    this.logInfo("Fetching document by ID", { documentId });
    try {
      const doc = await this.documentRepo.findById(documentId);
      this.logInfo("Document fetched successfully", { documentId, found: !!doc });
      return doc;
    }
    catch(error){
      this.logError("Error fetching document by ID", { error });
      throw error;
    }
  }

  async getDocumentStream(documentId: number): Promise<Readable> {
    this.logInfo("Getting document stream", { documentId });
    try {
      const doc = await this.documentRepo.findById(documentId);
      if (!doc) 
        throw new ResourceNotFoundException('Document not found');
      
      // Obtener el stream del documento desde S3
      const documentUrl = this.documentUploadService.getDocumentUrl(doc.s3Key);
      const stream = await this.documentUploadService.getDocumentStream(documentUrl);
      
      this.logInfo("Document stream retrieved", { documentId });
      return stream;
    }
    catch(error){
      this.logError("Error getting document stream", { error });
      throw error;
    }
  }

}