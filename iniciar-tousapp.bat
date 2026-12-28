@echo off
chcp 65001 >nul
title tousapp - Inicio en tu PC
cd /d "%~dp0"

echo.
echo ==========================================
echo   Iniciando tousapp en tu computadora
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Node.js instalado.
  echo Descargalo desde https://nodejs.org/ ^(version LTS^) y volve a ejecutar este archivo.
  echo.
  pause
  exit /b 1
)

if not exist ".env" (
  if exist ".env.example" (
    copy ".env.example" ".env" >nul
    echo [INFO] Se creo el archivo .env a partir de .env.example.
  )
)

if not exist "node_modules" (
  echo [INFO] Instalando dependencias por primera vez...
  call npm install
  if errorlevel 1 (
    echo [ERROR] Fallo la instalacion de dependencias.
    pause
    exit /b 1
  )
)

echo [INFO] Levantando servidor local en http://localhost:3000 ...
start "tousapp Servidor" cmd /k "cd /d ""%~dp0"" && npm run dev"

echo [INFO] Esperando a que el servidor responda...
powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing http://127.0.0.1:3000/api/health -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Seconds 1 }; exit 1"

if errorlevel 1 (
  echo [AVISO] El servidor tardo mas de lo esperado. Abri http://localhost:3000 manualmente en unos segundos.
  pause
  exit /b 0
)

echo [OK] Abriendo tousapp como ventana de app...
set "OPENED=0"

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://localhost:3000
  set "OPENED=1"
) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app=http://localhost:3000
  set "OPENED=1"
) else if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:3000
  set "OPENED=1"
) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:3000
  set "OPENED=1"
)

if "%OPENED%"=="0" (
  start "" "http://localhost:3000"
)

echo.
echo Listo! No cierres la ventana "tousapp Servidor" mientras uses la app.
echo Panel administrador: http://localhost:3000/#admin
echo.
timeout /t 4 >nul
