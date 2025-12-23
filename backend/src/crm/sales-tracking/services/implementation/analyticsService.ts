import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { IAnalyticsService, TopAccount, StageChangeRecord } from "../interfaces/iAnalyticsService.js";
import { ILeadRepository } from "../../repositories/interfaces/iLeadRepository.js";
import { IAccountRepository } from "../../../client-management/repositories/interfaces/iAccountRepository.js";
import { InvalidRequestDataException } from "../../../../core/audit/exceptions/exception.js";

export class AnalyticsService extends LoggerService implements IAnalyticsService {
  constructor(
    private leadRepo: ILeadRepository,
    private accountRepo: IAccountRepository
  ) {
    super("AnalyticsService");
  }

  async getTopAccountsBySales(enterpriseId: number, limit: number = 3): Promise<TopAccount[]> {
    this.logInfo("Getting top accounts by sales", { enterpriseId, limit });
    
    try {
      // Obtener cuentas con más oportunidades convertidas en ventas
      const topAccounts = await this.leadRepo.getTopAccountsBySales(enterpriseId, limit);
      
      this.logInfo("Top accounts retrieved successfully", { count: topAccounts.length });
      return topAccounts;
    } catch (error) {
      this.logError("Error getting top accounts", { error, enterpriseId });
      throw error;
    }
  }

  async getStageChanges(
    enterpriseId: number,
    stage: string,
    fromDate: Date,
    toDate: Date
  ): Promise<StageChangeRecord[]> {
    this.logInfo("Getting stage changes", { enterpriseId, stage, fromDate, toDate });
    
    try {
      // Validar que las fechas sean válidas
      if (fromDate > toDate) {
        throw new InvalidRequestDataException("From date cannot be after to date");
      }

      // Validar que el stage sea válido
      const validStages = ['preparation', 'presentation', 'negotiation', 'sale', 'no_sale'];
      if (!validStages.includes(stage)) {
        throw new InvalidRequestDataException(`Invalid stage: ${stage}. Valid stages are: ${validStages.join(', ')}`);
      }

      const stageChanges = await this.leadRepo.getStageChangesByPeriod(
        enterpriseId,
        stage,
        fromDate,
        toDate
      );
      
      this.logInfo("Stage changes retrieved successfully", { count: stageChanges.length });
      return stageChanges;
    } catch (error) {
      this.logError("Error getting stage changes", { error, enterpriseId, stage });
      throw error;
    }
  }
}