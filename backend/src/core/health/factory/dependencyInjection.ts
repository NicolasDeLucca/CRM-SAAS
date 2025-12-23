import { IHealthService } from "../interfaces/iHealthService.js";
import { HealthService } from "../implementation/healthService.js";
import { HealthController } from "../healthController.js";

const healthService: IHealthService = new HealthService();
const healthController = new HealthController(healthService);

export const Factory = {
  healthService,
  healthController
};