import { Request, Response } from "express";
import { IAuthService } from "../services/interfaces/iAuthService.js";
import { LoginRequest } from "../models/user-models.js";

export class AuthController {
  constructor(private authService: IAuthService) {}

  async login(req: Request, res: Response) {
    const loginRequest = LoginRequest.toDto(req.body);
    const loginResponse = await this.authService.login(loginRequest);
    res.json(loginResponse);
  }

  async logout(req: Request, res: Response) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    await this.authService.invalidateToken(token as string);
    res.json({ message: "Logged out successfully" });
  }

  async verifyToken(req: Request, res: Response) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    const user = await this.authService.verifyToken(token as string);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        roles: user.roles,
        enterpriseId: user.enterpriseId
      }
    });
  }
}