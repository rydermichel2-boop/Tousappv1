#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo ""
echo "================================================="
echo "  Despliegue VPS de tousapp (Docker + HTTPS)"
echo "================================================="
echo ""

if ! command -v docker >/dev/null 2>&1; then
  echo "[INFO] Docker no está instalado. Instalando Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "[ERROR] Falta el plugin docker compose. Actualizá Docker e intentá de nuevo."
  exit 1
fi

if command -v ufw >/dev/null 2>&1; then
  echo "[INFO] Configurando firewall UFW (puertos 22, 80, 443)..."
  ufw allow OpenSSH >/dev/null 2>&1 || ufw allow 22/tcp >/dev/null 2>&1 || true
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 443/tcp >/dev/null 2>&1 || true
  ufw allow 443/udp >/dev/null 2>&1 || true
  ufw --force enable >/dev/null 2>&1 || true
fi

if [ ! -f ".env" ]; then
  if [ ! -f ".env.production.example" ]; then
    echo "[ERROR] No se encontró .env.production.example."
    exit 1
  fi
  cp ".env.production.example" ".env"
  chmod 600 ".env"

  GEN_PG="$(openssl rand -hex 24)"
  GEN_SESSION="$(openssl rand -hex 32)"
  GEN_ADMIN="$(openssl rand -base64 18 | tr -d '/+=' | head -c 18)"

  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=${GEN_PG}|" .env
  sed -i "s|^SESSION_SECRET=.*|SESSION_SECRET=${GEN_SESSION}|" .env
  sed -i "s|^ADMIN_PASSCODE=.*|ADMIN_PASSCODE=${GEN_ADMIN}|" .env

  echo "[OK] Se creó .env con claves aleatorias seguras (permisos 600)."
  echo "     Revisá tus dominios en .env (APP_DOMAIN y ADMIN_DOMAIN) antes de exponer."
  echo "     Para consultar tu clave admin generada ejecutá: grep ADMIN_PASSCODE .env"
fi

# Validar que no queden secretos vacíos
for VAR in POSTGRES_PASSWORD SESSION_SECRET ADMIN_PASSCODE APP_DOMAIN ADMIN_DOMAIN; do
  VAL="$(grep -E "^${VAR}=" .env | cut -d'=' -f2- || true)"
  if [ -z "${VAL}" ]; then
    echo "[ERROR] La variable ${VAR} está vacía en .env. Completala y volvé a ejecutar."
    exit 1
  fi
done

APP_DOMAIN="$(grep -E '^APP_DOMAIN=' .env | cut -d'=' -f2-)"
ADMIN_DOMAIN="$(grep -E '^ADMIN_DOMAIN=' .env | cut -d'=' -f2-)"

echo "[INFO] Construyendo y levantando contenedores para:"
echo "       App:   https://${APP_DOMAIN}"
echo "       Admin: https://${ADMIN_DOMAIN}"
echo ""

docker compose -f docker-compose.prod.yml --env-file .env up -d --build

echo ""
echo "[INFO] Estado de los servicios:"
docker compose -f docker-compose.prod.yml --env-file .env ps

echo ""
echo "[OK] Despliegue completado."
echo "     Asegurate de que los registros DNS A apunten a la IP pública de este VPS:"
echo "       ${APP_DOMAIN}"
echo "       ${ADMIN_DOMAIN}"
echo "     Caddy emitirá los certificados HTTPS automáticamente en unos segundos."
echo ""
