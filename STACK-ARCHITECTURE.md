# Arquitectura completa — tousapp (Tiempo real + Mobile + Vercel)

## 1. Mapa de componentes

| Capa | Tecnología | Archivo principal |
| --- | --- | --- |
| App móvil (iOS / Android) | React Native + Expo + TypeScript | `mobile/` |
| Navegación / EAS | Expo Router + EAS (`development`, `staging`, `production`) | `mobile/package.json`, `mobile/eas.json` |
| Estado y datos móvil | TanStack Query + Zustand | `mobile/src/hooks/useQueries.ts`, `mobile/src/store/useAppStore.ts` |
| Chat móvil | Socket.IO Client (solo WebSocket) | `mobile/src/services/socket.ts` |
| Push y errores móvil | Expo Notifications + Sentry | `mobile/src/services/notifications.ts`, `mobile/src/services/sentry.ts` |
| Backend REST | Node.js + TypeScript + Express + Zod | `server.ts`, `server/schemas.ts`, `api/index.ts` |
| Chat servidor | Socket.IO (solo WebSocket) + Redis Adapter | `server/realtime.ts` |
| Base de datos | PostgreSQL (Neon pooling) + esquema Prisma | `server/postgres.ts`, `prisma/schema.prisma` |
| Caché / Rate-limit | Redis (Upstash `rediss://`) | `server/redis.ts` |
| Autenticación | Sesiones Bearer SHA-256 + hash `scrypt` (tablas Prisma listas para Better Auth) | `server/store.ts`, `prisma/schema.prisma` |

## 2. Importante: Vercel vs WebSockets (Socket.IO)

**Vercel Serverless Functions no mantienen conexiones WebSocket abiertas.** Por eso la arquitectura se separa automáticamente según `process.env.VERCEL`:

- **En Vercel (`api/index.ts` + `vercel.json`)**: corre la API REST Express, el frontend web/PWA, Zod, PostgreSQL (Neon con pooling) y Upstash Redis. `/api/health` reporta `"realtime": "external-ws-required"`.
- **En servidor persistente (Contabo VPS / Docker / Railway / Fly.io)**: el mismo `server.ts` levanta `http.createServer(app)` con **Socket.IO (solo transporte `websocket`)** + adaptador Redis para escalar horizontalmente.

La app Expo apunta sus peticiones REST a `EXPO_PUBLIC_API_URL` (Vercel) y el chat en tiempo real a `EXPO_PUBLIC_WS_URL` (tu servidor persistente con `wss://`).

## 3. Entornos separados (Pruebas y Producción)

| Entorno | Rama Git | EAS Profile | Variables clave |
| --- | --- | --- | --- |
| **Pruebas (Staging)** | `staging` / preview Vercel | `staging` (`channel: staging`) | `APP_ENV=staging`, Neon branch staging, Upstash DB staging, `EXPO_PUBLIC_API_URL=https://staging.tousapp.com.ar`, `EXPO_PUBLIC_WS_URL=wss://ws-staging.tousapp.com.ar` |
| **Producción** | `main` | `production` (`channel: production`) | `APP_ENV=production`, Neon branch prod, Upstash DB prod, `EXPO_PUBLIC_API_URL=https://tousapp.com.ar`, `EXPO_PUBLIC_WS_URL=wss://ws.tousapp.com.ar` |

## 4. Prisma + Neon (pooling)
Cuando quieras ejecutar migraciones relacionales con Prisma en tu entorno de CI/CD o local:
```bash
npx prisma generate
npx prisma migrate deploy
```
Definí `DATABASE_URL` con el host `-pooler` de Neon (`?sslmode=require&pgbouncer=true`) y `DIRECT_URL` con la conexión directa sin pooler.
