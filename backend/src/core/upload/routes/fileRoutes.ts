import { Router } from 'express';
import { FileController } from '../controllers/fileController.js';

const router = Router();
const fileController = new FileController();

// Ruta para servir archivos directamente
router.get('/serve/:key(*)', fileController.serveFile);

// Ruta para obtener URL firmada de descarga
router.get('/download/:key(*)', fileController.getFileDownloadUrl);

export default router;