import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js";

const router = Router();

router.get("/accounts/top", 
  UserFactory.authMiddleware.authenticateApiKey,
  (req, res) => Factory.analyticsController.getTopAccounts(req, res)
);

router.get("/stage-changes",
  UserFactory.authMiddleware.authenticateApiKey,
  (req, res) => Factory.analyticsController.getStageChanges(req, res)
);

export default router;