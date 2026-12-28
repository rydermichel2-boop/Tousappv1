# Despliegue completo de tousapp en un VPS (DonWeb u otro Ubuntu 22.04/24.04)

Esta configuración deja corriendo **tousapp** completa en tu VPS con HTTPS automático (Let's Encrypt), firewall, base PostgreSQL + PostGIS y Redis en red interna privada, y el panel de administración en su propio subdominio.

## 1. Dominios por defecto
- **App principal:** `https://tousapp.com.ar`
- **Panel administrador:** `https://admin.tousapp.com.ar` (al abrir este subdominio entra directo al login de admin, sin necesitar `#admin`)

> ¿Compraste o preferís usar otro dominio (por ejemplo `tousapp.com.ar` o `utechs.com.ar` directo)? Solo cambiá `APP_DOMAIN`, `ADMIN_DOMAIN` y `APP_URL` en `.env` antes de levantar los contenedores.

## 2. Configurá el DNS antes de desplegar
En tu proveedor de DNS creá dos registros tipo **A** apuntando a la **IP pública del VPS**:
- `tousapp.com.ar` → `<IP_DEL_VPS>`
- `admin.tousapp.com.ar` → `<IP_DEL_VPS>`

*(Opcional: `www.tousapp.com.ar` → `<IP_DEL_VPS>`, Caddy redirige automáticamente al dominio principal.)*

## 3. Subí el proyecto y desplegá en 3 comandos
Conectate por SSH al VPS:

```bash
git clone <URL_DE_TU_REPO> tousapp
cd tousapp
chmod +x deploy-vps.sh backup-vps.sh
sudo ./deploy-vps.sh
```

Qué hace `deploy-vps.sh` automáticamente:
1. Instala **Docker** si no está instalado.
2. Configura el firewall **UFW** dejando abiertos solo los puertos `22` (SSH), `80` y `443` (PostgreSQL y Redis quedan cerrados al exterior).
3. Crea `.env` con permisos `600` y genera claves aleatorias seguras para `POSTGRES_PASSWORD`, `SESSION_SECRET` y `ADMIN_PASSCODE`.
4. Construye y levanta `caddy` + `app` + `postgres` (con `db/schema.sql`) + `redis`.
5. Emite certificados SSL HTTPS automáticamente.

Para ver la contraseña de administrador generada (y guardarla en tu gestor de claves):
```bash
grep ADMIN_PASSCODE .env
```

## 4. Actualizar la app cuando subas cambios
```bash
cd tousapp
git pull
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```

## 5. Backups automáticos diarios
Para programar una copia diaria a las 03:30 en `/var/backups/tousapp/` (conserva las últimas 14):
```bash
crontab -e
```
Agregá esta línea:
```cron
30 3 * * * /root/tousapp/backup-vps.sh >> /var/log/tousapp-backup.log 2>&1
```

## 6. Recomendación extra de seguridad para el panel admin
- Protegé `admin.tousapp.com.ar` con **Cloudflare Access / Zero Trust** (2FA + filtro de correo `rydermichel@gmail.com`) o limitá el acceso a tu IP fija.
- Si querés ver logs en vivo: `docker compose -f docker-compose.prod.yml logs -f app caddy`.
