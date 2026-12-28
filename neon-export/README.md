# Exportación CSV para Neon (PostgreSQL)

Esta carpeta contiene los datos iniciales de **tousapp** en formato CSV (UTF-8, con encabezado), listos para importar en **Neon PostgreSQL**.

Por seguridad, **no se incluyen contraseñas, hashes, salts ni tokens de sesión**.

---

## Opción A: Backend Node.js actual (`server/postgres.ts`)

Si usás el backend actual de este proyecto (que guarda el estado en la tabla JSONB `tousapp_state`), solo necesitás importar `tousapp_state.csv`.

1. Creá la tabla en el **SQL Editor** de Neon (si todavía no se inicializó):

```sql
CREATE TABLE IF NOT EXISTS tousapp_state (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

2. Importá el archivo con `psql` usando la conexión **directa** (`DIRECT_URL`, sin `-pooler`):

```bash
psql "$DIRECT_URL" -c "\copy tousapp_state (id, payload, updated_at) FROM 'neon-export/tousapp_state.csv' WITH (FORMAT csv, HEADER true);"
```

> Nota: al no exportar contraseñas ni hashes, el administrador y los usuarios deberán establecer o restablecer su contraseña desde la app o mediante el flujo de bootstrap seguro al iniciar sesión por primera vez.

---

## Opción B: Esquema relacional con Prisma (`prisma/schema.prisma`)

1. Aplicá las migraciones en Neon usando `DIRECT_URL`:

```bash
npx prisma migrate deploy
```

2. Importá los CSV **en este orden exacto** (para respetar las claves foráneas). Usá `NULL ''` para que las columnas opcionales vacías se carguen como `NULL` en PostgreSQL:

```bash
psql "$DIRECT_URL" -c "\copy \"User\" (id,name,email,\"emailVerified\",phone,image,\"accountType\",role,\"businessId\",\"createdAt\",\"updatedAt\") FROM 'neon-export/User.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"Business\" (id,\"ownerId\",slug,name,rubro,tagline,description,city,neighborhood,verified,featured,suspended,\"planId\",\"coverImage\",\"createdAt\",\"updatedAt\") FROM 'neon-export/Business.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"Product\" (id,\"businessId\",name,description,\"priceArs\",stock,category,sizes,images,featured,\"createdAt\",\"updatedAt\") FROM 'neon-export/Product.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"Service\" (id,\"businessId\",name,description,\"priceArs\",\"durationMin\",\"depositAmount\",category,featured,\"createdAt\",\"updatedAt\") FROM 'neon-export/Service.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"ChatThread\" (id,\"businessId\",title,subtitle,\"ephemeralMode\",\"lastMessageAt\",\"createdAt\") FROM 'neon-export/ChatThread.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"Message\" (id,\"chatId\",\"senderId\",\"clientTempId\",\"senderRole\",text,\"createdAt\") FROM 'neon-export/Message.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"ActivityItem\" (id,\"userId\",\"businessId\",direction,kind,summary,\"totalAmount\",\"depositAmount\",status,\"createdAt\",\"updatedAt\") FROM 'neon-export/ActivityItem.csv' WITH (FORMAT csv, HEADER true, NULL '');"
psql "$DIRECT_URL" -c "\copy \"AuditLog\" (\"operatorEmail\",action,entity,detail,\"createdAt\") FROM 'neon-export/AuditLog.csv' WITH (FORMAT csv, HEADER true, NULL '');"
```

---

## Recomendación de conexiones en Neon

- **`DIRECT_URL`** (sin `-pooler`): usar para migraciones Prisma (`prisma migrate deploy`) y carga de CSV con `\copy`.
- **`DATABASE_URL`** (con `-pooler`, `sslmode=require&pgbouncer=true`): usar en el entorno de ejecución (Vercel / VPS).

---

## Archivos incluidos

| Archivo | Filas | Uso |
|---|---:|---|
| `tousapp_state.csv` | 1 | Snapshot JSONB para `server/postgres.ts` |
| `User.csv` | 2 | Usuarios iniciales (sin credenciales) |
| `Business.csv` | 7 | Comercios y servicios |
| `Product.csv` | 10 | Catálogo de productos (`sizes` e `images` como `text[]`) |
| `Service.csv` | 7 | Servicios reservables |
| `ChatThread.csv` | 4 | Hilos de chat |
| `Message.csv` | 7 | Mensajes iniciales |
| `ActivityItem.csv` | 4 | Pedidos y turnos de ejemplo |
| `AuditLog.csv` | 3 | Registro de auditoría inicial |
