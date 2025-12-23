export interface ITokenBlacklistRepository {
  addToken(token: string, expiresAt: Date): Promise<void>;
  findTokenByValue(token: string): Promise<{ token: string; expiresAt: Date } | null>;
  deleteToken(token: string): Promise<void>;
  deleteExpiredTokens(beforeDate: Date): Promise<number>;
}