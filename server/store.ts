import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  ActivityItem,
  AdminAuditEntry,
  AdminGlobalSettings,
  Business,
  BusinessPlanId,
  ChatThread,
  Contact,
  ModerationReport,
  PlanBillingRecord,
  SecurityNotice,
  VerificationRequest,
} from '../src/types.ts';
import {
  INITIAL_ACTIVITY,
  INITIAL_BUSINESSES,
  INITIAL_CHATS,
  INITIAL_CONTACTS,
  normalizeText,
} from '../src/data/mockData.ts';
import {
  ADMIN_OPERATOR_EMAIL,
  INITIAL_ADMIN_SETTINGS,
  INITIAL_AUDIT_LOG,
  INITIAL_BILLING_RECORDS,
  INITIAL_BUSINESS_PLANS,
  INITIAL_MODERATION_REPORTS,
  INITIAL_VERIFICATION_REQUESTS,
} from '../src/data/adminMockData.ts';
import {
  initPostgres,
  insertAuditToPostgres,
  isPostgresReady,
  persistStateToPostgres,
} from './postgres.ts';

export interface StoredUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  accountType: 'Persona' | 'Comercio';
  businessId?: string;
  createdAt: string;
  passwordSalt?: string;
  passwordHash?: string;
  failedLoginCount?: number;
  lockedUntil?: number;
}

export interface PublicUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  accountType: 'Persona' | 'Comercio';
  businessId?: string;
  createdAt: string;
}

export function sanitizeUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    accountType: user.accountType,
    businessId: user.businessId,
    createdAt: user.createdAt,
  };
}

export interface StoredSession {
  tokenHash: string;
  role: 'user' | 'admin';
  userId?: string;
  email: string;
  expiresAt: number;
}

export interface AdminCredentialState {
  email: string;
  salt?: string;
  hash?: string;
  claimedAt?: string;
}

export interface DatabaseSchema {
  version: number;
  users: StoredUser[];
  sessions: StoredSession[];
  adminAuth: AdminCredentialState;
  businesses: Business[];
  suspendedBusinessIds: string[];
  businessPlans: Record<string, BusinessPlanId>;
  chats: ChatThread[];
  contacts: Contact[];
  favorites: string[];
  activity: ActivityItem[];
  securityNotices: SecurityNotice[];
  verificationRequests: VerificationRequest[];
  moderationReports: ModerationReport[];
  billingRecords: PlanBillingRecord[];
  auditLog: AdminAuditEntry[];
  globalSettings: AdminGlobalSettings;
}

const DEFAULT_DATA_DIR = process.env.VERCEL ? '/tmp/tousapp-data' : 'data';
const DATA_ROOT = path.resolve(process.cwd(), process.env.DATA_DIR || DEFAULT_DATA_DIR);
const DB_FILE = path.resolve(DATA_ROOT, 'tousapp-db.json');

if (!DB_FILE.startsWith(DATA_ROOT + path.sep)) {
  throw new Error('Ruta de base de datos inválida.');
}

const DEFAULT_USERS: StoredUser[] = [
  {
    id: 'usr-mateo',
    name: 'Mateo Álvarez',
    phone: '+54 9 11 5520-1984',
    email: 'mateo@ejemplo.com.ar',
    accountType: 'Comercio',
    businessId: 'biz-fuego-grano',
    createdAt: '2026-12-20T10:00:00.000Z',
  },
];

function createSeedDatabase(): DatabaseSchema {
  return {
    version: 1,
    users: structuredClone(DEFAULT_USERS),
    sessions: [],
    adminAuth: {
      email: (process.env.ADMIN_EMAIL || ADMIN_OPERATOR_EMAIL).toLowerCase(),
    },
    businesses: structuredClone(INITIAL_BUSINESSES),
    suspendedBusinessIds: [],
    businessPlans: structuredClone(INITIAL_BUSINESS_PLANS),
    chats: structuredClone(INITIAL_CHATS),
    contacts: structuredClone(INITIAL_CONTACTS),
    favorites: ['biz-fuego-grano', 'biz-navaja-norte'],
    activity: structuredClone(INITIAL_ACTIVITY),
    securityNotices: [
      {
        id: 'sec-1',
        timestamp: '20 dic · 10:15',
        title: 'Alias verificado',
        detail: 'Se validó con passkey la configuración inicial de fuegoygrano.cafe.',
      },
    ],
    verificationRequests: structuredClone(INITIAL_VERIFICATION_REQUESTS),
    moderationReports: structuredClone(INITIAL_MODERATION_REPORTS),
    billingRecords: structuredClone(INITIAL_BILLING_RECORDS),
    auditLog: structuredClone(INITIAL_AUDIT_LOG),
    globalSettings: structuredClone(INITIAL_ADMIN_SETTINGS),
  };
}

let cachedDb: DatabaseSchema | null = null;
let storageBackend: 'postgres' | 'local-json' = 'local-json';
let pendingPgWrite: Promise<void> = Promise.resolve();

function ensureDataDir() {
  if (!fs.existsSync(DATA_ROOT)) {
    fs.mkdirSync(DATA_ROOT, { recursive: true });
  }
}

function hydrateParsedDb(parsed: DatabaseSchema): DatabaseSchema {
  const now = Date.now();
  parsed.sessions = (parsed.sessions || []).filter((s) => s.expiresAt > now);
  if (!parsed.adminAuth?.email) {
    parsed.adminAuth = { email: (process.env.ADMIN_EMAIL || ADMIN_OPERATOR_EMAIL).toLowerCase() };
  }
  return parsed;
}

export async function initPersistence(): Promise<'postgres' | 'local-json'> {
  const result = await initPostgres<DatabaseSchema>(() => createSeedDatabase());
  if (result.connected && result.data) {
    storageBackend = 'postgres';
    cachedDb = hydrateParsedDb(result.data);
    return storageBackend;
  }
  storageBackend = 'local-json';
  loadDb();
  return storageBackend;
}

export function getStorageBackend(): 'postgres' | 'local-json' {
  return isPostgresReady() ? 'postgres' : storageBackend;
}

export async function flushPendingSave(): Promise<void> {
  await pendingPgWrite.catch(() => {});
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    cachedDb = createSeedDatabase();
    saveDb(cachedDb);
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    cachedDb = hydrateParsedDb(parsed);
    return cachedDb;
  } catch {
    cachedDb = createSeedDatabase();
    saveDb(cachedDb);
    return cachedDb;
  }
}

export function saveDb(db: DatabaseSchema): void {
  cachedDb = db;
  if (isPostgresReady()) {
    const snapshot = db;
    pendingPgWrite = pendingPgWrite
      .then(() => persistStateToPostgres(snapshot))
      .catch(() => {
        console.warn('[postgres] State sync failed — retained in memory.');
      });
  }
  try {
    ensureDataDir();
    const tempFile = path.resolve(DATA_ROOT, `.tousapp-db.${process.pid}.tmp`);
    if (!tempFile.startsWith(DATA_ROOT + path.sep)) {
      throw new Error('Ruta temporal inválida.');
    }
    fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  } catch {
    if (!isPostgresReady()) {
      throw new Error('No se pudo persistir el almacenamiento local.');
    }
  }
}

export function hashSecret(secret: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

export function verifySecretHash(secret: string, salt: string, expectedHash: string): boolean {
  const actual = crypto.scryptSync(secret, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function createSessionToken(
  db: DatabaseSchema,
  role: 'user' | 'admin',
  email: string,
  userId?: string,
): string {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const ttlMs = role === 'admin' ? 1000 * 60 * 60 * 8 : 1000 * 60 * 60 * 24 * 7;
  const now = Date.now();
  db.sessions = [
    ...db.sessions.filter((s) => s.expiresAt > now),
    {
      tokenHash,
      role,
      userId,
      email: email.toLowerCase(),
      expiresAt: now + ttlMs,
    },
  ];
  saveDb(db);
  return rawToken;
}

export function findSessionByToken(
  db: DatabaseSchema,
  rawToken: string | undefined,
): StoredSession | null {
  if (!rawToken) return null;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = Date.now();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  return session ?? null;
}

export function revokeSessionToken(db: DatabaseSchema, rawToken: string | undefined): void {
  if (!rawToken) return;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
  saveDb(db);
}

export function revokeAllUserSessions(db: DatabaseSchema, userId: string): number {
  const before = db.sessions.length;
  db.sessions = db.sessions.filter((s) => !(s.role === 'user' && s.userId === userId));
  const revoked = before - db.sessions.length;
  saveDb(db);
  return revoked;
}

export function slugifyServer(input: string): string {
  return normalizeText(input)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizePhoneServer(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function nowArLabel(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hoy · ${hh}:${mm}`;
}

export function appendAudit(
  db: DatabaseSchema,
  operatorEmail: string,
  action: string,
  entity: string,
  detail: string,
) {
  const entry = {
    id: `AUD-${Math.floor(520 + Math.random() * 450)}`,
    timestamp: nowArLabel(),
    operatorEmail,
    action,
    entity,
    detail,
  };
  db.auditLog = [entry, ...db.auditLog];
  if (isPostgresReady()) {
    insertAuditToPostgres(entry).catch(() => {});
  }
}

export function getDbPath(): string {
  return DB_FILE;
}
