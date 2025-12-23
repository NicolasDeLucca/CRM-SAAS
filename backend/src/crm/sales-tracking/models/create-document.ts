import { Document } from "../domain/document.js";
import { BUCKET_NAME } from '../config.js'

class DocumentCreateInDto {
  constructor(
      public s3Key: string,
      public originalName: string,
      public fileSize: number,
      public mimeType: string,
      public buffer: Buffer,
      public leadId: number
  ) {}

  static toDto(document: Document | any): DocumentCreateInDto {
      return new DocumentCreateInDto(
        document.s3Key,
        document.originalName,
        document.fileSize,
        document.mimeType,
        document.buffer,
        document.leadId
      )
  }

  public toEntity(): Document {
      return new Document(
        null,
        BUCKET_NAME,
        this.s3Key, 
        this.originalName, 
        this.fileSize, 
        this.mimeType, 
        this.leadId
      )
  }
}

class DocumentCreateOutDto {
  constructor(
      public id: number | null,
      public s3Key: string,
      public s3Bucket: string,
      public originalName: string,
      public fileSize: number,
      public mimeType: string
  ) {}

  public static toDto(doc: Document | any): DocumentCreateOutDto {
      return new DocumentCreateOutDto(
        doc.id,
        doc.s3Key,
        doc.s3Bucket,
        doc.originalName,
        doc.fileSize,
        doc.mimeType
    );
  }
}

class DocumentListOutDto {
  constructor(
      public id: number | null,
      public name: string,
      public fileName: string,
      public fileSize: number,
      public fileType: string,
      public uploadedAt: string,
      public uploadedBy: string,
      public leadId: number
  ) {}

  public static toDto(doc: any, uploadedBy?: string): DocumentListOutDto {
      return new DocumentListOutDto(
        doc.id,
        doc.originalName,
        doc.originalName,
        doc.fileSize,
        doc.mimeType,
        doc.createdAt,
        uploadedBy || "Unknown",
        doc.leadId
    );
  }
}

export { DocumentCreateInDto, DocumentCreateOutDto, DocumentListOutDto}