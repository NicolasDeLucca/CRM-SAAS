import { Request, Response } from "express";
import { IHealthService } from "./interfaces/iHealthService.js";

export class HealthController {
  constructor(private service: IHealthService) {}

  async checkHealth(req: Request, res: Response) {
    const health = await this.service.checkHealth();
    const statusCode = health.checks.database.status === 'UP' ? 200 : 503;
    res.status(statusCode).json(health);
  }
}
