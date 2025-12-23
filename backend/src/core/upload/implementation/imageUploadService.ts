import sharp from 'sharp';
import { LoggerService } from '../../audit/logging/loggerService.js';
import { InvalidRequestDataException } from '../../audit/exceptions/exception.js';
import { IImageUploadService, UploadedFile } from '../interfaces/iImageUploadService.js';
import { IEnterpriseRepository } from '../../../crm/client-management/repositories/interfaces/iEnterpriseRepository.js';
import { S3Service, S3UploadResult } from './s3Service.js';

export class ImageUploadService extends LoggerService implements IImageUploadService {
  private maxFileSize: number;
  private allowedMimeTypes: string[];
  private enterpriseRepository: IEnterpriseRepository;
  private s3Service: S3Service;

  constructor(enterpriseRepository: IEnterpriseRepository) {
    super("ImageUploadService");
    this.enterpriseRepository = enterpriseRepository;
    this.maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '5242880'); // 5MB default
    this.allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    
    this.s3Service = new S3Service();
  }

  validateImageFile(file: Express.Multer.File): void {
    if (!file) {
      throw new InvalidRequestDataException("No file provided");
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new InvalidRequestDataException(
        `Invalid file type. Allowed types: ${this.allowedMimeTypes.join(', ')}`
      );
    }

    if (file.size > this.maxFileSize) {
      throw new InvalidRequestDataException(
        `File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`
      );
    }
  }

  private async isEnterpriseIdValidForUser(enterpriseId: number, userId: number): Promise<boolean> {
    const authenticatedUserEnterpriseIds = await this.getAuthenticatedUserEnterpriseIds(userId);

    return authenticatedUserEnterpriseIds.includes(enterpriseId);
  }

  private async getAuthenticatedUserEnterpriseIds(userId: number): Promise<number[]> {
    const enterpriseIds = await this.enterpriseRepository.getEnterpriseIdsByUserId(userId);

    return enterpriseIds;
  }

  async uploadLogo(file: Express.Multer.File, enterpriseId: number, userId: number): Promise<UploadedFile> {
    this.logInfo("Uploading logo", { 
      originalName: file.originalname, 
      size: file.size, 
      enterpriseId,
      userId
    });

    try {
      this.validateImageFile(file);

      if (!(await this.isEnterpriseIdValidForUser(enterpriseId, userId))) {
        throw new Error("Invalid enterpriseId for the authenticated user");
      }

      // Procesar la imagen con Sharp
      const processedImageBuffer = await sharp(file.buffer)
        .resize(400, 400, { 
          fit: 'inside', 
          withoutEnlargement: true 
        })
        .jpeg({ 
          quality: 90,
          progressive: true 
        })
        .toBuffer();

      // Subir a S3
      const prefix = `enterprises/${enterpriseId}/logos/`;
      const processedFileName = file.originalname.replace(/\.[^/.]+$/, '') + '.jpg';
      const s3Result: S3UploadResult = await this.s3Service.uploadBuffer(
        processedImageBuffer,
        processedFileName,
        'image/jpeg',
        prefix
      );

      const processedFile: UploadedFile = {
        originalName: file.originalname,
        fileName: s3Result.key.split('/').pop() || s3Result.key,
        path: s3Result.key, // En S3, path es la key
        size: processedImageBuffer.length,
        mimeType: 'image/jpeg',
        url: s3Result.url
      };

      this.logInfo("Logo uploaded successfully", { 
        key: s3Result.key,
        processedSize: processedFile.size 
      });

      return processedFile;
    } catch (error) {
      this.logError("Error uploading logo", { error, enterpriseId });
      throw error;
    }
  }

  async deleteLogo(logoUrl: string): Promise<void> {
    this.logInfo("Deleting logo", { logoUrl });

    try {
      // Extraer la key de S3 desde la URL
      const key = this.s3Service.extractKeyFromUrl(logoUrl);
      
      if (!key) {
        this.logWarn("Could not extract S3 key from URL", { logoUrl });
        return;
      }

      // Verificar si el archivo existe antes de intentar eliminarlo
      const exists = await this.s3Service.fileExists(key);
      if (exists) {
        await this.s3Service.deleteObject(key);
        this.logInfo("Logo deleted successfully", { key });
      } else {
        this.logWarn("Logo file not found in S3", { key });
      }
    } catch (error) {
      this.logError("Error deleting logo", { error, logoUrl });
      throw error;
    }
  }

  getLogoUrl(key: string): string {
    return this.s3Service.getPublicUrl(key);
  }
}