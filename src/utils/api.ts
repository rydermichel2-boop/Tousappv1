let userTokenMem: string | null = null;
let adminTokenMem: string | null = null;

export function setUserToken(token: string | null) {
  userTokenMem = token;
}

export function setAdminToken(token: string | null) {
  adminTokenMem = token;
}

export function getAdminToken(): string | null {
  return adminTokenMem;
}

export function getUserToken(): string | null {
  return userTokenMem;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<{ ok: boolean; status: number; data: T }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  let data = {} as T;
  try {
    data = (await res.json()) as T;
  } catch {
    // empty body
  }
  return { ok: res.ok, status: res.status, data };
}

export const api = {
  bootstrap: () => requestJson<Record<string, unknown>>('/api/bootstrap', { method: 'GET' }, userTokenMem),

  accountStatus: (identifier: string) =>
    requestJson<{ exists?: boolean; needsPasswordSetup?: boolean; error?: string }>(
      '/api/auth/account-status',
      { method: 'POST', body: JSON.stringify({ identifier }) },
    ),

  claimPassword: (identifier: string, password: string) =>
    requestJson<{ token?: string; user?: Record<string, unknown>; error?: string }>(
      '/api/auth/claim-password',
      { method: 'POST', body: JSON.stringify({ identifier, password }) },
    ),

  smsStatus: () =>
    requestJson<{
      enabled: boolean;
      codeLength: number;
      ttlSec: number;
      resendCooldownSec: number;
      provider: 'twilio' | 'webhook' | 'preview';
      configured: boolean;
      previewAvailable: boolean;
    }>('/api/auth/sms/status', { method: 'GET' }),

  sendSmsCode: (phone: string, purpose: 'register' | 'login' | 'verify-phone') =>
    requestJson<{
      ok?: boolean;
      maskedPhone?: string;
      expiresInSec?: number;
      resendAfterSec?: number;
      delivery?: 'twilio' | 'webhook' | 'preview';
      previewCode?: string;
      retryAfterSec?: number;
      error?: string;
    }>(
      '/api/auth/sms/send',
      { method: 'POST', body: JSON.stringify({ phone, purpose }) },
      purpose === 'verify-phone' ? userTokenMem : null,
    ),

  verifySmsCode: (phone: string, code: string, purpose: 'register' | 'login' | 'verify-phone') =>
    requestJson<{
      ok?: boolean;
      verified?: boolean;
      smsProofToken?: string;
      token?: string;
      user?: Record<string, unknown>;
      attemptsLeft?: number;
      error?: string;
    }>(
      '/api/auth/sms/verify',
      { method: 'POST', body: JSON.stringify({ phone, code, purpose }) },
      purpose === 'verify-phone' ? userTokenMem : null,
    ),

  login: (identifier: string, password: string) =>
    requestJson<{
      token?: string;
      user?: Record<string, unknown>;
      needsPasswordSetup?: boolean;
      error?: string;
    }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),

  me: () =>
    requestJson<{ user?: Record<string, unknown>; activeSessions?: number; error?: string }>(
      '/api/auth/me',
      { method: 'GET' },
      userTokenMem,
    ),

  changePassword: (currentPassword: string, newPassword: string) =>
    requestJson<{ ok?: boolean; token?: string; error?: string }>(
      '/api/auth/change-password',
      { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) },
      userTokenMem,
    ),

  logoutAll: () =>
    requestJson<{ ok?: boolean; revoked?: number; error?: string }>(
      '/api/auth/logout-all',
      { method: 'POST' },
      userTokenMem,
    ),

  register: (payload: Record<string, unknown>) =>
    requestJson<{
      token?: string;
      user?: Record<string, unknown>;
      business?: Record<string, unknown>;
      error?: string;
    }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  logout: () => requestJson('/api/auth/logout', { method: 'POST' }, userTokenMem),

  syncWorkspace: (payload: Record<string, unknown>) =>
    requestJson('/api/workspace/sync', { method: 'PUT', body: JSON.stringify(payload) }, userTokenMem),

  submitReport: (payload: { businessId: string; reporterName: string; reason?: string; detail?: string }) =>
    requestJson<{ report?: Record<string, unknown>; error?: string }>(
      '/api/reports',
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  submitVerification: (payload: { businessId: string; ownerName: string; cuitOrDni?: string }) =>
    requestJson<{ request?: Record<string, unknown>; error?: string }>(
      '/api/verifications',
      { method: 'POST', body: JSON.stringify(payload) },
      userTokenMem,
    ),

  requestBillingPlan: (payload: { businessId: string; planName: string }) =>
    requestJson<{ record?: Record<string, unknown>; error?: string }>(
      '/api/billing/request',
      { method: 'POST', body: JSON.stringify(payload) },
      userTokenMem,
    ),

  adminStatus: () =>
    requestJson<{ configured: boolean; envOverride: boolean; adminEmail: string }>('/api/admin/status'),

  adminBootstrap: (email: string, password: string) =>
    requestJson<{ token?: string; adminEmail?: string; error?: string }>(
      '/api/admin/bootstrap',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    ),

  adminLogin: (email: string, password: string) =>
    requestJson<{ token?: string; adminEmail?: string; error?: string }>(
      '/api/admin/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    ),

  adminLogout: () => requestJson('/api/admin/logout', { method: 'POST' }, adminTokenMem),

  adminOverview: () =>
    requestJson<Record<string, unknown>>('/api/admin/overview', { method: 'GET' }, adminTokenMem),

  adminBusinessAction: (id: string, body: Record<string, unknown>) =>
    requestJson<Record<string, unknown>>(
      `/api/admin/businesses/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      adminTokenMem,
    ),

  adminVerificationAction: (id: string, body: Record<string, unknown>) =>
    requestJson<Record<string, unknown>>(
      `/api/admin/verifications/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      adminTokenMem,
    ),

  adminReportAction: (id: string, body: Record<string, unknown>) =>
    requestJson<Record<string, unknown>>(
      `/api/admin/reports/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      adminTokenMem,
    ),

  adminBillingAction: (id: string, body: Record<string, unknown>) =>
    requestJson<Record<string, unknown>>(
      `/api/admin/billing/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      adminTokenMem,
    ),

  adminUpdateSettings: (patch: Record<string, unknown>) =>
    requestJson<Record<string, unknown>>(
      '/api/admin/settings',
      { method: 'PATCH', body: JSON.stringify(patch) },
      adminTokenMem,
    ),
};
