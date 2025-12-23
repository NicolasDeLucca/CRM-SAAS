import crypto from 'crypto';
import bcrypt from 'bcrypt';

import { ApiKeyCreateRequest, ApiKeyResponse, ApiKeyCreateResponse } from "../../models/api-key-models.js";
import { User } from "../../domain/user.js";
import { ApiKey } from "../../domain/apiKey.js";
import { IApiKeyService } from "../interfaces/iApiKeyService.js";
import { IApiKeyRepository } from "../../repositories/interfaces/iApiKeyRepository.js";
import { IUserRepository } from "../../repositories/interfaces/iUserRepository.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { ForbiddenException, InvalidRequestDataException, ResourceNotFoundException } from "../../../../core/audit/exceptions/exception.js";
import { Role } from "../../domain/role.js";

export class ApiKeyService extends LoggerService implements IApiKeyService {
  private readonly SALT_ROUNDS = 12;

  constructor(
    private apiKeyRepo: IApiKeyRepository,
    private userRepo: IUserRepository
  ) {
    super("ApiKeyService");
  }

  async createApiKey(userId: number, request: ApiKeyCreateRequest): Promise<ApiKeyCreateResponse> {
    this.logInfo("Creating API key", { userId, name: request.name });
    try {
      const user = await this.userRepo.findById(userId);
      if (!user) {
        throw new ResourceNotFoundException("User not found");
      }
      if (!request.name) {
        throw new InvalidRequestDataException("API key name is required");
      }
      const hasMemberRole = user.roles.some((role) => role.name === "member");
      if (!hasMemberRole) {
        throw new ForbiddenException("Only member users can create API keys");
      }
      const apiKey = crypto.randomBytes(32).toString('hex');
      const keyHash = await bcrypt.hash(apiKey, this.SALT_ROUNDS);
      const apiKeyEntity = new ApiKey(
        null,
        request.name,
        keyHash,
        true,
        userId
      );
      const createdApiKey = await this.apiKeyRepo.create(apiKeyEntity);
      this.logInfo("API key created successfully", { id: createdApiKey.id, userId });
      return {
        id: createdApiKey.id!,
        name: createdApiKey.name,
        createdAt: createdApiKey.createdAt!,
        isActive: createdApiKey.isActive,
        key: apiKey
      };
    } 
    catch (error) {
      this.logError("Error creating API key", { error, userId });
      throw error;
    }
  }

  async getUserApiKeys(userId: number): Promise<ApiKeyResponse[]> {
    this.logInfo("Fetching user API keys", { userId });
    try {
      const apiKeys = await this.apiKeyRepo.findByUserId(userId);
      if (apiKeys.length === 0) {
        this.logWarn(`No API keys found for user ${userId}`, { userId });
      } else {
        this.logInfo(`Fetched ${apiKeys.length} API keys for user ${userId}`, { userId });
      }
      return apiKeys.map(apiKey => ({
        id: apiKey.id!,
        name: apiKey.name,
        createdAt: apiKey.createdAt!,
        isActive: apiKey.isActive
      }));
    } 
    catch (error) {
      this.logError("Error fetching user API keys", { error, userId });
      throw error;
    }
  }

  async deleteApiKey(userId: number, apiKeyId: number): Promise<void> {
    this.logInfo("Deleting API key", { userId, apiKeyId });
    try {
      if (!userId || !apiKeyId || isNaN(userId) || isNaN(apiKeyId) || 
          !Number.isInteger(userId) || !Number.isInteger(apiKeyId) || 
          userId <= 0 || apiKeyId <= 0) {
        throw new InvalidRequestDataException("Invalid user ID or API key ID provided");
      }
      const apiKey = await this.apiKeyRepo.findById(apiKeyId);
      if (!apiKey) {
        throw new ResourceNotFoundException("API key not found");
      }
      if (apiKey.userId !== userId) {
        throw new ForbiddenException("You can only delete your own API keys");
      }
      await this.apiKeyRepo.deleteById(apiKeyId);
      this.logInfo("API key deleted successfully", { apiKeyId, userId });
    } 
    catch (error) {
      this.logError("Error deleting API key", { error, userId, apiKeyId });
      throw error;
    }
  }

  async validateApiKey(apiKey: string): Promise<User | null> {
    this.logInfo("Validating API Key", { apiKey });
    try {
      const allActiveApiKeys = await this.apiKeyRepo.findAllActive();
      this.logInfo("Fetched active API keys", { count: allActiveApiKeys?.length || 0 });

      for (const dbApiKey of allActiveApiKeys) {
        const isMatch = await bcrypt.compare(apiKey, dbApiKey.keyHash);
        this.logInfo("Comparing API Key with hash", { keyId: dbApiKey.id, isMatch });

        if (isMatch) {
          const userWithEnterprise = await this.apiKeyRepo.findUserByKeyHash(dbApiKey.keyHash);
          this.logInfo("User with enterprise found", { userId: userWithEnterprise?.id });
          return userWithEnterprise as User;
        }
      }

      this.logInfo("No matching API key found");
      return null;
    } catch (error) {
      this.logError("Error validating API key", { error });
      return null;
    }
  }
}