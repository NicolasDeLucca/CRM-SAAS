#!/bin/bash
set -e

echo "Iniciando la instalación del entorno de producción..."

echo "Clonando el repositorio de Git..."
git clone https://github.com/NicolasDeLucca/CRM-SAAS.git

echo "Navegando al directorio del repositorio..."
cd CRM-SAAS/backend

Cargamos las variables desde el archivo .env.local
export $(grep -v '^#' .env.local | xargs)

echo "Instalando dependencias del backend..."
npm install

echo "Compilando la aplicación a nivel local..."
npm run build

echo "Corriendo migraciones de la base de datos..."
npm run migrate:local
npm run seed

echo "Ejecutando la aplicación a nivel local..."
npm run dev

echo "Instalación completada. Tu entorno local está listo."