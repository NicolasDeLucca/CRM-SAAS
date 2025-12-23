#!/bin/bash
set -e

FRONTEND_DIR="../../frontend/crm-frontend"

echo "Iniciando build local del frontend..."

if [ ! -d "$FRONTEND_DIR" ]; then
    echo "Error: Directorio del frontend no encontrado: $FRONTEND_DIR"
    exit 1
fi

cd "$FRONTEND_DIR"

if [ ! -f "package.json" ]; then
    echo "Error: package.json no encontrado en $FRONTEND_DIR"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependencias..."
    npm install
    echo "Dependencias instaladas"
else
    echo "Dependencias ya instaladas"
fi

echo "🔨 Construyendo frontend para desarrollo..."
npm run build:dev

if [ ! -d "dist/crm-frontend" ]; then
    echo "Error: Build falló, directorio dist/crm-frontend no encontrado"
    exit 1
fi

echo "Build completado exitosamente"
