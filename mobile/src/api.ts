import * as SecureStore from 'expo-secure-store';
import { ActivityItem, Business, ChatThread, UserSession } from './types';

export const APP_DOMAIN = 'tousapp.com.ar';
const RAW_API_BASE = (process.env.EXPO_PUBLIC_API_URL || `https://${APP_DOMAIN}`).replace(/\/+$/, '');
const IS_DEV = typeof __DEV__ !== 'undefined' ? __DEV__ : false;
export const API_BASE =
  !IS_DEV && RAW_API_BASE.startsWith('http://') && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(RAW_API_BASE)
    ? `https://${RAW_API_BASE.slice('http://'.length)}`
    : RAW_API_BASE;

const TOKEN_KEY = 'tousapp_user_token';
const REQUEST_TIMEOUT_MS = 15_000;
let memoryToken: string | null = null;

export async function getStoredToken(): Promise<string | null> {
  if (memoryToken) return memoryToken;
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    memoryToken = token;
    return token;
  } catch {
    return null;
  }
}

export async function saveStoredToken(token: string | null): Promise<void> {
  memoryToken = token;
  try {
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // Fallback to in-memory session when SecureStore is unavailable (e.g. web preview)
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: T; error?: string }> {
  const token = await getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: data as T,
        error: typeof data?.error === 'string' ? data.error : 'Error de servidor',
      };
    }
    return { ok: true, status: res.status, data: data as T };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: {} as T,
      error: aborted
        ? 'La conexión tardó demasiado. Intentá nuevamente.'
        : `No se pudo conectar con ${API_BASE}. Revisá tu conexión.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface BootstrapResponse {
  businesses: Business[];
  chats: ChatThread[];
  activity: ActivityItem[];
  favorites: string[];
  registeredUsers: UserSession[];
}

interface RawServerMessage {
  id: string;
  sender?: string;
  senderName?: string;
  text?: string;
  timestamp?: string;
}

interface RawServerChat {
  id: string;
  businessId?: string;
  businessName?: string;
  businessRubro?: string;
  title?: string;
  subtitle?: string;
  lastTimestamp?: string;
  unread?: number;
  unreadCount?: number;
  messages?: RawServerMessage[];
}

interface RawServerActivity {
  id: string;
  kind: 'pedido' | 'turno';
  businessId: string;
  businessName: string;
  title?: string;
  summary?: string;
  detail?: string;
  counterpartyName?: string;
  amount?: number;
  totalAmount?: number;
  status: string;
  createdAt?: string | number;
  dateLabel?: string;
}

function normalizeServerChat(raw: RawServerChat): ChatThread {
  return {
    id: raw.id,
    businessId: raw.businessId || '',
    businessName: raw.businessName || raw.title || 'Conversación',
    businessRubro: raw.businessRubro || raw.subtitle || 'Chat',
    lastTimestamp: raw.lastTimestamp || '',
    unread: typeof raw.unread === 'number' ? raw.unread : raw.unreadCount || 0,
    messages: (raw.messages || []).map((m) => ({
      id: m.id,
      sender:
        m.sender === 'me' || m.sender === 'user'
          ? 'user'
          : m.sender === 'auto'
            ? 'auto'
            : m.sender === 'system'
              ? 'system'
              : 'business',
      senderName: m.senderName || (m.sender === 'me' || m.sender === 'user' ? 'Yo' : raw.title || 'Comercio'),
      text: m.text || '',
      timestamp: m.timestamp || '',
    })),
  };
}

function normalizeServerActivity(raw: RawServerActivity): ActivityItem {
  return {
    id: raw.id,
    kind: raw.kind,
    businessId: raw.businessId,
    businessName: raw.businessName,
    title: raw.title || raw.summary || raw.businessName,
    detail: raw.detail || (raw.counterpartyName ? `Con ${raw.counterpartyName}` : raw.kind),
    amount: typeof raw.amount === 'number' ? raw.amount : raw.totalAmount || 0,
    status: raw.status,
    createdAt: raw.dateLabel || (typeof raw.createdAt === 'string' ? raw.createdAt : 'Hoy'),
  };
}

function serializeChatForServer(chat: ChatThread) {
  const initials = (chat.businessName || 'TA')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
  return {
    id: chat.id,
    title: chat.businessName,
    subtitle: chat.businessRubro,
    initials: initials || 'TA',
    avatarTone: 'from-[#5B3DF5] to-[#A21CAF]',
    isBusiness: Boolean(chat.businessId),
    businessId: chat.businessId || undefined,
    e2eeStatus: 'e2ee',
    lastTimestamp: chat.lastTimestamp,
    unreadCount: chat.unread,
    messages: chat.messages.map((m) => ({
      id: m.id,
      sender:
        m.sender === 'user'
          ? 'me'
          : m.sender === 'auto'
            ? 'auto'
            : m.sender === 'system'
              ? 'system'
              : 'other',
      senderName: m.senderName,
      text: m.text,
      timestamp: m.timestamp,
    })),
  };
}

function serializeActivityForServer(item: ActivityItem) {
  return {
    id: item.id,
    direction: 'compra',
    kind: item.kind,
    businessId: item.businessId,
    businessName: item.businessName,
    counterpartyName: item.businessName,
    summary: item.title,
    totalAmount: item.amount,
    status: item.status,
    createdAt: Date.now(),
    dateLabel: item.createdAt,
  };
}

export const mobileApi = {
  bootstrap: async (): Promise<{
    ok: boolean;
    status: number;
    data: BootstrapResponse;
    error?: string;
  }> => {
    const res = await request<{
      businesses?: Business[];
      chats?: RawServerChat[];
      activity?: RawServerActivity[];
      favorites?: string[];
      registeredUsers?: UserSession[];
    }>('/api/bootstrap');

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: { businesses: [], chats: [], activity: [], favorites: [], registeredUsers: [] },
        error: res.error,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: {
        businesses: res.data.businesses || [],
        chats: (res.data.chats || []).map(normalizeServerChat),
        activity: (res.data.activity || []).map(normalizeServerActivity),
        favorites: res.data.favorites || [],
        registeredUsers: res.data.registeredUsers || [],
      },
    };
  },

  accountStatus: (identifier: string) =>
    request<{ exists?: boolean; needsPasswordSetup?: boolean }>('/api/auth/account-status', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  claimPassword: (identifier: string, password: string) =>
    request<{ token: string; user: UserSession }>('/api/auth/claim-password', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  login: (identifier: string, password: string) =>
    request<{ token: string; user: UserSession; needsPasswordSetup?: boolean }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  me: () =>
    request<{ user: UserSession; activeSessions: number }>('/api/auth/me', {
      method: 'GET',
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean; token: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  smsStatus: () =>
    request<{
      enabled: boolean;
      codeLength: number;
      ttlSec: number;
      resendCooldownSec: number;
      provider: 'twilio-verify' | 'twilio' | 'webhook' | 'preview';
      configured: boolean;
      previewAvailable: boolean;
    }>('/api/auth/sms/status', { method: 'GET' }),

  sendSmsCode: (phone: string, purpose: 'register' | 'login' | 'verify-phone') =>
    request<{
      ok: boolean;
      maskedPhone: string;
      expiresInSec: number;
      resendAfterSec: number;
      delivery: 'twilio-verify' | 'twilio' | 'webhook' | 'preview';
      previewCode?: string;
      retryAfterSec?: number;
    }>('/api/auth/sms/send', {
      method: 'POST',
      body: JSON.stringify({ phone, purpose }),
    }),

  verifySmsCode: (
    phone: string,
    code: string,
    purpose: 'register' | 'login' | 'verify-phone',
  ) =>
    request<{
      ok: boolean;
      verified: boolean;
      smsProofToken?: string;
      token?: string;
      user?: UserSession;
      attemptsLeft?: number;
    }>('/api/auth/sms/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, code, purpose }),
    }),

  register: (payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
    smsProofToken: string;
    accountType: 'Persona' | 'Comercio';
    businessData?: {
      businessName: string;
      rubro: string;
      city: string;
      neighborhood: string;
      isNewBranch: boolean;
      branchName?: string;
      slug: string;
    };
  }) =>
    request<{ token: string; user: UserSession; business?: Business }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  logoutAll: () =>
    request<{ ok: boolean; revoked: number }>('/api/auth/logout-all', { method: 'POST' }),

  syncWorkspace: (payload: {
    chats?: ChatThread[];
    activity?: ActivityItem[];
    favorites?: string[];
    businesses?: Business[];
  }) =>
    request<{ ok: boolean }>('/api/workspace/sync', {
      method: 'PUT',
      body: JSON.stringify({
        ...(payload.chats ? { chats: payload.chats.map(serializeChatForServer) } : {}),
        ...(payload.activity ? { activity: payload.activity.map(serializeActivityForServer) } : {}),
        ...(payload.favorites ? { favorites: payload.favorites } : {}),
        ...(payload.businesses ? { businesses: payload.businesses } : {}),
      }),
    }),
};
