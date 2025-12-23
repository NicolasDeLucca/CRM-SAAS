import { Router } from "express";
import { Factory } from "../factory/dependencyInjection.js";

const router = Router();


router.post("/", 
  Factory.authMiddleware.authenticateJWT,
  Factory.authMiddleware.logTokenInfo,
  Factory.authMiddleware.requireRole(['saas_admin']),
  (req, res) => Factory.invitationController.inviteUsers(req, res)
);

router.get("/",
  Factory.authMiddleware.authenticateJWT,
  Factory.authMiddleware.logTokenInfo,
  Factory.authMiddleware.requireRole(['saas_admin']),
  (req, res) => Factory.invitationController.getActiveInvitations(req, res)
);

router.post("/accept",
  (req, res) => Factory.invitationController.acceptInvitation(req, res)
);

router.get("/accept-invitation", 
  (req, res) => Factory.invitationController.acceptInvitationAutoLogin(req, res)
);

export default router;