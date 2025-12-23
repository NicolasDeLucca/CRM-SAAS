#!/bin/bash

echo "Iniciando la instalación del entorno de desarrollo..."

echo "Clonando el repositorio de Git..."
git clone https://github.com/NicolasDeLucca/CRM-SAAS.git

echo "Navegando al directorio del repositorio..."
cd CRM-SAAS/backend

echo "Iniciando despliegue en el entorno de desarrollo..."

docker stop crm-backend-dev || true
docker rm crm-backend-dev || true
docker stop crm-db-dev || true
docker rm crm-db-dev || true

# Cargamos las variables desde el archivo .env
export $(grep -v '^#' .env | xargs)

echo "Levantando los contenedores con Docker Compose..."

DATABASE_URL="${DATABASE_URL}" \
POSTGRES_USER="${POSTGRES_USER}" \
POSTGRES_DB="${POSTGRES_DB}" \
EXTERNAL_DB_PORT="${EXTERNAL_DB_PORT}" \
INTERNAL_DB_PORT="${INTERNAL_DB_PORT}" \
APP_VERSION="${APP_VERSION}" \
EXTERNAL_PORT="${EXTERNAL_PORT}" \
INTERNAL_PORT="${INTERNAL_PORT}" \
docker compose up --build --force-recreate -d

echo "Esperando a que los servicios estén listos..."
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker exec crm-db-dev pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB} >/dev/null 2>&1; then
        echo "Base de datos lista!"
        break
    fi
    echo "Esperando base de datos... ($((attempt + 1))/$max_attempts)"
    sleep 2
    attempt=$((attempt + 1))
done

if [ $attempt -eq $max_attempts ]; then
    echo "Error: La base de datos no se inicializó correctamente"
    echo "Logs de la base de datos:"
    docker logs crm-db-dev --tail 20
    exit 1
fi

echo "Esperando a que el backend esté listo..."
sleep 15

if ! docker ps | grep -q crm-backend-dev; then
    echo "Error: El backend no se está ejecutando correctamente"
    echo "Logs del backend:"
    docker logs crm-backend-dev --tail 20
    exit 1
fi

echo "Backend listo!"

cd backend

echo "Ejecutando el seeder de la base de datos..."
docker exec crm-backend-dev npm run seed || exit 1

echo "Instalación completada. Tu entorno de desarrollo está listo."