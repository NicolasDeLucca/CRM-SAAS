import { ITokenBlacklistService } from '../services/interfaces/iTokenBlacklistService.js';
import { LoggerService } from '../../../core/audit/logging/loggerService.js';

export class TokenCleanupScheduler extends LoggerService {
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(private tokenBlacklistService: ITokenBlacklistService) {
    super("TokenCleanupScheduler");
  }

  start(): void {
    this.logInfo("Starting token cleanup scheduler");
    this.performCleanup();
    this.cleanupInterval = setInterval(() => {
      this.performCleanup();
    }, 3600000);
    this.logInfo("Token cleanup scheduler started - running every hour");
  }

  stop(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      this.logInfo("Token cleanup scheduler stopped");
    }
  }

  private async performCleanup(): Promise<void> {
    try {
      this.logInfo("Starting automatic token cleanup");
      const deletedCount = await this.tokenBlacklistService.cleanExpiredTokens();
      this.logInfo("Automatic token cleanup completed", { deletedTokens: deletedCount });
    } 
    catch (error) {
      this.logError("Error during automatic token cleanup", { error });
    }
  }
}