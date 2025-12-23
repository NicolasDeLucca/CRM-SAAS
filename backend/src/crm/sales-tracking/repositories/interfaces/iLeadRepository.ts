import { StageChange } from "../../domain/stage_change.js";
import { Lead } from "../../domain/lead.js";
import { TopAccount, StageChangeRecord } from "../../services/interfaces/iAnalyticsService.js";

export interface ILeadRepository {
  create(leadToCreate: Lead): Promise<Lead>;
  findById(id: number): Promise<Lead | null>;
  findAll(): Promise<Lead[]>;
  findAllPaginated(offset: number, limit: number): Promise<Lead[]>;
  countAll(): Promise<number>;
  findByEnterprise(enterpriseId: number): Promise<Lead[]>;
  findByEnterprisePaginated(enterpriseId: number, offset: number, limit: number): Promise<Lead[]>;
  countByEnterprise(enterpriseId: number): Promise<number>;
  update(id: number, leadUpdate: Lead): Promise<Lead>;
  updateLeadStage(leadStageToUpdate: StageChange): Promise<StageChange>;
  updateLeadsByAccountId(accountId: number, stage: string): Promise<void>;
  findLeadsThatTransitionedToStageInPeriod(stage: string, startDate: Date, endDate: Date): Promise<Lead[]>;
  findLeadsThatTransitionedToStageInPeriodByEnterprise(stage: string, startDate: Date, endDate: Date, enterpriseId: number): Promise<Lead[]>;
  getTopAccountsBySales(enterpriseId: number, limit: number): Promise<TopAccount[]>;
  getStageChangesByPeriod(enterpriseId: number, stage: string, fromDate: Date, toDate: Date): Promise<StageChangeRecord[]>;
}