# tousapp — `tousapp.com.ar`

Aplicación de mensajería, comercios locales, turnos y servicios para Argentina, con panel de administración externo (`admin.tousapp.com.ar` / `#admin`) y backend local Express + Vite listo para migrar a producción.

## Funcionamiento en local

1. Instalá dependencias:
   ```bash
   npm install
   ```
2. Copiá el archivo de variables de entorno:
   ```bash
   cp .env.example .env
   ```
3. Iniciá el entorno local (Express + Vite en el puerto `3000`):
   ```bash
   npm run dev
   ```
4. Abrí:
   - App: `http://localhost:3000`
   - Panel administrador: `http://localhost:3000/#admin`
   - Chequeo de salud: `http://localhost:3000/api/health`

### Persistencia local
- Los datos se guardan automáticamente en `data/tousapp-db.json` (incluido en `.gitignore`).
- Si querés reiniciar los datos de prueba locales, detené el servidor y eliminá `data/tousapp-db.json`.

### Acceso administrador en local
- Correo autorizado por defecto: `rydermichel@gmail.com` (configurable con `ADMIN_EMAIL`).
- La primera vez que entrás a `#admin`, si no definiste `ADMIN_PASSCODE` en `.env`, vas a ver la pantalla para crear tu contraseña de administrador (se guarda únicamente hasheada con `scrypt`).
- Si definís `ADMIN_PASSCODE` en `.env`, esa contraseña tiene prioridad y bloquea la configuración inicial desde el navegador.

## Probar el stack tipo producción con Docker

```bash
cp .env.example .env
# Editá POSTGRES_PASSWORD, ADMIN_PASSCODE y SESSION_SECRET en .env
docker compose up --build
```

Esto levanta:
- `app`: servidor `tousapp` en `http://localhost:3000`
- `postgres`: PostgreSQL 16 + PostGIS 3.4 con `db/schema.sql` inicializado automáticamente
- `redis`: Redis 7 con persistencia AOF

## Checklist de pase a producción (`tousapp.com.ar`)

1. **DNS y TLS**:
   - Apuntá `tousapp.com.ar` y `*.tousapp.com.ar` (o wildcard para slugs si usás subdominios) al balanceador / reverse proxy con HTTPS obligatorio.
   - Apuntá `admin.tousapp.com.ar` con reglas de acceso adicionales (por ejemplo Cloudflare Access / Zero Trust o IP allowlist).
2. **Variables de entorno (Secrets del proveedor)**:
   - `NODE_ENV=production`
   - `APP_URL=https://tousapp.com.ar`
   - `APP_DOMAIN=tousapp.com.ar`
   - `ADMIN_DOMAIN=admin.tousapp.com.ar`
   - `ADMIN_EMAIL=rydermichel@gmail.com`
   - `ADMIN_PASSCODE=<clave larga aleatoria>`
   - `SESSION_SECRET=<hex aleatorio de 32+ bytes>`
   - `DATABASE_URL=postgresql://...`
   - `REDIS_URL=redis://...`
3. **Base de datos**:
   - Ejecutá `db/schema.sql` en tu instancia PostgreSQL + PostGIS gestionada.
   - El esquema incluye restricciones `UNIQUE` para `email`, `phone`, `slug`, `(name, branch_name)` y turnos por horario, además de `audit_logs` inmutable (append-only).
4. **Migración del backend**:
   - Reemplazá el adaptador de archivos `server/store.ts` por consultas parametrizadas a PostgreSQL (y sesiones/rate-limit en Redis) para escalar horizontalmente a 100.000+ usuarios manteniendo la misma interfaz HTTP `/api/*`.
5. **Backups y monitoreo**:
   - Activá backups automáticos diarios de PostgreSQL y verificá `/api/health` desde el balanceador.
   - Configurá alertas ante picos de errores `5xx` y latencia.
