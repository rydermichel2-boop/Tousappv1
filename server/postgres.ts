import { Pool } from 'pg';

let pool: Pool | null = null;
let ready = false;

function shouldUseSsl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get('sslmode');
    if (sslMode === 'disable') return false;
    if (sslMode === 'require' || sslMode === 'verify-full' || sslMode === 'verify-ca') return true;
    const host = parsed.hostname.toLowerCase();
    return !['localhost', '127.0.0.1', 'postgres', 'shared-postgres'].includes(host);
  } catch {
    return false;
  }
}

export function isPostgresReady(): boolean {
  return ready && pool !== null;
}

export async function initPostgres<T>(seedFactory: () => T): Promise<{
  connected: boolean;
  data: T | null;
}> {
  const connectionString = (process.env.DATABASE_URL || '').trim();
  if (!connectionString || connectionString.includes('REEMPLAZAR_PASSWORD')) {
    ready = false;
    return { connected: false, data: null };
  }

  try {
    if (!pool) {
      pool = new Pool({
        connectionString,
        max: 5,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 2500,
        ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: true } : undefined,
      });
      pool.on('error', () => {
        // Avoid crashing process on idle client errors in serverless environments
      });
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tousapp_state (
        id SMALLINT PRIMARY KEY CHECK (id = 1),
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tousapp_audit_log (
        id BIGSERIAL PRIMARY KEY,
        entry_id TEXT NOT NULL,
        operator_email TEXT NOT NULL,
        action TEXT NOT NULL,
        entity TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const existing = await pool.query<{ payload: T }>(
      'SELECT payload FROM tousapp_state WHERE id = $1 LIMIT 1',
      [1],
    );

    if (existing.rows.length > 0 && existing.rows[0].payload) {
      ready = true;
      return { connected: true, data: existing.rows[0].payload };
    }

    const seed = seedFactory();
    await pool.query(
      `INSERT INTO tousapp_state (id, payload, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id) DO NOTHING`,
      [1, JSON.stringify(seed)],
    );

    const reloaded = await pool.query<{ payload: T }>(
      'SELECT payload FROM tousapp_state WHERE id = $1 LIMIT 1',
      [1],
    );
    ready = true;
    return { connected: true, data: reloaded.rows[0]?.payload ?? seed };
  } catch {
    ready = false;
    if (pool) {
      await pool.end().catch(() => {});
      pool = null;
    }
    console.warn('[postgres] Database unavailable — using local JSON store fallback.');
    return { connected: false, data: null };
  }
}

export async function persistStateToPostgres(payload: unknown): Promise<void> {
  if (!ready || !pool) return;
  await pool.query(
    `INSERT INTO tousapp_state (id, payload, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE
       SET payload = EXCLUDED.payload,
           updated_at = NOW()`,
    [1, JSON.stringify(payload)],
  );
}

export async function insertAuditToPostgres(entry: {
  id: string;
  operatorEmail: string;
  action: string;
  entity: string;
  detail: string;
}): Promise<void> {
  if (!ready || !pool) return;
  await pool.query(
    `INSERT INTO tousapp_audit_log (entry_id, operator_email, action, entity, detail)
     VALUES ($1, $2, $3, $4, $5)`,
    [entry.id, entry.operatorEmail, entry.action, entry.entity, entry.detail],
  );
}
