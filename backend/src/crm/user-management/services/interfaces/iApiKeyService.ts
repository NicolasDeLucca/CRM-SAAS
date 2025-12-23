import { ApiKeyCreateRequest, ApiKeyResponse, ApiKeyCreateResponse } from "../../models/api-key-models.js";
import { User } from "../../domain/user.js";

export interface IApiKeyService {
  createApiKey(userId: number, request: ApiKeyCreateRequest): Promise<ApiKeyCreateResponse>;
  getUserApiKeys(userId: number): Promise<ApiKeyResponse[]>;
  deleteApiKey(userId: number, apiKeyId: number): Promise<void>;
  validateApiKey(apiKey: string): Promise<User | null>;
}