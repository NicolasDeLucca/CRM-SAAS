import logger from "./logger.js";

export abstract class LoggerService {
  protected logger;

  constructor(serviceName: string) {
    this.logger = logger.child({ service: serviceName });
  }

  protected logInfo(message: string, meta?: object) {
    this.logger.info(message, meta);
  }

  protected logError(message: string, meta?: object) {
    this.logger.error(message, meta);
  }

  protected logWarn(message: string, meta?: object) {
    this.logger.warn(message, meta);
  }
}
