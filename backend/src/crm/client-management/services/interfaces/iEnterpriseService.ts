import { Request } from "express";
import { EnterpriseCreateInDto, EnterpriseCreateOutDto } from "../../models/enterprise-create.js";

export interface IEnterpriseService {
  // Validation method for other services
  getEnterpriseById(id: number): Promise<EnterpriseCreateOutDto>;
  
  // Integrated methods with business logic
  createEnterpriseWithLogo(enterpriseToCreate: EnterpriseCreateInDto, file?: Express.Multer.File, userId?: number): Promise<{ enterprise: EnterpriseCreateOutDto; message: string }>;
  updateLogoWithAuth(enterpriseId: number, file?: Express.Multer.File, userId?: number, req?: Request): Promise<{ data: any; message: string }>;
  getAllEnterprisesForUser(req: Request): Promise<{ data: EnterpriseCreateOutDto[]; message: string }>;
}
