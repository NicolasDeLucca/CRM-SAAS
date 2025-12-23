import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js";
import { validateIdParam } from "../../../core/audit/exceptions/errorMiddleware.js";
import { Factory as AuthFactory } from "../../user-management/factory/dependencyInjection.js";
import { AuthMiddleware } from "../../user-management/auth/authMiddleware.js";
import { EnterpriseMiddleware } from "../middleware/enterpriseMiddleware.js";

const router = Router();

const authMiddleware = new AuthMiddleware(AuthFactory.authService, AuthFactory.apiKeyService);

router.post("/", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member"]),
  authMiddleware.requireEnterprise,
  (req, res) => Factory.accountController.create(req, res)
);

router.get("/", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member", "saas_admin"]),
  //authMiddleware.requireEnterprise,
  EnterpriseMiddleware.addEnterpriseContext,
  (req, res) => Factory.accountController.list(req, res)
);

router.get("/paginated", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member", "saas_admin"]),
  //authMiddleware.requireEnterprise,
  EnterpriseMiddleware.addEnterpriseContext,
  (req, res) => Factory.accountController.listPaginated(req, res)
);

router.get("/top", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member", "saas_admin"]),
  //authMiddleware.requireEnterprise,
  EnterpriseMiddleware.addEnterpriseContext,
  (req, res) => Factory.accountController.listTopAccounts(req, res)
);

router.get("/:id", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member", "saas_admin"]),
  //authMiddleware.requireEnterprise,
  EnterpriseMiddleware.addEnterpriseContext,
  validateIdParam('id'), 
  (req, res) => Factory.accountController.getById(req, res)
);

router.put("/:id", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member", "saas_admin"]),
  //authMiddleware.requireEnterprise,
  EnterpriseMiddleware.addEnterpriseContext,
  validateIdParam('id'), 
  (req, res) => Factory.accountController.update(req, res)
);

router.delete("/:id", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member", "saas_admin"]),
  //authMiddleware.requireEnterprise,
  EnterpriseMiddleware.addEnterpriseContext,
  validateIdParam('id'), 
  (req, res) => Factory.accountController.delete(req, res)
);

export default router;
