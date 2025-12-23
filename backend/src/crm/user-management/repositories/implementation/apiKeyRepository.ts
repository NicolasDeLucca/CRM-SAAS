import { ApiKey } from "../../domain/apiKey.js";
import { IApiKeyRepository } from "../interfaces/iApiKeyRepository.js";
import prisma from "../../../../core/orm/prisma/prisma.js";

export class ApiKeyRepository implements IApiKeyRepository {

  async create(apiKey: ApiKey): Promise<ApiKey> {
    const { id, ...createData } = apiKey;
    const createdApiKey = await prisma.apiKey.create({
      data: createData
    });
    return createdApiKey as ApiKey;
  }

  async findByUserId(userId: number): Promise<ApiKey[]> {
    const apiKeys = await prisma.apiKey.findMany({
      where: { 
        userId: userId,
        isActive: true
      },
      orderBy: { createdAt: 'desc' }
    });
    return apiKeys as ApiKey[];
  }

  async findById(id: number): Promise<ApiKey | null> {
    const apiKey = await prisma.apiKey.findFirst({
      where: { id: id }
    });
    return apiKey as ApiKey | null;
  }

  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    const apiKey = await prisma.apiKey.findFirst({
      where: { 
        keyHash: keyHash,
        isActive: true
      }
    });
    return apiKey as ApiKey | null;
  }

  async deleteById(id: number): Promise<void> {
    await prisma.apiKey.update({
      where: { id: id },
      data: { isActive: false }
    });
  }

  async findUserByKeyHash(keyHash: string): Promise<any | null> {
    const result = await prisma.apiKey.findFirst({
      where: { 
        keyHash: keyHash,
        isActive: true
      },
      include: {
        user: {
          include: {
            enterprise: true
          }
        }
      }
    });
    return result?.user || null;
  }

  async findAllActive(): Promise<ApiKey[]> {
    const apiKeys = await prisma.apiKey.findMany({
      where: { 
        isActive: true
      },
      orderBy: { createdAt: 'desc' }
    });
    return apiKeys as ApiKey[];
  }
}