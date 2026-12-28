# Despliegue en Vercel (Web + Node.js + PostgreSQL + Expo Mobile)

Este proyecto está listo para correr con **PostgreSQL real** en Vercel (Neon, Supabase o Vercel Postgres), manteniendo la app web/PWA, la API Express serverless y la app móvil en **React Native + Expo**.

## 1. Base de datos PostgreSQL
1. Creá una base PostgreSQL en **Neon**, **Supabase** o desde el tab **Storage** de tu proyecto en Vercel.
2. Copiá la cadena de conexión `DATABASE_URL` (con `?sslmode=require` si es una base en la nube).
3. El backend (`server/postgres.ts`) crea automáticamente las tablas necesarias (`tousapp_state` y `tousapp_audit_log`) con consultas parametrizadas al primer arranque y carga los datos semilla si la base está vacía.
4. *(Opcional)* Si usás PostgreSQL con PostGIS en un VPS, también tenés el esquema relacional completo en `db/schema.sql`.

## 2. Variables de entorno en Vercel
En **Project Settings → Environment Variables**, definí:
- `DATABASE_URL` — cadena de conexión PostgreSQL (`postgresql://...`)
- `ADMIN_EMAIL` — correo del administrador autorizado
- `ADMIN_PASSCODE` — clave segura del panel administrador
- `APP_DOMAIN` — tu dominio público (por ejemplo `tousapp.com.ar` o `tu-app.vercel.app`)
- `CORS_ORIGIN` — orígenes permitidos separados por coma (sin usar `*`, ej: `https://tousapp.com.ar,https://admin.tousapp.com.ar`)

## 3. Verificar que PostgreSQL está conectado
Después de desplegar en Vercel, abrí:
```text
https://<TU-PROYECTO>.vercel.app/api/health
```
Si la conexión es exitosa verás:
```json
{ "ok": true, "mode": "production", "storage": "postgres" }
```

## 4. Conectar la app React Native (Expo)
En `mobile/`:
```bash
cd mobile
npm install
cp .env.example .env
```
Editá `mobile/.env` y apuntá a tu URL de Vercel (con HTTPS):
```env
EXPO_PUBLIC_API_URL=https://<TU-PROYECTO>.vercel.app
```
Para probar en tu celular:
```bash
npx expo start
```
Para generar APK (Android) o build de producción con EAS (`mobile/eas.json`):
```bash
npx eas build --platform android --profile preview
```
