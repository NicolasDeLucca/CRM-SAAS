import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import { LoginRequest, LoginResponse, UserRetrievalDto } from "../../models/user-models.js";
import { User } from "../../domain/user.js";
import { IAuthService } from "../interfaces/iAuthService.js";
import { IUserRepository } from "../../repositories/interfaces/iUserRepository.js";
import { ITokenBlacklistService } from "../interfaces/iTokenBlacklistService.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { InvalidRequestDataException, UnauthorizedException } from "../../../../core/audit/exceptions/exception.js";
import { Role } from "../../domain/role.js";

export class AuthService extends LoggerService implements IAuthService {
  private readonly JWT_SECRET: string;
  private readonly JWT_EXPIRES_IN: string;
  private readonly SALT_ROUNDS = 12;

  constructor(
    private userRepo: IUserRepository,
    private tokenBlacklistService: ITokenBlacklistService
  ) {
    super("AuthService");
    this.JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev';
    this.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
  }

  async login(loginRequest: LoginRequest): Promise<LoginResponse> {
    this.logInfo("Attempting user login", { email: loginRequest.email });
    try {
      const user = await this.userRepo.findByEmail(loginRequest.email);
      if (!user) {
        throw new UnauthorizedException("Invalid credentials");
      }
      if (!loginRequest.email || !loginRequest.password) {
        throw new InvalidRequestDataException("Email and password are required");
      }
      const isPasswordValid = await this.comparePassword(loginRequest.password, user.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException("Invalid credentials");
      }
      if (!Array.isArray(user.roles)) {
        throw new InvalidRequestDataException("User roles are not properly defined");
      }
      const token = this.generateToken(user);
      const redirectTo = this.getRedirectUrl(user.roles);
      this.logInfo("User logged in successfully", { userId: user.id, roles: user.roles });
      return new LoginResponse(
        token,
        UserRetrievalDto.toDto(user),
        new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 horas desde ahora
      );
    } 
    catch (error) {
      this.logError("Error during login", { error, email: loginRequest.email });
      throw error;
    }
  }
  
  async invalidateToken(token: string): Promise<void> {
    this.logInfo("Invalidating token");
    try {
      if (!token) {
        throw new UnauthorizedException("No token provided");
      }
      const expiresAt = this.extractExpirationFromToken(token, this.JWT_SECRET);
      await this.tokenBlacklistService.addToken(token, expiresAt);
      this.logInfo("Token invalidated successfully");
    } 
    catch (error) {
      this.logError("Error invalidating token", { error });
      throw error;
    }
  }

  async verifyToken(token: string): Promise<User> {
    try {
      if (!token) {
        throw new UnauthorizedException("No token provided");
      }
      const isInvalidated = await this.tokenBlacklistService.isTokenInvalidated(token);
      if (isInvalidated) {
        this.logError("Token is blacklisted");
        throw new UnauthorizedException("Invalid token");
      }
      const decoded = jwt.verify(token, this.JWT_SECRET) as any;
      const user = await this.userRepo.findById(decoded.userId);
      if (!user) {
        throw new UnauthorizedException("Invalid token");
      }
      return user;
    } 
    catch (error) {
      this.logError("Invalid token", { error });
      throw error;
    }
  }

  generateToken(user: User): string {
    const payload = {
      userId: user.id,
      email: user.email,
      roles: user.roles.map(role => ({ id: role.id, name: role.name })),
      enterpriseId: user.enterpriseId
    };
    return jwt.sign(payload, this.JWT_SECRET, { expiresIn: this.JWT_EXPIRES_IN } as jwt.SignOptions);
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  private getRedirectUrl(roles: Role[]): string {
    const roleNames = roles.map(role => role.name);
    if (roleNames.includes("SAAS_ADMIN")) {
      return '/admin/dashboard';
    }
    if (roleNames.includes("MEMBER")) {
      return '/dashboard';
    }
    return '/dashboard';
  }

  private extractExpirationFromToken(token: string, jwtSecret: string): Date {
    try {
      const decoded = jwt.verify(token, jwtSecret) as any;
      return new Date(decoded.exp * 1000);
    } catch (error) {
      return new Date(Date.now() + 60 * 60 * 1000);
    }
  }
}