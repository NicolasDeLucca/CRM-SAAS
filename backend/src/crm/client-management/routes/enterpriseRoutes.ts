import { Router, Request, Response, NextFunction } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js";
import { uploadLogo, handleUploadError } from "../../../core/upload/middleware/uploadMiddleware.js";
import { AuthorizationHelper } from "../../../crm/user-management/auth/authorizationHelper.js";
import { AuthMiddleware } from "../../user-management/auth/authMiddleware.js";
import { EnterpriseMiddleware } from "../middleware/enterpriseMiddleware.js";


const router = Router();
const authMiddleware = new AuthMiddleware(UserFactory.authService, UserFactory.apiKeyService);

router.get("/", 
    authMiddleware.authenticateJWT,
    //authMiddleware.requireEnterprise,
    authMiddleware.requireRole(["saas_admin"]),
    EnterpriseMiddleware.addEnterpriseContext,
    (req: Request, res: Response) => Factory.enterpriseController.getAllEnterprises(req, res)
);

router.post("/", 
    authMiddleware.authenticateJWT,
    authMiddleware.requireRole(["saas_admin"]),
    uploadLogo, 
    handleUploadError, 
    (req: Request, res: Response) => Factory.enterpriseController.create(req, res)
);

router.put("/:id/logo", uploadLogo, handleUploadError, (req: Request, res: Response) => 
    Factory.enterpriseController.updateLogo(req, res)
);

export default router;
