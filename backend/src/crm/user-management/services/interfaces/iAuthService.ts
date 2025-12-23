import { LoginRequest, LoginResponse } from "../../models/user-models.js";
import { User } from "../../domain/user.js";

export interface IAuthService {
  login(loginRequest: LoginRequest): Promise<LoginResponse>;
  verifyToken(token: string): Promise<User>;
  generateToken(user: User): string;
  hashPassword(password: string): Promise<string>;
  comparePassword(password: string, hashedPassword: string): Promise<boolean>;
  invalidateToken(token: string): Promise<void>;
}