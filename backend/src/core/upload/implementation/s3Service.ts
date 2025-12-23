import { 
  S3Client, 
  PutObjectCommand, 
  DeleteObjectCommand, 
  GetObjectCommand, 
  HeadObjectCommand 
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { LoggerService } from '../../audit/logging/loggerService.js';
import { InvalidRequestDataException } from '../../audit/exceptions/exception.js';
import { Readable } from 'stream';
import { S3_CLIENT, BUCKET_NAME } from '../../../crm/sales-tracking/config.js';

export interface S3UploadResult {
  key: string;
  url: string;
  bucket: string;
  originalName: string;
  size: number;
  mimeType: string;
}

export class S3Service extends LoggerService {
  private s3Client: S3Client;
  private bucketName: string;
  private isLocalStack: boolean;

  constructor() {
    super("S3Service");
    this.s3Client = S3_CLIENT;
    this.bucketName = BUCKET_NAME;
    this.isLocalStack = process.env.NODE_ENV === 'development' || process.env.APP_ENV === 'docker';
    
    this.logInfo("S3 Service initialized", { 
      environment: this.isLocalStack ? 'development (LocalStack)' : 'production (AWS)',
      bucket: this.bucketName 
    });
  }

  /**
   * Genera una clave única para el archivo en S3
   */
  private generateS3Key(originalFileName: string, prefix: string = ''): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = originalFileName.split('.').pop();
    const baseName = originalFileName.split('.').slice(0, -1).join('.');
    const sanitizedBaseName = baseName.replace(/[^a-zA-Z0-9\-_]/g, '_');
    
    return `${prefix}${timestamp}_${random}_${sanitizedBaseName}.${extension}`;
  }

  /**
   * Sube un buffer a S3
   */
  async uploadBuffer(
    buffer: Buffer,
    originalFileName: string,
    mimeType: string,
    prefix: string = 'documents/'
  ): Promise<S3UploadResult> {
    this.logInfo("Uploading file to S3", { 
      originalFileName, 
      size: buffer.length, 
      mimeType,
      prefix 
    });

    try {
      const key = this.generateS3Key(originalFileName, prefix);

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        Metadata: {
          originalName: originalFileName,
          uploadDate: new Date().toISOString()
        }
      });

      await this.s3Client.send(command);

      const url = this.getPublicUrl(key);

      const result: S3UploadResult = {
        key,
        url,
        bucket: this.bucketName,
        originalName: originalFileName,
        size: buffer.length,
        mimeType
      };

      this.logInfo("File uploaded successfully to S3", { 
        key, 
        size: result.size,
        url 
      });

      return result;
    } catch (error) {
      this.logError("Error uploading file to S3", { error, originalFileName });
      throw new InvalidRequestDataException(`Error uploading file: ${error}`);
    }
  }

  /**
   * Sube un archivo Express.Multer.File a S3
   */
  async uploadFile(
    file: Express.Multer.File,
    prefix: string = 'documents/'
  ): Promise<S3UploadResult> {
    return this.uploadBuffer(file.buffer, file.originalname, file.mimetype, prefix);
  }

  /**
   * Elimina un archivo de S3
   */
  async deleteObject(key: string): Promise<void> {
    this.logInfo("Deleting file from S3", { key });

    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key
      });

      await this.s3Client.send(command);
      this.logInfo("File deleted successfully from S3", { key });
    } catch (error) {
      this.logError("Error deleting file from S3", { error, key });
      throw error;
    }
  }

  /**
   * Genera una URL firmada para acceso temporal al archivo
   */
  async getSignedDownloadUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key
      });

      const signedUrl = await getSignedUrl(this.s3Client, command, { 
        expiresIn 
      });

      this.logInfo("Generated signed URL", { key, expiresIn });
      return signedUrl;
    } catch (error) {
      this.logError("Error generating signed URL", { error, key });
      throw error;
    }
  }

  /**
   * Obtiene la URL pública del archivo (para ambientes que lo permitan)
   */
  getPublicUrl(key: string): string {
    if (this.isLocalStack) {
      const localStackPort = process.env.EXTERNAL_LOCALSTACK_PORT || '4566';
      return `http://localhost:${localStackPort}/${this.bucketName}/${key}`;
    } else {
      // En producción, usar CloudFront si está configurado
      const cloudFrontUri = process.env.CLOUDFRONT_URI;
      if (cloudFrontUri) {
        return `${cloudFrontUri}/${key}`;
      }
      // Fallback a URL directa de S3
      const region = process.env.AWS_REGION || 'us-east-1';
      return `https://${this.bucketName}.s3.${region}.amazonaws.com/${key}`;
    }
  }

  /**
   * Verifica si un archivo existe en S3
   */
  async fileExists(key: string): Promise<boolean> {
    try {
      await this.s3Client.send(new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key
      }));
      return true;
    } catch (error: any) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Extrae la clave S3 de una URL
   */
  extractKeyFromUrl(url: string): string | null {
    try {
      if (this.isLocalStack) {
        // Para LocalStack: http://localhost:4566/bucket-name/key
        const urlObj = new URL(url);
        const pathParts = urlObj.pathname.split('/');
        if (pathParts.length >= 3 && pathParts[1] === this.bucketName) {
          return pathParts.slice(2).join('/');
        }
      } else {
        // Para CloudFront: https://cloudfront-domain/key
        if (process.env.CLOUDFRONT_URI && url.startsWith(process.env.CLOUDFRONT_URI)) {
          return url.replace(`${process.env.CLOUDFRONT_URI}/`, '');
        }
        // Para S3 directo: https://bucket.s3.region.amazonaws.com/key
        const urlObj = new URL(url);
        if (urlObj.hostname.includes(this.bucketName)) {
          return urlObj.pathname.substring(1); // Remove leading slash
        }
      }
      return null;
    } catch (error) {
      this.logWarn("Could not extract key from URL", { url });
      return null;
    }
  }

  /**
   * Aplica tags a un objeto para gestión de lifecycle
   */
  async tagObjectForLifecycle(key: string, tags: Record<string, string>): Promise<void> {
    try {
      const { PutObjectTaggingCommand } = await import('@aws-sdk/client-s3');
      
      const tagSet = Object.entries(tags).map(([Key, Value]) => ({ Key, Value }));
      
      const command = new PutObjectTaggingCommand({
        Bucket: this.bucketName,
        Key: key,
        Tagging: {
          TagSet: tagSet
        }
      });

      await this.s3Client.send(command);
      this.logInfo("Object tagged successfully", { key, tags });
    } catch (error) {
      this.logError("Error tagging object", { error, key, tags });
      throw error;
    }
  }

  /**
   * Mueve un objeto a una carpeta de archivo
   */
  async archiveObject(sourceKey: string, archivePrefix: string = 'archived/'): Promise<string> {
    try {
      const { CopyObjectCommand } = await import('@aws-sdk/client-s3');
      
      const timestamp = new Date().toISOString().split('T')[0];
      const fileName = sourceKey.split('/').pop();
      const destinationKey = `${archivePrefix}${timestamp}/${fileName}`;

      // Copiar el objeto a la nueva ubicación
      const copyCommand = new CopyObjectCommand({
        Bucket: this.bucketName,
        CopySource: `${this.bucketName}/${sourceKey}`,
        Key: destinationKey,
        MetadataDirective: 'COPY',
        TaggingDirective: 'COPY'
      });

      await this.s3Client.send(copyCommand);

      // Eliminar el objeto original
      await this.deleteObject(sourceKey);

      this.logInfo("Object archived successfully", { sourceKey, destinationKey });
      return destinationKey;
    } catch (error) {
      this.logError("Error archiving object", { error, sourceKey });
      throw error;
    }
  }

  /**
   * Lista objetos por storage class para monitoreo de lifecycle
   */
  async getObjectsByStorageClass(): Promise<Record<string, number>> {
    try {
      const { ListObjectsV2Command } = await import('@aws-sdk/client-s3');
      
      let continuationToken: string | undefined;
      const storageClassCounts: Record<string, number> = {};

      do {
        const command = new ListObjectsV2Command({
          Bucket: this.bucketName,
          ContinuationToken: continuationToken,
          MaxKeys: 1000
        });

        const response = await this.s3Client.send(command);
        
        if (response.Contents) {
          for (const object of response.Contents) {
            const storageClass = object.StorageClass || 'STANDARD';
            storageClassCounts[storageClass] = (storageClassCounts[storageClass] || 0) + 1;
          }
        }

        continuationToken = response.NextContinuationToken;
      } while (continuationToken);

      this.logInfo("Storage class distribution retrieved", { storageClassCounts });
      return storageClassCounts;
    } catch (error) {
      this.logError("Error getting storage class distribution", { error });
      throw error;
    }
  }

  /**
   * Obtiene un stream del objeto desde S3
   */
  async getObjectStream(key: string): Promise<Readable> {
    try {
      this.logInfo("Getting object stream", { key, bucket: this.bucketName });
      
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key
      });

      const response = await this.s3Client.send(command);
      
      if (!response.Body) {
        throw new Error('No body in S3 response');
      }

      // response.Body puede ser diferentes tipos, pero debería ser un Readable stream
      const stream = response.Body as Readable;
      
      this.logInfo("Object stream retrieved successfully", { key });
      return stream;
    } catch (error) {
      this.logError("Error getting object stream", { error, key });
      throw error;
    }
  }
}