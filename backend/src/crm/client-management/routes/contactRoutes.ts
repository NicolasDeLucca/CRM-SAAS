import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js";
import { validateIdParam } from "../../../core/audit/exceptions/errorMiddleware.js";
import { Factory as AuthFactory } from "../../user-management/factory/dependencyInjection.js";
import { AuthMiddleware } from "../../user-management/auth/authMiddleware.js";

const router = Router();

const authMiddleware = new AuthMiddleware(AuthFactory.authService, AuthFactory.apiKeyService);

router.post("/", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member"]),
  authMiddleware.requireEnterprise,
  (req, res) => Factory.contactController.create(req, res)
);

router.get("/account/:accountId", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member"]),
  authMiddleware.requireEnterprise,
  validateIdParam('accountId'), 
  (req, res) => Factory.contactController.listByAccount(req, res)
);

router.get("/:id", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member"]),
  authMiddleware.requireEnterprise,
  validateIdParam('id'), 
  (req, res) => Factory.contactController.getById(req, res)
);

router.put("/:id", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member"]),
  authMiddleware.requireEnterprise,
  validateIdParam('id'), 
  (req, res) => Factory.contactController.update(req, res)
);

router.delete("/:id", 
  authMiddleware.authenticateJWT, 
  authMiddleware.requireRole(["member"]),
  authMiddleware.requireEnterprise,
  validateIdParam('id'), 
  (req, res) => Factory.contactController.delete(req, res)
);

export default router;