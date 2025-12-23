import { Request, Response, NextFunction } from "express";
import { UnauthorizedException } from "../../../core/audit/exceptions/exception.js";
import { Factory } from "../factory/dependencyInjection.js";

declare global {
  namespace Express { 
    interface Request {
      enterpriseId?: number;
      isEnterpriseScoped?: boolean;
    }
  }
}

export class EnterpriseMiddleware {
  static addEnterpriseContext = (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }

    if (!Array.isArray(user.roles)) {
      throw new UnauthorizedException("User roles are not properly defined");
    }

    const userRoles = user.roles.map((role: any) => role.name);
    const isSaasAdmin = userRoles.includes('saas_admin');
    const isMember = userRoles.includes('member');

    if (isMember && !isSaasAdmin) {
      if (!user.enterpriseId) {
        throw new UnauthorizedException("Enterprise membership required for member users");
      }
      req.enterpriseId = user.enterpriseId;
      req.isEnterpriseScoped = true;
    } else if (isSaasAdmin) {
      req.isEnterpriseScoped = false;
    } else {
      throw new UnauthorizedException("Insufficient permissions");
    }

    next();
  };

  static validateAccountBelongsToEnterprise = async (req: Request, res: Response, next: NextFunction) => {
    const userEnterpriseId = req.enterpriseId;
    const { accountId } = req.body;

    if (!accountId) {
      return res.status(400).json({ error: "Account ID is required." });
    }

    const accountService = Factory.accountService;
    const account = await accountService.getAccountById(accountId);

    if (!account || account.enterpriseId !== userEnterpriseId) {
      return res.status(403).json({ error: "Account does not belong to your enterprise." });
    }

    next();
  };
}