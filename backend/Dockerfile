FROM node:22.16.0-alpine AS builder

WORKDIR /usr/src/app

ARG NODE_ENV_ARG=production
ENV NODE_ENV=${NODE_ENV_ARG}

COPY package*.json ./
COPY tsconfig.json ./
COPY nodemon.json ./
COPY ./src/core/orm/prisma ./src/core/orm/prisma

RUN npm ci
RUN npx prisma generate

COPY ./src ./src

RUN npm ci --include=dev
RUN npm run build

# --- Runtime stage ---
FROM node:22.16.0-alpine

WORKDIR /usr/src/app

COPY package*.json ./
COPY --from=builder /usr/src/app/src/core/orm/prisma ./src/core/orm/prisma

RUN npm ci --omit=dev && npm cache clean --force

# Copiar archivo de variables de entorno de producción
COPY .env.production ./

COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /usr/src/app/node_modules/@prisma ./node_modules/@prisma

# Usuario no-root por seguridad
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs

CMD ["sh", "-c", "npm run migrate:deploy && npm start"]
