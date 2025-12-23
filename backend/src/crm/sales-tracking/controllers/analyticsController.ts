import { Request, Response } from "express";
import { IAnalyticsService } from "../services/interfaces/iAnalyticsService.js";
import { InvalidRequestDataException, ForbiddenException } from "../../../core/audit/exceptions/exception.js";

export class AnalyticsController {
  constructor(private analyticsService: IAnalyticsService) {}

  async getTopAccounts(req: Request, res: Response): Promise<void> {
    const enterpriseId = (req as any).user?.enterpriseId;
    if (!enterpriseId) {
      throw new ForbiddenException("Enterprise ID not found");
    }

    const topAccounts = await this.analyticsService.getTopAccountsBySales(enterpriseId);
    res.json({
      success: true,
      data: topAccounts,
      message: `Top 3 accounts with most sales for enterprise ${enterpriseId}`,
    });
  }

  async getStageChanges(req: Request, res: Response): Promise<void> {
    const enterpriseId = (req as any).user?.enterpriseId;
    if (!enterpriseId) {
      throw new ForbiddenException("Enterprise ID not found");
    }

    const { stage, from, to } = req.query;

    if (!stage || !from || !to) {
      throw new InvalidRequestDataException("Missing required parameters: stage, from, to");
    }

    const fromDate = new Date(from as string);
    const toDate = new Date(to as string);

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new InvalidRequestDataException("Invalid date format. Use ISO 8601 format (YYYY-MM-DD)");
    }

    const stageChanges = await this.analyticsService.getStageChanges(
      enterpriseId,
      stage as string,
      fromDate,
      toDate
    );

    res.json({
      success: true,
      data: stageChanges,
      filters: { stage, from, to },
      message: `Stage changes for ${stage} between ${from} and ${to}`,
    });
  }
}