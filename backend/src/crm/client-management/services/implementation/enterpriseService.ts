import { Request } from "express";
import { InvalidRequestDataException, ResourceNotFoundException } from "../../../../core/audit/exceptions/exception.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { EnterpriseCreateInDto, EnterpriseCreateOutDto } from "../../models/enterprise-create.js";
import { IEnterpriseRepository } from "../../repositories/interfaces/iEnterpriseRepository.js";
import { IEnterpriseService } from "../interfaces/iEnterpriseService.js";
import { IImageUploadService } from "../../../../core/upload/interfaces/iImageUploadService.js";

export class EnterpriseService extends LoggerService implements IEnterpriseService {
    constructor(
        private enterpriseRepo: IEnterpriseRepository,
        private imageUploadService: IImageUploadService
    ) {
        super("EnterpriseService");
    }

    private async createEnterprise(enterpriseToCreate: EnterpriseCreateInDto): Promise<EnterpriseCreateOutDto> {
        this.logInfo("Creating enterprise", { enterpriseToCreate });
        try {
            const existingEnterprise = await this.enterpriseRepo.findByName(enterpriseToCreate.name);
            if (existingEnterprise) {
                throw new InvalidRequestDataException("Enterprise with the same name already exists.");
            }

            if (!enterpriseToCreate.ownerId) {
                throw new InvalidRequestDataException("OwnerId is required to create an enterprise.");
            }

            const enterpriseEntity = enterpriseToCreate.toEntity();
            const createdEnterprise = await this.enterpriseRepo.create(enterpriseEntity);
            this.logInfo("Enterprise created successfully", { id: createdEnterprise.id });
            return EnterpriseCreateOutDto.toDto(createdEnterprise);
        } 
        catch (error) {
            this.logError("Error creating enterprise", { error });
            throw error;
        }
    }

    async getEnterpriseById(id: number): Promise<EnterpriseCreateOutDto> {
        this.logInfo("Fetching enterprise by ID", { id });
        try {
            const retrievedEnterprise = await this.enterpriseRepo.findById(id);
            if (!retrievedEnterprise)
                throw new ResourceNotFoundException("Account not found");
            this.logInfo("Account successfully fetched", { id: retrievedEnterprise.id });  
            return EnterpriseCreateOutDto.toDto(retrievedEnterprise);
        } 
        catch (error) {
            this.logError("Error fetching enterprise by ID", { error, id });
            throw error;
        }
    }

    private async updateEnterpriseLogo(id: number, logoUrl: string): Promise<void> {
        this.logInfo("Updating enterprise logo", { id, logoUrl });
        try {
            const enterprise = await this.enterpriseRepo.findById(id);
            if (!enterprise) {
                throw new ResourceNotFoundException("Enterprise not found");
            }
            
            await this.enterpriseRepo.updateLogo(id, logoUrl);
            this.logInfo("Enterprise logo updated successfully", { id });
        } catch (error) {
            this.logError("Error updating enterprise logo", { error, id });
            throw error;
        }
    }

    private async getAllEnterprises(): Promise<EnterpriseCreateOutDto[]> {
        this.logInfo("Fetching all enterprises");
        try {
            const enterprises = await this.enterpriseRepo.findAll();
            this.logInfo("All enterprises fetched successfully", { count: enterprises.length });
            return enterprises.map(enterprise => EnterpriseCreateOutDto.toDto(enterprise));
        } catch (error) {
            this.logError("Error fetching all enterprises", { error });
            throw error;
        }
    }

    async createEnterpriseWithLogo(
        enterpriseToCreate: EnterpriseCreateInDto, 
        file?: Express.Multer.File, 
        userId?: number
    ): Promise<{ enterprise: EnterpriseCreateOutDto; message: string }> {
        this.logInfo("Creating enterprise with logo", { enterpriseToCreate, hasFile: !!file });
        
        try {
            const enterprise = await this.createEnterprise(enterpriseToCreate);
            
            let message = "Enterprise created successfully";
            
            if (file && enterprise.id) {
                const uploadedFile = await this.imageUploadService.uploadLogo(file, enterprise.id, userId || 0);
                await this.updateEnterpriseLogo(enterprise.id, uploadedFile.url || uploadedFile.path);
                message = "Enterprise created successfully with logo";
            }
            
            return { enterprise, message };
        } catch (error) {
            this.logError("Error creating enterprise with logo", { error });
            throw error;
        }
    }

    async updateLogoWithAuth(
        enterpriseId: number, 
        file?: Express.Multer.File, 
        userId?: number, 
        req?: Request
    ): Promise<{ data: any; message: string }> {
        this.logInfo("Updating enterprise logo with auth", { enterpriseId, hasFile: !!file });
        
        try {
            if (!file) {
                throw new InvalidRequestDataException("No file provided for logo update");
            }

            const enterprise = await this.getEnterpriseById(enterpriseId);
            
            const uploadedFile = await this.imageUploadService.uploadLogo(file, enterpriseId, userId || 0);
            await this.updateEnterpriseLogo(enterpriseId, uploadedFile.url || uploadedFile.path);
            
            return {
                data: { logoUrl: uploadedFile.url || uploadedFile.path },
                message: "Logo updated successfully"
            };
        } catch (error) {
            this.logError("Error updating enterprise logo with auth", { error, enterpriseId });
            throw error;
        }
    }

    async getAllEnterprisesForUser(req: Request): Promise<{ data: EnterpriseCreateOutDto[]; message: string }> {
        this.logInfo("Fetching all enterprises for user");
        
        try {
            const enterprises = await this.getAllEnterprises();
            
            return {
                data: enterprises,
                message: "Enterprises retrieved successfully"
            };
        } catch (error) {
            this.logError("Error fetching enterprises for user", { error });
            throw error;
        }
    }
}