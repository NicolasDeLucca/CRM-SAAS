import { Router, Request, Response } from "express";
import { Factory } from "../factory/dependencyInjection.js";
import { Factory as UserFactory } from "../../user-management/factory/dependencyInjection.js";
import { validateIdParam, validateLeadStageParam } from "../../../core/audit/exceptions/errorMiddleware.js";
import { uploadDocument, handleUploadError } from "../../../core/upload/middleware/uploadMiddleware.js";
import { EnterpriseMiddleware } from "../../client-management/middleware/enterpriseMiddleware.js";;

const router = Router();

router.use(UserFactory.authMiddleware.logTokenInfo);
router.use(UserFactory.authMiddleware.authenticateJWT);
router.use(UserFactory.authMiddleware.requireRole(["member"]));
router.use(UserFactory.authMiddleware.requireEnterprise);
router.use(EnterpriseMiddleware.addEnterpriseContext);

router.post("/", EnterpriseMiddleware.validateAccountBelongsToEnterprise, (req, res) => Factory.leadController.create(req, res));
router.get("/", (req, res) => Factory.leadController.list(req, res));
router.get("/paginated", (req, res) => Factory.leadController.listPaginated(req, res));
router.put("/stages/:leadId", validateIdParam('leadId'), (req, res) => Factory.leadController.updateStage(req, res));
router.get("/stages/:stage/:startDate/:endDate", validateLeadStageParam, (req, res) => Factory.leadController.listByStageAndDates(req, res));
router.get("/:id/documents", validateIdParam('id'), (req, res) => Factory.leadController.getLeadDocuments(req, res));
router.post("/:id/documents", validateIdParam('id'), uploadDocument, handleUploadError, (req: Request, res: Response) => Factory.leadController.uploadDocument(req, res));
router.get("/:id/documents/:docId", validateIdParam('id'), (req, res) => Factory.leadController.getDocUrl(req, res));
router.get("/:id", validateIdParam('id'), (req, res) => Factory.leadController.getById(req, res));
router.put("/:id", validateIdParam('id'), (req, res) => Factory.leadController.update(req, res));

export default router;