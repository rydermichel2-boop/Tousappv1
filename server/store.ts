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
import { normalizeText } from '../src/data/mockData.ts';
import {
  ADMIN_OPERATOR_EMAIL,
  INITIAL_ADMIN_SETTINGS,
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
  phoneVerified?: boolean;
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
  phoneVerified: boolean;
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
    phoneVerified: Boolean(user.phoneVerified),
    email: user.email,
    accountType: user.accountType,
    businessId: user.businessId,
    createdAt: user.createdAt,
  };
}

export interface StoredSmsOtp {
  id: string;
  phoneDigits: string;
  purpose: 'register' | 'login' | 'verify-phone';
  salt: string;
  codeHash: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
  maxAttempts: number;
}

export interface StoredSmsProof {
  tokenHash: string;
  phoneDigits: string;
  purpose: 'register' | 'login' | 'verify-phone';
  expiresAt: number;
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
  smsOtps: StoredSmsOtp[];
  smsProofs: StoredSmsProof[];
  smsCooldowns?: Record<string, number>;
}

const DEFAULT_DATA_DIR = process.env.VERCEL ? '/tmp/tousapp-data' : 'data';
const DATA_ROOT = path.resolve(process.cwd(), process.env.DATA_DIR || DEFAULT_DATA_DIR);
const DB_FILE = path.resolve(DATA_ROOT, 'tousapp-db.json');

if (!DB_FILE.startsWith(DATA_ROOT + path.sep)) {
  throw new Error('Ruta de base de datos inválida.');
}

export function createEmptyDatabase(): DatabaseSchema {
  return {
    version: 2,
    users: [],
    sessions: [],
    adminAuth: {
      email: (process.env.ADMIN_EMAIL || ADMIN_OPERATOR_EMAIL).toLowerCase(),
    },
    businesses: [],
    suspendedBusinessIds: [],
    businessPlans: {},
    chats: [],
    contacts: [],
    favorites: [],
    activity: [],
    securityNotices: [],
    verificationRequests: [],
    moderationReports: [],
    billingRecords: [],
    auditLog: [],
    globalSettings: structuredClone(INITIAL_ADMIN_SETTINGS),
    smsOtps: [],
    smsProofs: [],
    smsCooldowns: {},
  };
}

function createSeedDatabase(): DatabaseSchema {
  return createEmptyDatabase();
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
  parsed.users = parsed.users || [];
  parsed.sessions = (parsed.sessions || []).filter((s) => s.expiresAt > now);
  parsed.businesses = parsed.businesses || [];
  parsed.suspendedBusinessIds = parsed.suspendedBusinessIds || [];
  parsed.businessPlans = parsed.businessPlans || {};
  parsed.chats = parsed.chats || [];
  parsed.contacts = parsed.contacts || [];
  parsed.favorites = parsed.favorites || [];
  parsed.activity = parsed.activity || [];
  parsed.securityNotices = parsed.securityNotices || [];
  parsed.verificationRequests = parsed.verificationRequests || [];
  parsed.moderationReports = parsed.moderationReports || [];
  parsed.billingRecords = parsed.billingRecords || [];
  parsed.auditLog = parsed.auditLog || [];
  parsed.globalSettings = parsed.globalSettings || structuredClone(INITIAL_ADMIN_SETTINGS);
  parsed.smsOtps = (parsed.smsOtps || []).filter((o) => o.expiresAt > now);
  parsed.smsProofs = (parsed.smsProofs || []).filter((p) => p.expiresAt > now);
  const cooldowns = parsed.smsCooldowns || {};
  parsed.smsCooldowns = Object.fromEntries(
    Object.entries(cooldowns).filter(([, ts]) => typeof ts === 'number' && ts + SMS_RESEND_COOLDOWN_MS > now),
  );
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

export const SMS_OTP_TTL_MS = 5 * 60_000;
export const SMS_RESEND_COOLDOWN_MS = 45_000;
export const SMS_MAX_ATTEMPTS = 5;
export const SMS_PROOF_TTL_MS = 15 * 60_000;

export function getSmsResendWaitSeconds(
  db: DatabaseSchema,
  phoneDigits: string,
  purpose: 'register' | 'login' | 'verify-phone',
): number {
  const now = Date.now();
  const active = db.smsOtps.find(
    (o) => o.phoneDigits === phoneDigits && o.purpose === purpose && o.expiresAt > now,
  );
  const cooldownKey = `${purpose}:${phoneDigits}`;
  const markerSentAt = db.smsCooldowns?.[cooldownKey] || 0;
  const latestSentAt = Math.max(active?.lastSentAt || 0, markerSentAt);
  if (!latestSentAt) return 0;
  const remainingMs = latestSentAt + SMS_RESEND_COOLDOWN_MS - now;
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export function markSmsSentCooldown(
  db: DatabaseSchema,
  phoneDigits: string,
  purpose: 'register' | 'login' | 'verify-phone',
): void {
  const now = Date.now();
  const cooldowns = db.smsCooldowns || {};
  const cleaned = Object.fromEntries(
    Object.entries(cooldowns).filter(([, ts]) => typeof ts === 'number' && ts + SMS_RESEND_COOLDOWN_MS > now),
  );
  cleaned[`${purpose}:${phoneDigits}`] = now;
  db.smsCooldowns = cleaned;
  saveDb(db);
}

export function saveSmsOtpChallenge(
  db: DatabaseSchema,
  phoneDigits: string,
  purpose: 'register' | 'login' | 'verify-phone',
  code: string,
): StoredSmsOtp {
  const now = Date.now();
  const { salt, hash } = hashSecret(code);
  const record: StoredSmsOtp = {
    id: `otp-${now}-${crypto.randomBytes(4).toString('hex')}`,
    phoneDigits,
    purpose,
    salt,
    codeHash: hash,
    expiresAt: now + SMS_OTP_TTL_MS,
    lastSentAt: now,
    attempts: 0,
    maxAttempts: SMS_MAX_ATTEMPTS,
  };
  db.smsOtps = [
    record,
    ...db.smsOtps.filter(
      (o) => o.expiresAt > now && !(o.phoneDigits === phoneDigits && o.purpose === purpose),
    ),
  ];
  saveDb(db);
  return record;
}

export function verifySmsOtpChallenge(
  db: DatabaseSchema,
  phoneDigits: string,
  purpose: 'register' | 'login' | 'verify-phone',
  code: string,
): { ok: true } | { ok: false; reason: 'missing' | 'expired' | 'locked' | 'mismatch'; attemptsLeft: number } {
  const now = Date.now();
  db.smsOtps = db.smsOtps.filter((o) => o.expiresAt > now);
  const idx = db.smsOtps.findIndex(
    (o) => o.phoneDigits === phoneDigits && o.purpose === purpose,
  );
  if (idx === -1) {
    return { ok: false, reason: 'missing', attemptsLeft: 0 };
  }
  const challenge = db.smsOtps[idx];
  if (challenge.expiresAt <= now) {
    db.smsOtps.splice(idx, 1);
    saveDb(db);
    return { ok: false, reason: 'expired', attemptsLeft: 0 };
  }
  if (challenge.attempts >= challenge.maxAttempts) {
    db.smsOtps.splice(idx, 1);
    saveDb(db);
    return { ok: false, reason: 'locked', attemptsLeft: 0 };
  }
  const valid = verifySecretHash(code, challenge.salt, challenge.codeHash);
  if (!valid) {
    challenge.attempts += 1;
    const attemptsLeft = Math.max(0, challenge.maxAttempts - challenge.attempts);
    if (attemptsLeft === 0) {
      db.smsOtps.splice(idx, 1);
    }
    saveDb(db);
    return { ok: false, reason: attemptsLeft === 0 ? 'locked' : 'mismatch', attemptsLeft };
  }
  db.smsOtps.splice(idx, 1);
  saveDb(db);
  return { ok: true };
}

export function createSmsProofToken(
  db: DatabaseSchema,
  phoneDigits: string,
  purpose: 'register' | 'login' | 'verify-phone',
): string {
  const now = Date.now();
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  db.smsProofs = [
    {
      tokenHash,
      phoneDigits,
      purpose,
      expiresAt: now + SMS_PROOF_TTL_MS,
    },
    ...db.smsProofs.filter(
      (p) => p.expiresAt > now && !(p.phoneDigits === phoneDigits && p.purpose === purpose),
    ),
  ];
  saveDb(db);
  return rawToken;
}

export function consumeSmsProofToken(
  db: DatabaseSchema,
  rawToken: string,
  phoneDigits: string,
  purpose: 'register' | 'login' | 'verify-phone',
): boolean {
  const now = Date.now();
  db.smsProofs = db.smsProofs.filter((p) => p.expiresAt > now);
  if (!rawToken) return false;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const idx = db.smsProofs.findIndex(
    (p) =>
      timingSafeEqualString(p.tokenHash, tokenHash) &&
      p.phoneDigits === phoneDigits &&
      p.purpose === purpose,
  );
  if (idx === -1) return false;
  db.smsProofs.splice(idx, 1);
  saveDb(db);
  return true;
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
