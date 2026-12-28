# Documentación Técnica — tousapp

**tousapp** es una aplicación de mensajería, comercios locales, pedidos, servicios y turnos para Argentina (moneda `ARS`), con panel de administración externo y arquitectura lista para funcionar en local, como app instalable en PC/móvil (PWA) o desplegada en un VPS con HTTPS.

---

## 1. Lenguajes y stack tecnológico

### Lenguaje principal
- **TypeScript** (`.ts` y `.tsx`) tanto en el **frontend** como en el **backend** (ejecutado sobre **Node.js 22**).

### Otros lenguajes del proyecto
- **HTML5** (`index.html`): estructura base, metadatos OpenGraph y configuración PWA.
- **CSS / Tailwind CSS v4** (`src/index.css`): estilos, tema claro/oscuro y diseño responsivo.
- **SQL (PostgreSQL + PostGIS)** (`db/schema.sql`): esquema relacional y geoespacial para producción.
- **Bash / Windows Batch** (`.sh` y `.bat`): lanzadores de PC, despliegue en VPS y backups automáticos.
- **YAML / Caddyfile / Dockerfile**: orquestación de contenedores, reverse proxy y SSL automático.

### Librerías y herramientas clave
| Capa | Tecnología | Versión en `package.json` | Uso |
| --- | --- | --- | --- |
| UI | **React** / **React DOM** | `19.0.1` | Componentes interactivos y estado |
| Bundler | **Vite** | `8.3.0` | Desarrollo rápido y build de producción |
| Estilos | **Tailwind CSS** (`@tailwindcss/vite`) | `4.3.3` | Sistema de diseño claro y oscuro |
| Íconos | **lucide-react** | `0.546.0` | Iconografía consistente |
| PWA | **vite-plugin-pwa** | `2.0.0` | Manifiesto, service worker, instalación PC/móvil y aviso offline |
| Backend | **Express** | `4.21.2` | API REST `/api/*`, estáticos en producción y middleware Vite en dev |
| Runtime TS | **tsx** / **esbuild** | `4.21.0` / `0.25.0` | Ejecución en dev y empaquetado del servidor en Docker |
| Tipado | **TypeScript** | `7.0.2` | Verificación estática (`npm run lint`) |
| DB local | Archivo JSON atómico (`fs` + `crypto`) | Nativo Node.js | Persistencia local en `data/tousapp-db.json` |
| DB prod | **PostgreSQL 16 + PostGIS 3.4** | Docker | Datos relacionales, índices únicos y ubicación |
| Caché prod | **Redis 7** | Docker | Sesiones y control de tráfico al escalar |
| Proxy prod | **Caddy 2** | Docker | Certificados HTTPS automáticos y cabeceras de seguridad |

---

## 2. Estructura del proyecto

```text
├── src/
│   ├── App.tsx                     # Orquestador principal, rutas (#admin / admin.*) y sincronización API
│   ├── main.tsx                    # Punto de entrada React
│   ├── index.css                   # Estilos globales y Tailwind v4
│   ├── types.ts                    # Interfaces y tipos compartidos
│   ├── components/
│   │   ├── AuthScreen.tsx          # Inicio de sesión y registro (teléfono, email, sucursales y slugs únicos)
│   │   ├── AuthModal.tsx           # Gestión de sesión / passkey dentro de Ajustes
│   │   ├── SearchView.tsx          # Búsqueda contextual, filtros y modo ahorro de datos
│   │   ├── ChatsView.tsx           # Mensajería, presupuestos, audios, efímeros y respuestas automáticas
│   │   ├── ContactsView.tsx        # Agenda de contactos y comercios
│   │   ├── ActivityView.tsx        # Pedidos, turnos, resumen diario, recordatorios y garantías
│   │   ├── SettingsView.tsx        # Panel del comercio, CSV, cobros alias/QR, planes, QR y PWA
│   │   ├── BusinessModal.tsx       # Ficha de comercio, enlace único, QR, lista de espera y reseñas
│   │   ├── CartDrawer.tsx          # Carrito de compras
│   │   ├── PaymentModal.tsx        # Pago con alias/QR, alerta 48 h y comprobante
│   │   ├── PromoteModal.tsx        # Destacar producto, servicio o comercio
│   │   ├── QrCodeSvg.tsx           # Generador QR local en SVG
│   │   ├── AdminLoginGate.tsx      # Acceso y configuración inicial de clave admin
│   │   ├── AdminDashboard.tsx      # Consola externa de administración
│   │   ├── AdminCharts.tsx         # Gráficos del panel admin
│   │   ├── PWAInstallButton.tsx    # Botón de instalación para PC, Android e iPhone
│   │   └── OfflineIndicator.tsx    # Banner flotante cuando se pierde conexión
│   ├── hooks/
│   │   ├── usePWAInstall.ts        # Detección de instalación y evento beforeinstallprompt
│   │   └── useOnlineStatus.ts      # Estado online/offline del navegador
│   ├── utils/
│   │   ├── api.ts                  # Cliente HTTP tipado (tokens solo en memoria JS)
│   │   └── authValidation.ts       # Validaciones de correo, teléfono, comercio/sucursal y slug
│   └── data/
│       ├── mockData.ts             # Datos semilla del catálogo, chats y planes
│       └── adminMockData.ts        # Datos semilla del panel administrador
├── server.ts                       # Servidor HTTP Express (compatible con Node 22 y esbuild)
├── server/
│   └── store.ts                    # Persistencia atómica JSON, scrypt, sesiones y auditoría
├── db/
│   └── schema.sql                  # Esquema PostgreSQL + PostGIS listo para producción
├── public/                         # Íconos PWA (SVG y PNG 180/192/512/maskable)
├── Dockerfile                      # Build multi-stage Node 22 Alpine (usuario no-root + healthcheck)
├── docker-compose.yml              # Stack Docker para pruebas locales
├── docker-compose.prod.yml         # Stack endurecido con Caddy, Postgres y Redis privados
├── Caddyfile                       # HTTPS automático y cabeceras de seguridad
├── deploy-vps.sh                   # Script de instalación y despliegue en VPS Ubuntu
├── backup-vps.sh                   # Backup de JSON y PostgreSQL (retención 14 días)
├── iniciar-tousapp.bat / .sh       # Arranque en 1 clic como app en PC propia
├── publicar-internet.bat / .sh     # Exposición HTTPS temporal con Cloudflare Tunnel
├── GUIA-PC.md                      # Guía rápida para usarla en PC propia
├── DESPLIEGUE-VPS.md               # Guía paso a paso para VPS y DNS
└── README.md                       # Resumen general de inicio rápido
```

---

## 3. API del servidor (`server.ts`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Público | Estado del servidor, modo y almacenamiento |
| `GET` | `/api/bootstrap` | Público / Usuario | Carga inicial sin exponer hashes ni credenciales |
| `POST` | `/api/auth/login` | Público (rate-limit) | Inicio de sesión por teléfono o correo; devuelve Bearer token |
| `POST` | `/api/auth/register` | Público (rate-limit) | Registro con validación de unicidad (email, teléfono, comercio/sucursal y slug) |
| `POST` | `/api/auth/logout` | Usuario | Revoca la sesión activa |
| `PUT` | `/api/workspace/sync` | Usuario | Sincroniza chats, actividad, favoritos y catálogo preservando flags admin |
| `POST` | `/api/reports` | Público / Usuario | Envía denuncia de comercio a moderación |
| `POST` | `/api/verifications` | Usuario | Solicita verificación de comercio |
| `POST` | `/api/billing/request` | Usuario | Solicita upgrade de plan o campaña destacada |
| `GET` | `/api/admin/status` | Público | Indica si la clave admin ya fue configurada |
| `POST` | `/api/admin/bootstrap` | Solo 1ra vez | Crea la clave admin inicial (`scrypt`) si no existe `ADMIN_PASSCODE` |
| `POST` | `/api/admin/login` | Admin (rate-limit) | Autenticación de administrador (timing-safe / `scrypt`) |
| `POST` | `/api/admin/logout` | Admin | Cierra la sesión administrativa |
| `GET` | `/api/admin/overview` | Admin | Datos completos de la consola administrativa |
| `PATCH` | `/api/admin/businesses/:id` | Admin | Verifica, suspende, cambia plan, destaca o limpia alerta de alias |
| `PATCH` | `/api/admin/verifications/:id` | Admin | Aprueba/rechaza verificación y marca documentación |
| `PATCH` | `/api/admin/reports/:id` | Admin | Resuelve o descarta reportes de moderación |
| `PATCH` | `/api/admin/billing/:id` | Admin | Aprueba o rechaza pagos y activa beneficios |
| `PATCH` | `/api/admin/settings` | Admin | Ajusta configuración global de la plataforma |

---

## 4. Seguridad y reglas de negocio

- **Cero secretos en el código:** contraseñas, `SESSION_SECRET` y `POSTGRES_PASSWORD` se definen por variables de entorno (`.env` con permisos `600`, ignorado por Git).
- **Contraseñas y sesiones:** clave admin cifrada con `scrypt` y sal aleatoria; tokens Bearer opacos de 32 bytes almacenados solo como hash `SHA-256` en servidor y únicamente en memoria JS en el navegador (nunca en `localStorage` ni `sessionStorage`).
- **Validación en el servidor:** no se permiten dos usuarios con el mismo email o teléfono, ni dos comercios con el mismo slug o nombre salvo que declaren una sucursal y barrio distintos. Los cambios de verificación/destacados están protegidos por `requireAdmin`.
- **Auditoría:** cada acción administrativa queda registrada (`auditLog` en local; tabla `audit_logs` inmutable mediante trigger en PostgreSQL).
- **Consola admin oculta:** sin enlaces visibles en la app de usuario; se abre en `#admin`, `?panel=admin` o automáticamente en cualquier subdominio `admin.*` (por ejemplo `admin.tousapp.com.ar`).
- **Red privada en VPS:** en `docker-compose.prod.yml` solo Caddy expone los puertos `80` y `443`; PostgreSQL y Redis quedan aislados dentro de la red interna de Docker.

---

## 5. Variables de entorno

| Variable | Uso |
| --- | --- |
| `APP_DOMAIN` | Dominio público principal (por defecto `tousapp.com.ar` en VPS) |
| `ADMIN_DOMAIN` | Subdominio del panel admin (por defecto `admin.tousapp.com.ar`) |
| `APP_URL` | URL completa pública con `https://` |
| `ACME_EMAIL` | Correo para emitir certificados HTTPS en Caddy / Let's Encrypt |
| `ADMIN_EMAIL` | Correo autorizado para la consola admin (`rydermichel@gmail.com`) |
| `ADMIN_PASSCODE` | Clave de administrador (obligatoria en VPS; opcional en local) |
| `SESSION_SECRET` | Secreto aleatorio para sesiones en producción |
| `DATA_DIR` | Carpeta de persistencia JSON local (por defecto `data`) |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | Credenciales PostgreSQL + PostGIS |
| `DATABASE_URL` | Cadena de conexión PostgreSQL |
| `REDIS_URL` | Cadena de conexión Redis |

---

## 6. Comandos principales

```bash
npm install        # Instalar dependencias
npm run dev        # Iniciar entorno local (Express + Vite en puerto 3000)
npm run build      # Compilar frontend + manifiesto y service worker PWA en dist/
npm run lint       # Verificar tipos TypeScript (tsc --noEmit)
npm start          # Iniciar servidor en modo producción (Node 22)
```

Guías complementarias incluidas en el proyecto:
- `README.md`: inicio rápido general y checklist de producción.
- `GUIA-PC.md`: ejecución en 1 clic en tu PC, instalación PWA y túnel Cloudflare.
- `DESPLIEGUE-VPS.md`: despliegue completo con Docker, Caddy HTTPS, DNS y backups diarios.

---

## 7. Camino para escalar a 100.000 usuarios

1. Reemplazar el adaptador `server/store.ts` por consultas parametrizadas a **PostgreSQL + PostGIS** usando `db/schema.sql`.
2. Mover el rate-limiting y las sesiones activas a **Redis**.
3. Incorporar **WebSockets** (en servidor persistente como VPS/ECS) para mensajería instantánea real y almacenamiento de archivos (comprobantes, fotos, audios) en object storage compatible con S3.
4. Proteger `admin.*` con **Cloudflare Access (Zero Trust + 2FA)** y sumar copias de seguridad automáticas fuera del servidor.
