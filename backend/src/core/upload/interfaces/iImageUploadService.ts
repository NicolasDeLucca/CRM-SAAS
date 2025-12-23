export interface UploadedFile {
  originalName: string;
  fileName: string;
  path: string;
  size: number;
  mimeType: string;
  url?: string;
}

export interface IImageUploadService {
  uploadLogo(file: Express.Multer.File, enterpriseId: number, userId: number): Promise<UploadedFile>;
  deleteLogo(fileName: string): Promise<void>;
  getLogoUrl(fileName: string): string;
  validateImageFile(file: Express.Multer.File): void;
}