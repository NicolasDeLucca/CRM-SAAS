import { Request } from "express";
import { InvalidRequestDataException } from "../../../core/audit/exceptions/exception.js";

export class AuthorizationHelper {
  
  static isSaasAdmin(req: Request): boolean {
    return req.user?.role === "saas_admin";
  }

  static canAccessEnterprise(req: Request, targetEnterpriseId?: number): boolean {
    if (this.isSaasAdmin(req)) {
      return true;
    }

    const userEnterpriseId = req.user?.enterpriseId;
    if (!userEnterpriseId) {
      return false;
    }

    if (!targetEnterpriseId) {
      return true;
    }

    return userEnterpriseId === targetEnterpriseId;
  }

  static getEnterpriseFilter(req: Request): number | null {
    if (this.isSaasAdmin(req)) {
      return null;
    }
    return req.user?.enterpriseId || null;
  }

  static canAccessResource(req: Request, resourceEnterpriseId: number): boolean {
    if (this.isSaasAdmin(req)) {
      return true;
    }

    const userEnterpriseId = req.user?.enterpriseId;
    return userEnterpriseId === resourceEnterpriseId;
  }

  static requireUserEnterprise(req: Request): number {
    if (this.isSaasAdmin(req)) {
      throw new InvalidRequestDataException("SAAS admin doesn't belong to a specific enterprise");
    }

    const userEnterpriseId = req.user?.enterpriseId;
    if (!userEnterpriseId) {
      throw new InvalidRequestDataException("User must belong to an enterprise");
    }

    return userEnterpriseId;
  }
}