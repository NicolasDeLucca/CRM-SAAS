export interface S3UploadResult {
  key: string;
  url: string;
  bucket: string;
  originalName: string;
  size: number;
  mimeType: string;
}

export interface IS3Service {
  /**
   * Sube un buffer a S3
   */
  uploadBuffer(
    buffer: Buffer,
    originalFileName: string,
    mimeType: string,
    prefix?: string
  ): Promise<S3UploadResult>;

  /**
   * Sube un archivo Express.Multer.File a S3
   */
  uploadFile(
    file: Express.Multer.File,
    prefix?: string
  ): Promise<S3UploadResult>;

  /**
   * Elimina un archivo de S3
   */
  deleteObject(key: string): Promise<void>;

  /**
   * Genera una URL firmada para acceso temporal al archivo
   */
  getSignedDownloadUrl(key: string, expiresIn?: number): Promise<string>;

  /**
   * Obtiene la URL pública del archivo
   */
  getPublicUrl(key: string): string;

  /**
   * Verifica si un archivo existe en S3
   */
  fileExists(key: string): Promise<boolean>;

  /**
   * Extrae la clave S3 de una URL
   */
  extractKeyFromUrl(url: string): string | null;
}