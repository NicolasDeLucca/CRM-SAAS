#!/bin/bash
set -e

echo "Iniciando la instalación del entorno de producción..."

echo "Clonando el repositorio de Git..."
git clone https://github.com/NicolasDeLucca/CRM-SAAS.git

echo "Navegando al directorio del repositorio..."
cd CRM-SAAS/backend

echo "Iniciando despliegue en el entorno de producción..."

docker stop crm-backend-prod || true
docker rm crm-backend-prod || true

# Cargamos las variables desde el archivo .env.production
export $(grep -v '^#' .env.production | xargs)

echo "Probando conexión a AWS RDS..."
if ! docker run --rm postgres:15-alpine pg_isready -h ${RDS_ENDPOINT} -p ${RDS_PORT} -U ${POSTGRES_USER}; then
    echo "Error: No se puede conectar a AWS RDS en ${RDS_ENDPOINT}"
    echo "Verifica:"
    echo "  - Que la instancia RDS esté ejecutándose"
    echo "  - Los security groups permitan conexiones desde esta IP"
    echo "  - Las credenciales sean correctas"
    exit 1
fi

echo "Conexión a AWS RDS exitosa!"

echo "Construyendo la imagen de Docker del backend para producción..."
docker build -t \
    crm-backend:${APP_VERSION}-prod -f \
    Dockerfile.prod .

echo "Ejecutando el nuevo contenedor backend de producción..."
docker run --name crm-backend-prod -d \
    --env-file .env.production \
    -e DATABASE_URL="${DATABASE_URL}" \
    -p ${EXTERNAL_PORT}:${INTERNAL_PORT} \
    --restart unless-stopped \
    crm-backend:${APP_VERSION}-prod

echo "Esperando a que el backend esté listo..."
sleep 15

if ! docker ps | grep -q crm-backend-prod; then
    echo "Error: El backend no se está ejecutando correctamente"
    echo "Logs del backend:"
    docker logs crm-backend-prod --tail 20
    exit 1
fi

echo "Despliegue completado. El contenedor ha sido iniciado correctamente."

