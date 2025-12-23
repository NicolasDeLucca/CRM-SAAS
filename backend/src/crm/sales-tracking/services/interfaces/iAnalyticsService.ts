export interface TopAccount {
  id: number;
  name: string;
  totalSales: number;
  salesCount: number;
}

export interface StageChangeRecord {
  id: number;
  leadId: number;
  leadDescription: string;
  accountName: string;
  fromStage: string | null;
  toStage: string;
  description: string;
  changedBy: string;
  changedAt: Date;
}

export interface IAnalyticsService {
  getTopAccountsBySales(enterpriseId: number, limit?: number): Promise<TopAccount[]>;
  getStageChanges(
    enterpriseId: number, 
    stage: string, 
    fromDate: Date, 
    toDate: Date
  ): Promise<StageChangeRecord[]>;
}