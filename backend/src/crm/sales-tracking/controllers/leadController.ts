import { Request, Response } from "express";
import { ILeadService } from "../services/interfaces/iLeadService.js";
import { IDocumentService } from "../services/interfaces/iDocumentService.js";
import { IAccountService } from "../../client-management/services/interfaces/iAccountService.js";
import { LeadCreateInDto, LeadUpdateInDto } from "../models/lead-models.js";
import { LeadStageChangeInCreateDto } from "../models/stage-change-update.js";
import { DocumentCreateInDto } from "../models/create-document.js";

export class LeadController {

  constructor(
    private leadService: ILeadService, 
    private docService: IDocumentService,
    private accountService: IAccountService
  ) {}

  async create(req: Request, res: Response) {
    const dto = LeadCreateInDto.toDto(req.body);

    const createdLead = await this.leadService.createLead(dto);
    res.status(201).json(createdLead);
  }

  async getById(req: Request, res: Response) {
    const { id } = req.params;
    const lead = await this.leadService.getLeadById(Number(id));
    res.json(lead);
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const dto = LeadUpdateInDto.toDto(req.body);
    const updatedLead = await this.leadService.updateLead(Number(id), dto);
    res.json(updatedLead);
  }

  async updateStage(req: Request, res: Response) {
    const { leadId } = req.params;
    const dto = LeadStageChangeInCreateDto.toDto(req.body);
    const authenticatedUserId = req.user.id;
    const updatedLead = await this.leadService.updateLeadStage(Number(leadId), dto, authenticatedUserId);
    res.json(updatedLead);
  }

  async list(req: Request, res: Response) {
    const { enterpriseId } = req;

    if (!enterpriseId) {
      return res.status(403).json({ error: "Enterprise ID is required to list leads." });
    }

    const leads = await this.leadService.getLeadsByEnterprise(enterpriseId);
    res.json(leads);
  }

  async listPaginated(req: Request, res: Response) {
    const { enterpriseId } = req;

    if (!enterpriseId) {
      return res.status(403).json({ error: "Enterprise ID is required to list leads." });
    }

    const page = parseInt(req.query.page as string) || 0;
    const size = parseInt(req.query.size as string) || 10;
    const result = await this.leadService.getLeadsByEnterprisePaginated(enterpriseId, { page, size });
    res.json(result);
  }

  async listByStageAndDates(req: Request, res: Response) {
    const { enterpriseId } = req;

    if (!enterpriseId) {
      return res.status(403).json({ error: "Enterprise ID is required to list leads." });
    }

    const { stage, startDate, endDate } = req.query;
    const leads = await this.leadService.getLeadsByStageAndDatesAndEnterprise(
      stage as string,
      startDate as string,
      endDate as string,
      enterpriseId
    );
    res.json(leads);
  }

  async uploadDocument(req: Request, res: Response) {
    const { id } = req.params;
    const uploadedDocument = await this.docService.uploadDocumentFromController(req.file, Number(id));
    res.json(uploadedDocument);
  }

  async getDocUrl(req: Request, res: Response) {
    try {
      const { docId } = req.params;
      const doc = await this.docService.getDocumentById(Number(docId));
      
      if (!doc) {
        return res.status(404).json({ error: 'Document not found' });
      }

      // Obtener el stream del documento desde S3
      const documentStream = await this.docService.getDocumentStream(Number(docId));
      
      // Configurar headers apropiados
      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${doc.originalName}"`);
      res.setHeader('Content-Length', doc.fileSize.toString());
      
      // Pipe el stream directamente a la respuesta
      documentStream.pipe(res);
      
    } catch (error) {
      console.error('Error serving document:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getDocumentPreview(req: Request, res: Response) {
    const { docId } = req.params;
    const { expires = '3600' } = req.query;
    const previewUrl = await this.docService.getDocumentPreviewUrl(Number(docId), parseInt(expires as string) || 3600);
    res.json({ url: previewUrl, expiresIn: parseInt(expires as string) || 3600 });
  }

  async deleteDocument(req: Request, res: Response) {
    const { docId } = req.params;
    await this.docService.deleteDocument(Number(docId));
    res.json({ success: true, message: "Document deleted successfully" });
  }

  async getLeadDocuments(req: Request, res: Response) {
    const { id } = req.params;
    const user = (req as any).user;
    const userEmail = user?.email;
    const documents = await this.docService.getDocumentsByLeadId(Number(id), userEmail);
    res.json(documents);
  }
}