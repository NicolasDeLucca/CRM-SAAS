import { PrismaClient } from '@prisma/client';

// Esto es para evitar crear multiples instancias de PrismaClient en desarrollo con la recarga en caliente (hot-reloading).
declare global {
    var prisma: PrismaClient | undefined;
}

const prisma = globalThis.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
    globalThis.prisma = prisma;
}

export default prisma;

