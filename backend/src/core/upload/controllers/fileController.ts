import { Request, Response } from 'express';
import { BaseController } from '../../common/baseController.js';
import { S3Service } from '../implementation/s3Service.js';

export class FileController extends BaseController {
  private s3Service: S3Service;

  constructor() {
    super();
    this.s3Service = new S3Service();
  }

  /**
   * Genera una URL firmada para descargar un archivo
   */
  getFileDownloadUrl = async (req: Request, res: Response): Promise<void> => {
    const { key } = req.params;
    const { expires = '3600' } = req.query;

    console.log("Generating file download URL", { key, expires });

    try {
      const expiresIn = parseInt(expires as string) || 3600;
      const signedUrl = await this.s3Service.getSignedDownloadUrl(key, expiresIn);

      res.json({
        success: true,
        url: signedUrl,
        expiresIn
      });
    } catch (error) {
      console.error("Error generating download URL", { error, key });
      res.status(500).json({
        success: false,
        message: "Error generating download URL"
      });
    }
  };

  /**
   * Redirige a la URL pública del archivo (para desarrollo) o URL firmada (para producción)
   */
  serveFile = async (req: Request, res: Response): Promise<void> => {
    const { key } = req.params;
    const isLocalStack = process.env.NODE_ENV === 'development' || process.env.APP_ENV === 'docker';

    console.log("Serving file", { key, isLocalStack });

    try {
      if (isLocalStack) {
        // En desarrollo, redirigir directamente a LocalStack
        const publicUrl = this.s3Service.getPublicUrl(key);
        res.redirect(publicUrl);
      } else {
        // En producción, usar URL firmada por seguridad
        const signedUrl = await this.s3Service.getSignedDownloadUrl(key, 3600);
        res.redirect(signedUrl);
      }
    } catch (error) {
      console.error("Error serving file", { error, key });
      res.status(404).json({
        success: false,
        message: "File not found"
      });
    }
  };
}