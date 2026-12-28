#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

BACKUP_DIR="${BACKUP_DIR:-/var/backups/tousapp}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

if [ -f ".env" ]; then
  POSTGRES_USER="$(grep -E '^POSTGRES_USER=' .env | cut -d'=' -f2- || echo 'tousapp')"
  POSTGRES_DB="$(grep -E '^POSTGRES_DB=' .env | cut -d'=' -f2- || echo 'tousapp')"
else
  POSTGRES_USER="tousapp"
  POSTGRES_DB="tousapp"
fi

# Backup del archivo local de la app dentro del volumen Docker
docker compose -f docker-compose.prod.yml exec -T app \
  cat /app/data/tousapp-db.json > "${BACKUP_DIR}/tousapp-db-${STAMP}.json"

# Backup de PostgreSQL
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" | gzip > "${BACKUP_DIR}/postgres-${STAMP}.sql.gz"

# Conservar los últimos 14 backups
ls -1t "${BACKUP_DIR}"/tousapp-db-*.json 2>/dev/null | tail -n +15 | xargs -r rm -f
ls -1t "${BACKUP_DIR}"/postgres-*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm -f

echo "[OK] Backup guardado en ${BACKUP_DIR} (${STAMP})"
