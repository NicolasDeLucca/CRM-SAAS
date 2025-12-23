import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";

const router = Router();

router.use(Factory.authMiddleware.logTokenInfo);

router.post("/login", (req, res) => Factory.authController.login(req, res));
router.post("/logout", (req, res) => Factory.authController.logout(req, res));
router.get("/verify", (req, res) => Factory.authController.verifyToken(req, res));

export default router;