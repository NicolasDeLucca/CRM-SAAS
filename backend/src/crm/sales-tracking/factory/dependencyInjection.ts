import { ILeadService } from "../services/interfaces/iLeadService.js";
import { ILeadRepository } from "../repositories/interfaces/iLeadRepository.js";
import { IDocumentService } from "../services/interfaces/iDocumentService.js";
import { IDocumentRepository } from "../repositories/interfaces/iDocumentRepository.js";
import { IAnalyticsService } from "../services/interfaces/iAnalyticsService.js";

import { LeadRepository } from "../repositories/implementation/leadRepository.js";
import { LeadService } from "../services/implementation/leadService.js";
import { DocumentRepository } from "../repositories/implementation/documentRepository.js";
import { DocumentService } from "../services/implementation/documentService.js";
import { AnalyticsService } from "../services/implementation/analyticsService.js";

import { Factory as ClientFactory } from "../../client-management/factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js"

import { LeadController } from "../controllers/leadController.js";
import { AnalyticsController } from "../controllers/analyticsController.js";

const leadRepository: ILeadRepository = new LeadRepository();
const leadService: ILeadService = new LeadService(leadRepository, ClientFactory.accountService, UserFactory.userService);

const documentRepository: IDocumentRepository = new DocumentRepository();
const documentService: IDocumentService = new DocumentService(documentRepository, leadRepository as any);

const analyticsService: IAnalyticsService = new AnalyticsService(leadRepository, ClientFactory.accountRepository);

const leadController: LeadController = new LeadController(leadService, documentService, ClientFactory.accountService);
const analyticsController: AnalyticsController = new AnalyticsController(analyticsService);

export const Factory = {
    leadRepository,
    documentRepository,
    leadService,
    documentService,
    analyticsService,
    leadController,
    analyticsController
}