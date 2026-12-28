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

export const mobileApi = {
  bootstrap: () => request<BootstrapResponse>('/api/bootstrap'),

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

  register: (payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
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
      body: JSON.stringify(payload),
    }),
};
