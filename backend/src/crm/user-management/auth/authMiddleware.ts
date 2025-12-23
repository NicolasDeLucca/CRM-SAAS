import { Request, Response, NextFunction } from "express";
import { IAuthService } from "../services/interfaces/iAuthService.js";
import { IApiKeyService } from "../services/interfaces/iApiKeyService.js";
import { UnauthorizedException, ForbiddenException } from "../../../core/audit/exceptions/exception.js";

declare global {
  namespace Express { 
    interface Request {
      user?: any;
    }
  }
}

export class AuthMiddleware {
  constructor(
    private authService: IAuthService,
    private apiKeyService: IApiKeyService
  ) {}

  logTokenInfo = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;
    if (token) {
    } else {
      console.warn("No se recibió token en la solicitud.");
    }
    next();
  };

  authenticateJWT = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;
      if (!token) {
        console.warn("No token provided in the request.");
        throw new UnauthorizedException("Access token required");
      }

      console.log("Token received for verification:", token);
      const decodedToken = await this.authService.verifyToken(token);
      if (!decodedToken || !decodedToken.id) {
        console.error("Token verification failed or missing user ID in token.");
        throw new UnauthorizedException("Invalid token");
      }
      req.user = { id: decodedToken.id, roles: decodedToken.roles, enterpriseId: decodedToken.enterpriseId };
      next();
    } catch (error) {
      console.error("Error in authenticateJWT middleware:", error);
      next(error);
    }
  };

  authenticateApiKey = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const apiKey = req.headers['x-api-key'] as string;
      if (!apiKey) {
        throw new UnauthorizedException("API key required");
      }
      const user = await this.apiKeyService.validateApiKey(apiKey);
      if (!user) {
        throw new UnauthorizedException("Invalid API key");
      }
      req.user = user;
      next();
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException("Invalid API key");
    }
  };

  requireRole = (allowedRoles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
      const user = req.user;
      if (!user) {
        throw new UnauthorizedException("Authentication required");
      }
      if (!Array.isArray(user.roles)) {
        console.error("User roles are not properly defined. Roles:", user.roles);
        throw new UnauthorizedException("User roles are not properly defined");
      }
      const userRoles = user.roles.map((role: { name: string }) => role.name);
      if (!allowedRoles.some(role => userRoles.includes(role))) {
        console.warn("User does not have sufficient permissions. Required roles:", allowedRoles, "User roles:", userRoles);
        throw new ForbiddenException("Insufficient permissions");
      }
      next();
    };
  };

  requireEnterprise = (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }
    if (!user.enterpriseId) {
      throw new ForbiddenException("Enterprise membership required");
    }
    next();
  };
}