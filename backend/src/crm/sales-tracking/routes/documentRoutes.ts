import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js";
import { validateIdParam } from "../../../core/audit/exceptions/errorMiddleware.js";

const router = Router();

router.use(UserFactory.authMiddleware.logTokenInfo);
router.use(UserFactory.authMiddleware.authenticateJWT);
router.use(UserFactory.authMiddleware.requireRole(["member"]));

router.post("/", (req, res) => Factory.leadController.uploadDocument(req, res));
router.get("/:docId", validateIdParam('docId'), (req, res) => Factory.leadController.getDocUrl(req, res));

export default router;