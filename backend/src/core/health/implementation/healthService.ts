import prisma from "../../orm/prisma/prisma.js";
import { LoggerService } from "../../audit/logging/loggerService.js";
import { IHealthService, HealthResponse } from "../interfaces/iHealthService.js";

export class HealthService extends LoggerService implements IHealthService {
  constructor() {
    super("HealthService");
  }

  async checkHealth(): Promise<HealthResponse> {
    this.logInfo("Performing health check");
    
    const dbCheck = await this.checkDatabase();
    const checks = {
      database: dbCheck,
      memory: this.checkMemory(),
      uptime: process.uptime(),
    };
    
    this.logInfo("Health check completed", { checks });
    
    return {
      checks,
      timestamp: new Date().toISOString(),
    };
  }

  private async checkDatabase() {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'UP' };
    } catch (error) {
      this.logError("Database health check failed", { error });
      return { status: 'DOWN' };
    }
  }

  private checkMemory() {
    const { heapUsed, heapTotal } = process.memoryUsage();
    return { heapUsed, heapTotal };
  }
}