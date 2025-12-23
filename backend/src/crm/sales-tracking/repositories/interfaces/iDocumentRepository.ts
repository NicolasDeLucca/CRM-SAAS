import { Document as DocumentEntity } from "../../domain/document.js"

export interface IDocumentRepository {
    upload(fileToUpload: DocumentEntity): Promise<DocumentEntity>;
    findById(documentId: number): Promise<DocumentEntity | null>;
    findByLeadId(leadId: number): Promise<DocumentEntity[]>;
    delete(documentId: number): Promise<void>;
}