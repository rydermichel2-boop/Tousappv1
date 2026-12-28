#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo ""
echo "=========================================="
echo "  Iniciando tousapp en tu computadora"
echo "=========================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] No se encontró Node.js instalado."
  echo "Descargalo desde https://nodejs.org/ (versión LTS) y volvé a ejecutar este script."
  exit 1
fi

if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  cp ".env.example" ".env"
  echo "[INFO] Se creó .env a partir de .env.example."
fi

if [ ! -d "node_modules" ]; then
  echo "[INFO] Instalando dependencias por primera vez..."
  npm install
fi

SERVER_PID=""
cleanup() {
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    echo ""
    echo "[INFO] Cerrando servidor tousapp..."
    kill "$SERVER_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

echo "[INFO] Levantando servidor local en http://localhost:3000 ..."
npm run dev &
SERVER_PID=$!

for _ in $(seq 1 30); do
  if curl -sf http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "[OK] tousapp está lista:"
echo "     App:   http://localhost:3000"
echo "     Admin: http://localhost:3000/#admin"
echo ""

if command -v open >/dev/null 2>&1; then
  if [ -d "/Applications/Google Chrome.app" ]; then
    open -na "Google Chrome" --args --app="http://localhost:3000"
  else
    open "http://localhost:3000"
  fi
elif command -v google-chrome >/dev/null 2>&1; then
  google-chrome --app="http://localhost:3000" >/dev/null 2>&1 &
elif command -v chromium >/dev/null 2>&1; then
  chromium --app="http://localhost:3000" >/dev/null 2>&1 &
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:3000" >/dev/null 2>&1 &
fi

echo "Presioná Ctrl+C para detener el servidor."
wait "$SERVER_PID"
