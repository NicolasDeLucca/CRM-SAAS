import { InvalidRequestDataException, ResourceNotFoundException } from "../../../../core/audit/exceptions/exception.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { IAccountService } from "../../../client-management/services/interfaces/iAccountService.js";
import { IUserService } from "../../../user-management/services/interfaces/iUserService.js";
import { OpportunityStage } from "../../domain/stage.js";
import { LeadCreateInDto, LeadCreateOutDto, LeadUpdateInDto } from "../../models/lead-models.js";
import { LeadStageChangeInCreateDto, LeadStageChangeOutCreateDto } from "../../models/stage-change-update.js";
import { ILeadRepository } from "../../repositories/interfaces/iLeadRepository.js";
import { ILeadService } from "../interfaces/iLeadService.js";
import { eventBus } from "../../../../core/events/eventBus.js";
import { EventTypes, AccountDeletedEventData } from "../../../../core/events/domainEvents.js";
import { PaginatedResult, PaginationParams } from "../../../../core/types/pagination.js";

export class LeadService extends LoggerService implements ILeadService {
  constructor(
    private leadRepo: ILeadRepository, 
    private accountService: IAccountService, 
    private userService: IUserService
  ) {
      super("LeadService");
      this.initializeEventSubscribers();
  }

  private initializeEventSubscribers(): void {
    eventBus.on(EventTypes.ACCOUNT_DELETED, async (event) => {
      await this.handleAccountDeleted(event.data as AccountDeletedEventData);
    });
  }

  private async handleAccountDeleted(eventData: AccountDeletedEventData): Promise<void> {
    this.logInfo(`Handling account deletion for account ID: ${eventData.accountId}`, { eventData });
    try {
      const accountId = parseInt(eventData.accountId, 10);
      await this.leadRepo.updateLeadsByAccountId(accountId, 'no_sale');
      this.logInfo(`Successfully marked leads as 'no_sale' for deleted account ID: ${eventData.accountId}`);
    } 
    catch (error) {
      this.logError(`Critical failure handling account deletion for account ID: ${eventData.accountId}`, { error, eventData });
      throw error;
    }
  }

  async createLead(leadToCreate: LeadCreateInDto): Promise<LeadCreateOutDto> {
    this.logInfo("Creating lead", { leadToCreate });
    try {
      if (!Object.values(OpportunityStage).includes(leadToCreate.stage as OpportunityStage)) {
        throw new InvalidRequestDataException(`Invalid stage: ${leadToCreate.stage}. Valid stages are: ${Object.values(OpportunityStage).join(', ')}`);
      }

      if (leadToCreate.stage === OpportunityStage.NoSale) {
        throw new InvalidRequestDataException("Cannot create lead with 'No Sale' stage");
      }

      const retrievedAccount = await this.accountService.getAccountById(leadToCreate.accountId);
      this.logInfo("Account retrieved successfully", { retrievedAccount });
      if (!retrievedAccount) {
        throw new ResourceNotFoundException("Lead's Account not found");
      }
      const leadEntity = leadToCreate.toEntity();
      this.logInfo("Lead entity created", { leadEntity });
      const strExpectedCloseDate = leadEntity.expectedCloseDate ? leadEntity.expectedCloseDate.toISOString() : undefined;
      const now = new Date(new Date().toISOString());
      const expectedCloseDate = await this.validateDate(strExpectedCloseDate);
      this.logInfo("Expected close date validated", { expectedCloseDate });
      await this.validateDateRange(now, expectedCloseDate);
      this.logInfo("Date range validated", { now, expectedCloseDate });
      const createdLead = await this.leadRepo.create(leadEntity);
      this.logInfo("Lead created successfully", { id: createdLead.id });
      return LeadCreateOutDto.toDto(createdLead);
    } 
    catch (error) {
      this.logError("Error creating lead", { error });
      throw error;
    }
  }

  async updateLeadStage(leadId: number, stageChange: LeadStageChangeInCreateDto, authenticatedUserId: number): Promise<LeadStageChangeOutCreateDto> {
    this.logInfo(`Updating lead stage for lead ID: ${leadId}`, { stageChange });
    try {
      const retrievedLead = await this.leadRepo.findById(leadId);
      if (!retrievedLead) {
        throw new ResourceNotFoundException("Lead not found");
      }
      const { toStage } = stageChange;
      const retrievedUser = await this.userService.getUserById(authenticatedUserId);
      if (!retrievedUser) {
        throw new ResourceNotFoundException("Authenticated user not found");
      }
      if (retrievedLead.stage === OpportunityStage.NoSale || retrievedLead.stage === OpportunityStage.Sale) {
        this.logWarn(`Attempt to change stage of concluded lead`, { leadId, currentStage: retrievedLead.stage });
        throw new InvalidRequestDataException("Lead is already concluded");
      }
      
      if (!this.isValidStageTransition(retrievedLead.stage, toStage as OpportunityStage)) {
        throw new InvalidRequestDataException("Invalid stage transition")
      }
      const stageChangeEntity = stageChange.toEntity(retrievedLead.stage, leadId, authenticatedUserId);
      const updatedStage = await this.leadRepo.updateLeadStage(stageChangeEntity);
      this.logInfo("Lead stage updated successfully", { leadId: leadId, newStage: updatedStage.toStage });
      return LeadStageChangeOutCreateDto.toDto(updatedStage);
    }
    catch (error) {
      this.logError("Error updating lead stage", { error });
      throw error;
    }
  }

  async getAllLeads(): Promise<LeadCreateOutDto[]> {
    this.logInfo("Fetching leads", {});
    try {
      const retrievedLeads = await this.leadRepo.findAll();
      this.logInfo(`Fetched ${retrievedLeads.length} leads`, {});
      return retrievedLeads.map(lead => LeadCreateOutDto.toDto(lead));
    }
    catch (error) {
      this.logError("Error fetching leads", { error });
      throw error;
    }
  }

  async getAllLeadsPaginated(pagination: PaginationParams): Promise<PaginatedResult<LeadCreateOutDto>> {
    this.logInfo("Fetching paginated leads", { pagination });
    try {
      const page = pagination.page || 0;
      const size = pagination.size || 10;
      const offset = page * size;
      
      const [leads, totalCount] = await Promise.all([
        this.leadRepo.findAllPaginated(offset, size),
        this.leadRepo.countAll()
      ]);
      
      const totalPages = Math.ceil(totalCount / size);
      const result: PaginatedResult<LeadCreateOutDto> = {
        content: leads.map(lead => LeadCreateOutDto.toDto(lead)),
        totalElements: totalCount,
        totalPages,
        currentPage: page,
        pageSize: size,
        hasNext: page < totalPages - 1,
        hasPrevious: page > 0
      };
      
      this.logInfo(`Fetched ${leads.length} of ${totalCount} leads (page ${page})`, {});
      return result;
    }
    catch (error) {
      this.logError("Error fetching paginated leads", { error });
      throw error;
    }
  }

  async getLeadsByEnterprise(enterpriseId: number): Promise<LeadCreateOutDto[]> {
    this.logInfo("Fetching leads by enterprise", { enterpriseId });
    try {
      const retrievedLeads = await this.leadRepo.findByEnterprise(enterpriseId);
      this.logInfo(`Fetched ${retrievedLeads.length} leads for enterprise ${enterpriseId}`, {});
      return retrievedLeads.map(lead => LeadCreateOutDto.toDto(lead));
    }
    catch (error) {
      this.logError("Error fetching leads by enterprise", { error, enterpriseId });
      throw error;
    }
  }

  async getLeadsByEnterprisePaginated(enterpriseId: number, pagination: PaginationParams): Promise<PaginatedResult<LeadCreateOutDto>> {
    this.logInfo("Fetching paginated leads by enterprise", { enterpriseId, pagination });
    try {
      const page = pagination.page || 0;
      const size = pagination.size || 10;
      const offset = page * size;
      
      const [leads, totalCount] = await Promise.all([
        this.leadRepo.findByEnterprisePaginated(enterpriseId, offset, size),
        this.leadRepo.countByEnterprise(enterpriseId)
      ]);
      
      const totalPages = Math.ceil(totalCount / size);
      const result: PaginatedResult<LeadCreateOutDto> = {
        content: leads.map(lead => LeadCreateOutDto.toDto(lead)),
        totalElements: totalCount,
        totalPages,
        currentPage: page,
        pageSize: size,
        hasNext: page < totalPages - 1,
        hasPrevious: page > 0
      };
      
      this.logInfo(`Fetched ${leads.length} of ${totalCount} leads for enterprise ${enterpriseId} (page ${page})`, {});
      return result;
    }
    catch (error) {
      this.logError("Error fetching paginated leads by enterprise", { error, enterpriseId });
      throw error;
    }
  }

  async getLeadById(leadId: number): Promise<LeadCreateOutDto> {
    this.logInfo("Fetching lead by ID", { leadId });
    try {
      const retrievedLead = await this.leadRepo.findById(leadId);
      if (!retrievedLead) {
        throw new ResourceNotFoundException("Lead not found");
      }
      this.logInfo("Lead fetched successfully", { leadId });
      return LeadCreateOutDto.toDto(retrievedLead);
    }
    catch (error) {
      this.logError("Error fetching lead by ID", { error });
      throw error;
    }
  }

  async updateLead(leadId: number, leadUpdate: LeadUpdateInDto): Promise<LeadCreateOutDto> {
    this.logInfo("Updating lead", { leadId, leadUpdate });
    try {
      const retrievedLead = await this.leadRepo.findById(leadId);
      if (!retrievedLead) {
        throw new ResourceNotFoundException("Lead not found");
      }

      if (retrievedLead.stage !== 'preparation') {
        throw new InvalidRequestDataException(
          `Lead can only be edited in Preparation stage. Current stage: ${retrievedLead.stage}`
        );
      }

      if (leadUpdate.stage && !Object.values(OpportunityStage).includes(leadUpdate.stage)) {
        throw new InvalidRequestDataException(`Invalid stage: ${leadUpdate.stage}. Valid stages are: ${Object.values(OpportunityStage).join(', ')}`);
      }

      const updatedLead = {
        ...retrievedLead,
        description: leadUpdate.description ?? retrievedLead.description,
        stage: leadUpdate.stage ?? retrievedLead.stage,
        estimatedValue: leadUpdate.estimatedValue ?? retrievedLead.estimatedValue,
        expectedCloseDate: leadUpdate.expectedCloseDate ?? retrievedLead.expectedCloseDate
      };

      const savedLead = await this.leadRepo.update(leadId, updatedLead);
      this.logInfo("Lead updated successfully", { leadId });
      return LeadCreateOutDto.toDto(savedLead);
    }
    catch (error) {
      this.logError("Error updating lead", { error });
      throw error;
    }
  }

  async getLeadsByStageAndDates(stage: string, startDate: string, endDate: string): Promise<LeadCreateOutDto[]> {
    this.logInfo(`Fetching leads by stage: ${stage} and dates: ${startDate} to ${endDate}`, {});
    try {
      if (!Object.values(OpportunityStage).includes(stage as OpportunityStage)) {
        throw new InvalidRequestDataException("Invalid Opportunity Stage");
      }
      const startDateTime = await this.validateDate(startDate + "T00:00:00.000Z");
      const endDateTime = await this.validateDate(endDate + "T23:59:59.999Z");
      await this.validateDateRange(startDateTime, endDateTime);
      const retrievedLeads = await this.leadRepo.findLeadsThatTransitionedToStageInPeriod(
        stage, 
        startDateTime,
        endDateTime
      );
      if (retrievedLeads.length === 0) {
        this.logWarn(`No leads found for stage ${stage} in date range ${startDate} to ${endDate}`, { stage, startDate, endDate });
      }
      else {
        this.logInfo(`Fetched ${retrievedLeads.length} leads`, {});
      }
      return retrievedLeads.map(lead => LeadCreateOutDto.toDto(lead));
    }
    catch (error) {
      this.logError("Error fetching leads by stage and dates", { error });
      throw error;
    }
  }

  async getLeadsByStageAndDatesAndEnterprise(stage: string, startDate: string, endDate: string, enterpriseId: number): Promise<LeadCreateOutDto[]> {
    this.logInfo(`Fetching leads by stage: ${stage}, dates: ${startDate} to ${endDate}, and enterprise: ${enterpriseId}`, {});
    try {
      if (!Object.values(OpportunityStage).includes(stage as OpportunityStage)) {
        throw new InvalidRequestDataException("Invalid Opportunity Stage");
      }
      const startDateTime = await this.validateDate(startDate + "T00:00:00.000Z");
      const endDateTime = await this.validateDate(endDate + "T23:59:59.999Z");
      await this.validateDateRange(startDateTime, endDateTime);
      const retrievedLeads = await this.leadRepo.findLeadsThatTransitionedToStageInPeriodByEnterprise(
        stage, 
        startDateTime,
        endDateTime,
        enterpriseId
      );
      this.logInfo(`Fetched ${retrievedLeads.length} leads for enterprise ${enterpriseId}`, {});
      return retrievedLeads.map(lead => LeadCreateOutDto.toDto(lead));
    }
    catch (error) {
      this.logError("Error fetching leads by stage, dates and enterprise", { error, enterpriseId });
      throw error;
    }
  }

  async validateDateRange(startDate: Date, finalDate: Date){
    if (startDate && !isNaN(startDate.getTime())   
      && finalDate && !isNaN(finalDate.getTime())
    ) {
      if (finalDate <= startDate) {
        throw new InvalidRequestDataException("End Date must be later than Start Date");
      }
    }
  }

  async validateDate(strdate?: string): Promise<Date> {
      this.logInfo("Validating date", { strdate });
      let date = new Date(strdate || "");
      if (strdate && strdate !== "") {
        const dateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
        if (!dateRegex.test(strdate)) {
          this.logError("Date format validation failed", { strdate });
          throw new InvalidRequestDataException(
            `Date must be in YYYY-MM-DDTHH:mm:ss.sssZ format`
          );
        }
        date = new Date(strdate);
        if (isNaN(date.getTime())) {
          this.logError("Date is not a valid date", { strdate });
          throw new InvalidRequestDataException("Date is not a valid date");
        }
      }
      this.logInfo("Date validated successfully", { date });
      return date;
  }

  private isValidStageTransition(currentStage: OpportunityStage, newStage: OpportunityStage): boolean {
    if (currentStage === OpportunityStage.Sale || currentStage === OpportunityStage.NoSale) {
      return false;
    }
    if (currentStage === newStage) {
      return false;
    }
    return this.isLaterStage(currentStage, newStage);
  }

  private isLaterStage(currentStage: OpportunityStage, newStage: OpportunityStage): boolean {
    const stageOrder = {
      [OpportunityStage.Preparation]: 1,
      [OpportunityStage.Presentation]: 2,
      [OpportunityStage.Negotiation]: 3,
      [OpportunityStage.Sale]: 4,
      [OpportunityStage.NoSale]: 4
    };

    const currentOrder = stageOrder[currentStage];
    const newOrder = stageOrder[newStage];

    return newOrder > currentOrder;
  }

}