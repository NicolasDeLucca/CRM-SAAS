import { Request } from "express";
import { LeadCreateInDto, LeadCreateOutDto, LeadUpdateInDto } from "../../models/lead-models.js";
import { LeadStageChangeInCreateDto, LeadStageChangeOutCreateDto } from "../../models/stage-change-update.js";
import { PaginatedResult, PaginationParams } from "../../../../core/types/pagination.js";

export interface ILeadService {
  // Existing methods - keep for backward compatibility  
  createLead(leadToCreate: LeadCreateInDto): Promise<LeadCreateOutDto>;
  getAllLeads(): Promise<LeadCreateOutDto[]>;
  getAllLeadsPaginated(pagination: PaginationParams): Promise<PaginatedResult<LeadCreateOutDto>>;
  getLeadsByEnterprise(enterpriseId: number): Promise<LeadCreateOutDto[]>;
  getLeadsByEnterprisePaginated(enterpriseId: number, pagination: PaginationParams): Promise<PaginatedResult<LeadCreateOutDto>>;
  getLeadById(leadId: number): Promise<LeadCreateOutDto>;
  updateLead(leadId: number, leadUpdate: LeadUpdateInDto): Promise<LeadCreateOutDto>;
  getLeadsByStageAndDates(stage: string, startDate: string, endDate: string): Promise<LeadCreateOutDto[]>;
  getLeadsByStageAndDatesAndEnterprise(stage: string, startDate: string, endDate: string, enterpriseId: number): Promise<LeadCreateOutDto[]>;
  updateLeadStage(leadId: number, stageChange: LeadStageChangeInCreateDto, authenticatedUserId: number): Promise<LeadStageChangeOutCreateDto>;
}