@echo off
chcp 65001 >nul
title tousapp - Enlace publico (Cloudflare Tunnel)
cd /d "%~dp0"

echo.
echo ===================================================
echo   Compartir tousapp con usuarios y comercios reales
echo ===================================================
echo.

where cloudflared >nul 2>nul
if errorlevel 1 (
  echo [INFO] No se encontro cloudflared instalado.
  echo Instalalo gratis con PowerShell ejecutando:
  echo   winget install --id Cloudflare.cloudflared
  echo.
  echo Luego volve a ejecutar este archivo.
  pause
  exit /b 1
)

echo [INFO] Asegurate de tener abierto iniciar-tousapp.bat primero.
echo [INFO] Generando enlace HTTPS publico temporal hacia http://localhost:3000 ...
echo.
cloudflared tunnel --url http://localhost:3000
pause
