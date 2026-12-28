import crypto from 'crypto';

export type SmsPurpose = 'register' | 'login' | 'verify-phone';
export type SmsDeliveryMode = 'twilio' | 'webhook' | 'preview';

export function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function toE164Phone(phone: string): string {
  const trimmed = phone.trim();
  const digits = normalizePhoneDigits(trimmed);
  if (trimmed.startsWith('+')) return `+${digits}`;
  if (digits.startsWith('54') && digits.length >= 12) return `+${digits}`;
  return `+${digits}`;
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

  if (status.provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
    const token = process.env.TWILIO_AUTH_TOKEN!.trim();
    const from = process.env.TWILIO_FROM_NUMBER!.trim();
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const form = new URLSearchParams({ To: to, From: from, Body: bodyText });

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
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
    'El envío de SMS no está configurado en el servidor. Agregá TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN y TWILIO_FROM_NUMBER.',
  );
}
