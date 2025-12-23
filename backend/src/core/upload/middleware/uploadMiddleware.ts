import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import { InvalidRequestDataException } from '../../audit/exceptions/exception.js';

const storage = multer.memoryStorage();

const logoFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new InvalidRequestDataException(`Invalid file type: ${file.mimetype}`));
  }
};

const documentFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/jpeg',
    'image/png'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new InvalidRequestDataException(`Invalid file type: ${file.mimetype}`));
  }
};

const logoUpload = multer({
  storage,
  fileFilter: logoFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});

const documentUpload = multer({
  storage,
  fileFilter: documentFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1
  }
});

export const uploadLogo = logoUpload.single('logo');

export const uploadDocument = documentUpload.single('document');

export const handleUploadError = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large. Maximum size is 5MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files. Only one file allowed'
      });
    }
    return res.status(400).json({
      success: false,
      error: `Upload error: ${err.message}`
    });
  }
  
  if (err instanceof InvalidRequestDataException) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
  
  next(err);
};