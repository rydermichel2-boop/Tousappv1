# Tousapp

Proyecto con frontends Expo/React Native y web, backend Node/Express con Socket.IO, y tipos de dominio compartidos.

```text
frontend/mobile/  App iOS/Android con Expo
frontend/web/     App web con Vite
backend/          API, autenticación, realtime y esquema Prisma
shared/           Tipos y datos compartidos
```

## Iniciar la app web y API

```bash
npm install
cp .env.example .env
npm run dev
```

Abrí `http://localhost:3000`. Para iniciar desde una terminal de Windows o macOS/Linux también están `iniciar-tousapp.bat` e `iniciar-tousapp.sh`.

## Iniciar la app móvil

```bash
cd frontend/mobile
npm install
cp .env.example .env
npm run start
```

Configurá `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_WS_URL` en `frontend/mobile/.env` para conectar la app con el backend. También podés iniciar Expo desde la raíz con `npm run mobile`.

## Conectar desde DBeaver

Con Compose levantado, crea una conexión PostgreSQL en DBeaver con estos valores:

- Host: `127.0.0.1`
- Puerto: `5432` (o el valor de `POSTGRES_PORT` en `.env`)
- Base de datos: `tousapp`
- Usuario: `tousapp`
- Contraseña local predeterminada: `tousapp_local_only`

El puerto está vinculado solo a la máquina local. Si cambias `POSTGRES_PASSWORD`, usa esa misma contraseña en DBeaver.

## PostgreSQL y Prisma

En desarrollo, la API funciona con almacenamiento local si no definís `DATABASE_URL`. Para usar PostgreSQL/PostGIS, configurá `DATABASE_URL` y `DIRECT_URL` en `.env`. Generá una clave para mensajes con `openssl rand -hex 32` y asignala a `MESSAGE_ENCRYPTION_KEY`.

Comandos Prisma desde la raíz:

```bash
npm run prisma:generate
npm run prisma:validate
npm run db:migrate
```

## Comandos

- `npm run dev`: backend y web en modo desarrollo.
- `npm run mobile`: frontend Expo.
- `npm run build`: compilación web.
- `npm run lint`: chequeo TypeScript.
- `npm run mobile:typecheck`: chequeo TypeScript de Expo.

La búsqueda cercana usa PostGIS en `GET /api/businesses/nearby`. Los mensajes se cifran en el servidor con AES-256-GCM; no es cifrado de extremo a extremo.
