## Nexo CRM

Este repositorio contiene el código base para una aplicación de gestión de relaciones con los clientes (CRM) desarrollada bajo el modelo SaaS. El objetivo es establecer una arquitectura escalable y mantenible desde el inicio, utilizando tecnologías modernas y siguiendo las mejores prácticas de desarrollo.

### Tecnologías Utilizadas

* Node.js: Entorno de ejecución para JavaScript en el servidor.
* Express: Framework web minimalista para Node.js.
* TypeScript: Superset de JavaScript que añade tipado estático.
* Docker \& Docker Compose: Para crear y gestionar entornos de desarrollo consistentes y portátiles.

### Pre-requisitos

Antes de comenzar, asegurate de tener instalado el siguiente software en tu máquina:

* Node.js (versión 18 o superior)
* Docker Desktop

### Entorno de Desarrollo

Para desplegar el backend en un entorno de desarrollo, ejecutamos el siguiente script: - `/assembler/backend/docker/build_run_dev_image.sh`

Este clona el repositorio. Instala dependencias y levanta el entorno con Docker Compose, utilizando la imagen *Dockerfile.dev*.

#### Ciclo de Desarrollo

1. Modifica cualquier archivo dentro de la carpeta *src/*.
2. Guarda los cambios.
3. nodemon detectará el cambio y reiniciará automáticamente el servidor dentro del contenedor.
4. Refresca tu navegador para ver los cambios.

#### Gestión

Cuando se necesite modificar la estructura de la base de datos (por ejemplo, añadir una tabla o una columna) o se hayan instalado nuevas dependencias, se deben seguir los siguientes pasos:

1. Modificar el Schema: Realiza los cambios necesarios en el archivo backend/src/core/orm/prisma/schema.prisma

2. Crear la Migración: Con el entorno de Docker corriendo, ejecuta el siguiente comando en tu terminal para generar el archivo de migración (Prisma te va a pedir un nombre para la migración):

- `npm run migrate:local`

3.  Ejecutar los siguientes comandos en orden:

- ```docker-compose exec backend npm run build```

- ```docker exec crm-backend-dev npx prisma generate --schema=./src/core/orm/prisma/schema.prisma```
- ```docker exec crm-backend-dev npm install```
 
4. Ejecutar `docker-compose up` y automaticamente se van a aplicar las nuevas migraciones y nuevas dependencias.

### Observabilidad

El sistema implementa monitoreo con **New Relic APM**.

#### Métricas Monitoreadas

- Throughput (peticiones por minuto)
- Tiempos de respuesta (P50, P95, P99)
- Tasa de errores

#### Configuración

La configuración se maneja completamente mediante variables de entorno en `backend/.env.development`:

```env
NEW_RELIC_ENABLED=true
NEW_RELIC_LICENSE_KEY=your_license_key_here
NEW_RELIC_APP_NAME=crm-nexus-dev
NEW_RELIC_LOG_LEVEL=info
```

El agente de New Relic se inicializa automáticamente al inicio de la aplicación. La instrumentación automática captura todas las transacciones HTTP, queries SQL y errores.

#### Validación con Postman

Para validar las métricas de observabilidad:

1. Importar `observability.postman_collection.json` y `observability.postman_environment.json` en Postman
2. Verificar la variable del environment para asegurar que coincida con la app
2. Ejecutar la colección con Collection Runner
3. Verificar las métricas en el dashboard de New Relic después de 1-2 minutos

Credenciales de prueba: `admin@crm.com` / `SuperSecretPassword123!`

### Entorno de Testing

#### Ejecutar Tests

Para ejecutar las pruebas unitarias y validar la cobertura de código:

- ```docker-compose -f docker-compose.test.yml up --build --abort-on-container-exit```

#### Configuración de Cobertura

Los tests están configurados en `backend/jest.config.cjs` para medir cobertura de los archivos relacionados con Gestión de API Keys y CRUD de cuentas y contactos. Esta configuración permite enfocarse en las funcionalidades implementadas sin penalizar la cobertura por código no relacionado.

#### Resultados de Cobertura

**Total de Tests:** 184 passing  
**Test Suites:** 10 passed  
**Cobertura General:** 96.56% statements, 89.79% branches, 95.28% functions, 96.69% lines

##### Gestión de API Keys

**Total de Tests:** 65 passing

| File                | Statements | Branches  | Functions | Lines |
|---------------------|------------|-----------|-----------|-------|
| apiKeyController.ts |    100%    |   100%    |   100%    | 100%  |
| apiKeyRepository.ts |    100%    |   100%    |   100%    | 100%  |
| apiKeyService.ts    |    100%    |   100%    |   100%    | 100%  |
| apiKey.ts (domain)  |    100%    |   100%    |   100%    | 100%  |
| api-key-models.ts   |    100%    |   100%    |   100%    | 100%  |

##### CRUD de Cuentas y Contactos

**Total de Tests:** 119 passing

|         File         | Statements | Branches | Functions | Lines |
|----------------------|------------|----------|-----------|-------|
| **Contactos**        |            |          |           |       |
| contactController.ts |    100%    |   100%   |   100%    | 100%  |
| contactRepository.ts |    100%    |   100%   |   100%    | 100%  |
| contactService.ts    |    100%    |   100%   |   100%    | 100%  |
| contact.ts (domain)  |    100%    |   100%   |   100%    | 100%  |
| contact-models.ts    |    100%    |   100%   |   100%    | 100%  |
| **Cuentas**          |            |          |           |       |
| accountController.ts |    100%    |   100%   |   100%    | 100%  |
| accountRepository.ts |    51.35%  |    0%    |  58.33%   |51.42% |
| accountService.ts    |    100%    |  84.61%  |   100%    | 100%  |
| account.ts (domain)  |    100%    |   100%   |   100%    | 100%  |
| account-models.ts    |    100%    |   100%   |   100%    | 100%  |

#### Nota sobre Cobertura

Si bien la mayoría de los archivos alcanzan 100% de cobertura en API Keys, Contactos y Cuentas todas las métricas, existen algunas excepciones:

**accountRepository.ts (51.35% statements):** Las líneas no cubiertas corresponden a queries que hacen referencia a otros requerimientos y no es necesario testear. Este código de infraestructura no contiene lógica de negocio y está validado mediante tests unitarios con mocks en la capa de servicio.

**accountService.ts (84.61% branches):** Las ramas no cubiertas (líneas 178, 226) son cierres de bloques condicionales sin else explícito. Ambos casos (nombre cambia/no cambia) están completamente testeados, pero Jest marca las llaves de cierre como "ramas implícitas" no cubiertas.

#### Cobertura de Funcionalidades

Los tests cubren las siguientes funcionalidades:

**Operaciones CRUD:**
- Crear, leer, actualizar y eliminar cuentas
- Crear, leer, actualizar y eliminar contactos
- Validaciones de datos y manejo de errores
- Validación de nombres únicos por empresa

**Operaciones Avanzadas:** 
- Paginación (findAllPaginated, findByEnterprisePaginated)
- Filtrado por empresa (findByEnterprise)
- Top accounts (findAllTop, findTopByEnterprise)
- Operaciones multi-empresa
- Validaciones de pertenencia a empresa

**Manejo de Errores:**
- Excepcions
- Errores de base de datos
- Validaciones de entrada
- Casos límite de paginación

### Integración Continua (CI/CD)

El proyecto implementa un pipeline de CI/CD automatizado con GitHub Actions:

- Ejecuta automáticamente los tests en cada commit/PR a `main`
- Valida cobertura de código
- Bloquea la integración si los tests fallan

### Entorno de Producción

Para desplegar el backend en un entorno productivo se utiliza un *Dockerfile.prod*, que genera una imagen optimizada y lista para correr en la nube.

Debemos construir la imagen de producción, para esto ejecutamos el script `/assembler/backend/docker/build_run_prod_image.sh`

La aplicación quedará accesible en la URL pública del servidor.
