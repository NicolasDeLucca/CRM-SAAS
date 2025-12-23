import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { validateIdParam } from "../../../core/audit/exceptions/errorMiddleware.js";

const router = Router();

router.use(Factory.authMiddleware.logTokenInfo);
router.use(Factory.authMiddleware.authenticateJWT);
router.use(Factory.authMiddleware.requireRole(["member"]));

router.post("/", (req, res) => Factory.apiKeyController.createApiKey(req, res));
router.get("/", (req, res) => Factory.apiKeyController.getUserApiKeys(req, res));
router.delete("/:id", validateIdParam('id'), (req, res) => Factory.apiKeyController.deleteApiKey(req, res));

export default router;