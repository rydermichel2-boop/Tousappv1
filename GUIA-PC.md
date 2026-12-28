# Usar tousapp como app en tu propia PC

Podés correr **tousapp** como una aplicación independiente en tu computadora (Windows, Mac o Linux), guardar todos los datos en tu propio disco y compartirla cuando quieras con usuarios o comercios reales.

## 1. Requisitos (una sola vez)
- Instalá **Node.js LTS** desde [https://nodejs.org/](https://nodejs.org/).

## 2. Iniciar en 1 clic
- **Windows:** hacé doble clic en `iniciar-tousapp.bat`.
- **Mac / Linux:** abrí terminal en la carpeta y ejecutá:
  ```bash
  chmod +x iniciar-tousapp.sh publicar-internet.sh
  ./iniciar-tousapp.sh
  ```

Qué hace automáticamente:
1. Crea `.env` si no existe.
2. Instala las dependencias la primera vez.
3. Levanta el servidor local en `http://localhost:3000`.
4. Abre **tousapp** en una ventana propia sin barra de navegador.

- **Panel administrador:** `http://localhost:3000/#admin` (la primera vez elegís tu contraseña para `rydermichel@gmail.com`).

## 3. Instalarla en tu escritorio o celular
- Entrá a **Ajustes** dentro de la app y tocá **Instalar app en esta PC** (o desde Chrome/Edge: menú ⋮ → *Instalar tousapp*).
- En iPhone/iPad: Safari → *Compartir* → *Agregar a inicio*.
- En Android: Chrome → *Instalar app*.

## 4. Probar con usuarios y comercios reales desde tu PC
- **Misma red WiFi:** desde otro celular en tu WiFi abrí `http://<IP-de-tu-PC>:3000`.
- **Por internet con HTTPS gratis (sin abrir puertos):**
  1. Dejá corriendo `iniciar-tousapp.bat` (o `./iniciar-tousapp.sh`).
  2. Instalá `cloudflared` (en Windows: `winget install --id Cloudflare.cloudflared`; en Mac: `brew install cloudflared`).
  3. Ejecutá `publicar-internet.bat` (o `./publicar-internet.sh`).
  4. Te devuelve una URL `https://....trycloudflare.com` lista para compartir con comercios de prueba (también podés conectarle tu dominio `tousapp.com.ar` en Cloudflare).

> **Tip de seguridad:** si vas a publicar tu PC a internet, definí primero `ADMIN_PASSCODE` en `.env` con una clave larga antes de abrir el túnel.

## 5. Backups de tus datos
- Todo se guarda en `data/tousapp-db.json`.
- Para hacer copia de seguridad, copiá ese archivo a otra carpeta o pendrive.
- Para volver a cero con datos de prueba, cerrá el servidor y borrá `data/tousapp-db.json`.
