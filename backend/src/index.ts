import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Importante, inicializar New Relic antes que cualquier otro modulo
if (process.env.NEW_RELIC_ENABLED === 'true') {
  require('newrelic');
  console.log('New Relic agent initialized');
}

import express from 'express';
import 'express-async-errors';

import cors from 'cors';

import prisma from './core/orm/prisma/prisma.js'
import logger from './core/audit/logging/logger.js';

import { requestLogger } from './core/audit/logging/loggerMidleware.js';
import { errorHandler, handleNotFoundRoutes } from './core/audit/exceptions/errorMiddleware.js';
import { initS3DocumentStorage } from "./crm/sales-tracking/config.js"
import { initializeUserManagementModule, shutdownUserManagementModule } from './crm/user-management/userManagementModule.js';
import { initializeDependencies } from './crm/user-management/factory/dependencyInjection.js';

import './core/events/eventBus.js';

const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

if (isDev){
  logger.info('Running in development environment..');
}
if (isProd){
  logger.info('Running in production environment..');
}

async function main() {
  logger.info(`Connecting to database...`);
  await prisma.$connect(); 
  logger.info(`Database connection established.`);

  const allowedOrigins: string[] = [];
  const INTERNAL_PORT = process.env.INTERNAL_PORT;

  if (isDev){
    allowedOrigins.push('http://localhost:4200');
    allowedOrigins.push(`http://backend:${INTERNAL_PORT}`);
    await initS3DocumentStorage();
    logger.info('LocalStack S3 storage initialized.');
  }
  if (isProd){
    const cloudfrontUri = process.env.CLOUDFRONT_URI;
    if (!cloudfrontUri) {
      logger.error('CLOUDFRONT_URI is required in production');
      process.exit(1);
    }
    allowedOrigins.push(cloudfrontUri);
    await initS3DocumentStorage();
    logger.info('S3 document storage initialized.');
  }

  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }))
  
  app.use(requestLogger);
  const ALLOWED_ORIGINS = new Set(allowedOrigins);
  app.use(cors({ 
    origin: (origin, cb) => cb(null, !origin || ALLOWED_ORIGINS.has(origin)), 
    credentials: true, 
    methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'], 
    allowedHeaders: ['Content-Type','Authorization','X-Requested-With'], 
    maxAge: 600 
  })); 
  app.options('*', cors());

  // Inicializar dependencias antes de importar las rutas
  initializeDependencies();
  initializeUserManagementModule();

  // Importar rutas después de inicializar dependencias
  const { default: healthRoutes } = await import('./core/health/healthRoutes.js');
  const { default: fileRoutes } = await import('./core/upload/routes/fileRoutes.js');
  const { default: accountRoutes } = await import('./crm/client-management/routes/accountRoutes.js');
  const { default: contactRoutes } = await import('./crm/client-management/routes/contactRoutes.js');
  const { default: userRoutes } = await import('./crm/user-management/routes/userRoutes.js');
  const { default: authRoutes } = await import('./crm/user-management/routes/authRoutes.js');
  const { default: apiKeyRoutes } = await import('./crm/user-management/routes/apiKeyRoutes.js');
  const { default: invitationRoutes } = await import('./crm/user-management/routes/invitationRoutes.js');
  const { default: enterpriseRoutes } = await import('./crm/client-management/routes/enterpriseRoutes.js');
  const { default: leadRoutes } = await import('./crm/sales-tracking/routes/leadRoutes.js');
  const { default: documentRoutes } = await import('./crm/sales-tracking/routes/documentRoutes.js');
  const { default: analyticsRoutes } = await import('./crm/sales-tracking/routes/analyticsRoutes.js');

  app.use("/files", fileRoutes);
  app.use("/documents", documentRoutes);
  app.use("/enterprises", enterpriseRoutes);
  app.use("/contacts", contactRoutes); 
  app.use("/accounts", accountRoutes);
  app.use("/users", userRoutes);
  app.use("/auth", authRoutes);
  app.use("/apikeys", apiKeyRoutes);
  app.use("/invitations", invitationRoutes);
  app.use("/leads", leadRoutes);
  app.use("/analytics", analyticsRoutes);
  app.use("/health", healthRoutes);
  
  app.use(handleNotFoundRoutes);
  app.use(errorHandler);

  const server = app.listen(INTERNAL_PORT, () => {
    logger.info("Backend sucessfully started", {
      internalPort: INTERNAL_PORT,
      externalPort: process.env.EXTERNAL_PORT
    });
  });

  process.on('SIGTERM', async () => {
    logger.info('Shutting down gracefully')
    shutdownUserManagementModule();
    server.close(async () => {
      await prisma.$disconnect()
      logger.info('Closed database connections')
      process.exit(0)
    })
    setTimeout(() => {
      logger.error('Forced shutdown')
      process.exit(1)
    }, 10000)
  })
}

main()
    .catch(async (e) => {
        logger.error('FATAL ERROR DURING SERVER STARTUP:', e);
        await prisma.$disconnect().catch(() => {}); 
        process.exit(1); 
    });