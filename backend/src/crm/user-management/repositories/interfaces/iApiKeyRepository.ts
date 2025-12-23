import { ApiKey } from "../../domain/apiKey.js";

export interface IApiKeyRepository {
  create(apiKey: ApiKey): Promise<ApiKey>;
  findByUserId(userId: number): Promise<ApiKey[]>;
  findById(id: number): Promise<ApiKey | null>;
  findByKeyHash(keyHash: string): Promise<ApiKey | null>;
  deleteById(id: number): Promise<void>;
  findUserByKeyHash(keyHash: string): Promise<any | null>;
  findAllActive(): Promise<ApiKey[]>;
}