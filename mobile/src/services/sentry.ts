import * as Sentry from '@sentry/react-native';

let initialized = false;

export function initMobileSentry(): void {
  if (initialized) return;
  const dsn = (process.env.EXPO_PUBLIC_SENTRY_DSN || '').trim();
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: process.env.EXPO_PUBLIC_APP_ENV || 'development',
    tracesSampleRate: 0.2,
    sendDefaultPii: false,
  });
  initialized = true;
}

export function captureMobileError(error: unknown): void {
  if (!initialized) return;
  Sentry.captureException(error);
}
