import { ITokenBlacklistRepository } from '../interfaces/iTokenBlacklistRepository.js';
import prisma from '../../../../core/orm/prisma/prisma.js';

export class TokenBlacklistRepository implements ITokenBlacklistRepository {

  async addToken(token: string, expiresAt: Date): Promise<void> {
    await prisma.invalidatedToken.create({
      data: {
        token,
        expiresAt
      }
    });
  }

  async findTokenByValue(token: string): Promise<{ token: string; expiresAt: Date } | null> {
    const result = await prisma.invalidatedToken.findUnique({
      where: { token },
      select: {
        token: true,
        expiresAt: true
      }
    });
    return result;
  }

  async deleteToken(token: string): Promise<void> {
    await prisma.invalidatedToken.delete({
      where: { token }
    });
  }

  async deleteExpiredTokens(beforeDate: Date): Promise<number> {
    const result = await prisma.invalidatedToken.deleteMany({
      where: {
        expiresAt: {
          lte: beforeDate
        }
      }
    });
    return result.count;
  }
}