#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo ""
echo "==================================================="
echo "  Compartir tousapp con usuarios y comercios reales"
echo "==================================================="
echo ""

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "[INFO] No se encontró cloudflared instalado."
  echo "Instalalo gratis en macOS con: brew install cloudflared"
  echo "En Linux revisá: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
  exit 1
fi

echo "[INFO] Asegurate de tener corriendo ./iniciar-tousapp.sh en otra terminal."
echo "[INFO] Generando enlace HTTPS público hacia http://localhost:3000 ..."
echo ""
cloudflared tunnel --url http://localhost:3000
