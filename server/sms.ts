import crypto from 'crypto';

export type SmsPurpose = 'register' | 'login' | 'verify-phone';
export type SmsDeliveryMode = 'twilio-verify' | 'twilio' | 'webhook' | 'preview';

export function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function toE164Phone(phone: string): string {
  const trimmed = phone.trim();
  const digits = normalizePhoneDigits(trimmed);
  if (!digits) return '';
  if (trimmed.startsWith('+')) return `+${digits}`;
  return `+${digits}`;
}

export function isStrictE164(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

export function maskPhoneNumber(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(2, digits.length - 4))}${digits.slice(-4)}`;
}

function isBlockedWebhookHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h === '169.254.169.254' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  const parts = h.split('.').map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  return false;
}

export function getSmsProviderStatus(): {
  provider: SmsDeliveryMode;
  configured: boolean;
  previewAvailable: boolean;
} {
  const hasTwilioVerify = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID,
  );
  if (hasTwilioVerify) {
    return { provider: 'twilio-verify', configured: true, previewAvailable: false };
  }

  const hasTwilio = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER,
  );
  if (hasTwilio) {
    return { provider: 'twilio', configured: true, previewAvailable: false };
  }

  const webhookUrl = (process.env.SMS_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    return { provider: 'webhook', configured: true, previewAvailable: false };
  }

  const previewAllowed =
    process.env.NODE_ENV !== 'production' || process.env.SMS_PREVIEW_MODE === 'true';
  return {
    provider: 'preview',
    configured: previewAllowed,
    previewAvailable: previewAllowed,
  };
}

function getTwilioAuthHeader(): string {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  return `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`;
}

export async function sendTwilioVerifyOtp(phone: string): Promise<void> {
  const serviceSid = (process.env.TWILIO_VERIFY_SERVICE_SID || '').trim();
  const to = toE164Phone(phone);
  if (!isStrictE164(to)) {
    throw new Error('Ingresá un número de teléfono en formato internacional E.164 (ej. +5491112345678).');
  }
  if (!serviceSid || !/^VA[a-zA-Z0-9]{32}$/.test(serviceSid)) {
    throw new Error('Configuración de Twilio Verify inválida en el servidor.');
  }

  const endpoint = `https://verify.twilio.com/v2/Services/${encodeURIComponent(serviceSid)}/Verifications`;
  const form = new URLSearchParams({ To: to, Channel: 'sms' });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: getTwilioAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
    signal: AbortSignal.timeout(10_000),
  });

  if (res.status === 429) {
    throw new Error('Superaste el límite temporal de envíos SMS. Probá más tarde.');
  }
  if (!res.ok) {
    throw new Error('No se pudo enviar el código SMS. Revisá el número en formato E.164.');
  }
}

export async function checkTwilioVerifyOtp(
  phone: string,
  code: string,
): Promise<{ approved: boolean; status: 'approved' | 'mismatch' | 'expired' | 'locked' }> {
  const serviceSid = (process.env.TWILIO_VERIFY_SERVICE_SID || '').trim();
  const to = toE164Phone(phone);
  if (!isStrictE164(to) || !/^\d{6}$/.test(code)) {
    return { approved: false, status: 'mismatch' };
  }
  if (!serviceSid || !/^VA[a-zA-Z0-9]{32}$/.test(serviceSid)) {
    throw new Error('Configuración de Twilio Verify inválida en el servidor.');
  }

  const endpoint = `https://verify.twilio.com/v2/Services/${encodeURIComponent(serviceSid)}/VerificationCheck`;
  const form = new URLSearchParams({ To: to, Code: code });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: getTwilioAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
    signal: AbortSignal.timeout(10_000),
  });

  if (res.status === 404) {
    return { approved: false, status: 'expired' };
  }
  if (res.status === 429) {
    return { approved: false, status: 'locked' };
  }
  if (!res.ok) {
    throw new Error('No se pudo validar el código SMS en este momento.');
  }

  const payload = (await res.json().catch(() => ({}))) as { status?: string; valid?: boolean };
  if (payload.status === 'approved' && payload.valid !== false) {
    return { approved: true, status: 'approved' };
  }
  if (payload.status === 'max_attempts_reached') {
    return { approved: false, status: 'locked' };
  }
  if (payload.status === 'expired' || payload.status === 'canceled') {
    return { approved: false, status: 'expired' };
  }
  return { approved: false, status: 'mismatch' };
}

export async function dispatchSmsOtp(
  phone: string,
  code: string,
  purpose: SmsPurpose,
): Promise<{ delivery: SmsDeliveryMode; previewCode?: string }> {
  const status = getSmsProviderStatus();
  const to = toE164Phone(phone);
  const purposeText =
    purpose === 'register'
      ? 'verificar tu registro'
      : purpose === 'login'
        ? 'iniciar sesión'
        : 'verificar tu teléfono';
  const bodyText = `Tu código de verificación tousapp para ${purposeText} es: ${code}. Vence en 5 minutos. No lo compartas con nadie.`;

  if (status.provider === 'twilio-verify') {
    await sendTwilioVerifyOtp(to);
    return { delivery: 'twilio-verify' };
  }

  if (status.provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
    const from = process.env.TWILIO_FROM_NUMBER!.trim();
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
    const form = new URLSearchParams({ To: to, From: from, Body: bodyText });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: getTwilioAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error('No se pudo enviar el SMS a través del proveedor.');
    }
    return { delivery: 'twilio' };
  }

  if (status.provider === 'webhook') {
    const rawUrl = (process.env.SMS_WEBHOOK_URL || '').trim();
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new Error('Configuración de proveedor SMS inválida.');
    }
    if (parsed.protocol !== 'https:' || isBlockedWebhookHost(parsed.hostname)) {
      throw new Error('La URL del proveedor SMS debe usar HTTPS público.');
    }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.SMS_WEBHOOK_TOKEN) {
      headers.Authorization = `Bearer ${process.env.SMS_WEBHOOK_TOKEN.trim()}`;
    }
    const res = await fetch(parsed.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify({ to, message: bodyText, code, purpose }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error('El proveedor SMS rechazó el envío.');
    }
    return { delivery: 'webhook' };
  }

  if (status.previewAvailable) {
    return { delivery: 'preview', previewCode: code };
  }

  throw new Error(
    'El envío de SMS no está configurado en el servidor. Configurá TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN y TWILIO_VERIFY_SERVICE_SID.',
  );
}
