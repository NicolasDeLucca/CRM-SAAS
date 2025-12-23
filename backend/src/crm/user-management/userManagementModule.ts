import { TokenCleanupScheduler } from './scheduler/tokenCleanupScheduler.js';
import { Factory } from './factory/dependencyInjection.js';
import logger from '../../core/audit/logging/logger.js';

let tokenCleanupScheduler: TokenCleanupScheduler | null = null;

export function initializeUserManagementModule(): void {
  logger.info("Initializing user management module");
  tokenCleanupScheduler = new TokenCleanupScheduler(Factory.tokenBlacklistService);
  tokenCleanupScheduler.start();
  logger.info("User management module initialized successfully");
}

export function shutdownUserManagementModule(): void {
  logger.info("Shutting down user management module");
  if (tokenCleanupScheduler) {
    tokenCleanupScheduler.stop();
    tokenCleanupScheduler = null;
  }
  logger.info("User management module shut down");
}