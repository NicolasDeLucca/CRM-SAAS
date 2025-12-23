import { IDocumentRepository } from "../interfaces/iDocumentRepository.js";
import { Document as DocumentEntity } from "../../domain/document.js";
import prisma from "../../../../core/orm/prisma/prisma.js";

export class DocumentRepository implements IDocumentRepository {
    
    async upload(fileToUpload: DocumentEntity): Promise<DocumentEntity> {
        const { id, ...createData } = fileToUpload;
        const createdDocument = await prisma.document.create({
            data: createData
        });
        return createdDocument as DocumentEntity;
    }

    async findById(documentId: number): Promise<DocumentEntity | null> {
        const retrievedDoc = await prisma.document.findFirst({
            where: { id: documentId }
        });
        return retrievedDoc as DocumentEntity | null;
    }

    async findByLeadId(leadId: number): Promise<DocumentEntity[]> {
        const documents = await prisma.document.findMany({
            where: { leadId: leadId }
        });
        return documents as DocumentEntity[];
    }

    async delete(documentId: number): Promise<void> {
        await prisma.document.delete({
            where: { id: documentId }
        });
    }
}

