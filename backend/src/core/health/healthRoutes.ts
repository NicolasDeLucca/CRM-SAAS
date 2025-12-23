import { Router } from "express";
import { Factory } from "./factory/dependencyInjection.js";

const router = Router();

router.get("/", (req, res) => Factory.healthController.checkHealth(req, res));

export default router;
