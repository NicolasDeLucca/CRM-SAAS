import { ITokenBlacklistService } from '../interfaces/iTokenBlacklistService.js';
import { ITokenBlacklistRepository } from '../../repositories/interfaces/iTokenBlacklistRepository.js';
import { LoggerService } from '../../../../core/audit/logging/loggerService.js';

export class TokenBlacklistService extends LoggerService implements ITokenBlacklistService {
  constructor(private tokenBlacklistRepository: ITokenBlacklistRepository) {
    super("TokenBlacklistService");
  }

  async addToken(token: string, expiresAt: Date): Promise<void> {
    this.logInfo("Adding token to blacklist", { expiresAt });
    try {
      await this.tokenBlacklistRepository.addToken(token, expiresAt);
      this.logInfo("Token added to blacklist successfully");
    } 
    catch (error) {
      this.logError("Error adding token to blacklist", { error });
      throw error;
    }
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    try {
      const invalidatedToken = await this.tokenBlacklistRepository.findTokenByValue(token);
      if (!invalidatedToken) {
        return false;
      }
      const now = new Date();
      if (invalidatedToken.expiresAt <= now) {
        await this.tokenBlacklistRepository.deleteToken(token);
        return false;
      }
      return true;
    } 
    catch (error) {
      this.logError("Error checking token blacklist status", { error });
      throw error;
    }
  }

  async cleanExpiredTokens(): Promise<number> {
    this.logInfo("Cleaning expired tokens from blacklist");
    try {
      const now = new Date();
      const deletedCount = await this.tokenBlacklistRepository.deleteExpiredTokens(now);
      this.logInfo("Expired tokens cleaned successfully", { deletedCount });
      return deletedCount;
    } 
    catch (error) {
      this.logError("Error cleaning expired tokens", { error });
      throw error;
    }
  }
}