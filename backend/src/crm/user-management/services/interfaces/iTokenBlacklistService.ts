export interface ITokenBlacklistService {
  addToken(token: string, expiresAt: Date): Promise<void>;
  isTokenInvalidated(token: string): Promise<boolean>;
  cleanExpiredTokens(): Promise<number>;
}