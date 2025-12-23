import { Request, Response } from "express";
import { IApiKeyService } from "../services/interfaces/iApiKeyService.js";
import { ApiKeyCreateRequest } from "../models/api-key-models.js";

export class ApiKeyController {
  constructor(private apiKeyService: IApiKeyService) {}

  async createApiKey(req: Request, res: Response) {
    const userId = (req as any).user?.id;
    const createRequest: ApiKeyCreateRequest = req.body;
    const apiKey = await this.apiKeyService.createApiKey(userId, createRequest);
    res.status(201).json(apiKey);
  }

  async getUserApiKeys(req: Request, res: Response) {
    const userId = (req as any).user?.id;
    const apiKeys = await this.apiKeyService.getUserApiKeys(userId);
    res.json(apiKeys);
  }

  async deleteApiKey(req: Request, res: Response) {
    const userId = (req as any).user?.id;
    const { id } = req.params;
    const apiKeyId = Number(id);
    await this.apiKeyService.deleteApiKey(userId, apiKeyId);
    res.status(204).send();
  }
}