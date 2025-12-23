import { Request, Response } from "express";
import { IEnterpriseService } from "../services/interfaces/iEnterpriseService.js";
import { EnterpriseCreateInDto } from "../models/enterprise-create.js";

export class EnterpriseController {
    constructor(private service: IEnterpriseService) {}

    async create(req: Request, res: Response) {
        const { name, address, website } = req.body;
        const user = (req as any).user;
        
        const logoUrl = req.body.logo || '';
        const enterpriseToCreate = new EnterpriseCreateInDto(name, address, website, logoUrl, user.id);
        const result = await this.service.createEnterpriseWithLogo(enterpriseToCreate, req.file, user.id);
        
        res.status(201).json({
            success: true,
            data: result.enterprise,
            message: result.message
        });
    }

    async updateLogo(req: Request, res: Response) {
        const enterpriseId = parseInt(req.params.id);
        const user = (req as any).user;
        
        const result = await this.service.updateLogoWithAuth(enterpriseId, req.file, user.id, req);
        
        res.json({
            success: true,
            data: result.data,
            message: result.message
        });
    }

    async getAllEnterprises(req: Request, res: Response) {
        const result = await this.service.getAllEnterprisesForUser(req);
        
        res.status(200).json({
            success: true,
            data: result.data,
            message: result.message
        });
    }
}