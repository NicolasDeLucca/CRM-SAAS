import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { validateIdParam } from "../../../core/audit/exceptions/errorMiddleware.js";

const router = Router();

//router.use(Factory.authMiddleware.logTokenInfo);
//router.use(Factory.authMiddleware.authenticateJWT);
//router.use(Factory.authMiddleware.requireRole(["saas_admin"]));

router.get("/", (req, res) => Factory.userController.getAll(req, res));
router.post("/", (req, res) => Factory.userController.create(req, res));
router.get("/:id", validateIdParam('id'), (req, res) => Factory.userController.getById(req, res));
router.get("/email/:email", (req, res) => Factory.userController.getByEmail(req, res));

export default router;