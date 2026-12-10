import { logger } from './logger.js';

let sentry = null;

export async function initMonitoring() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return { enabled: false };
  try {
    // Optional dependency: install @sentry/node in production to enable.
    const mod = await import('@sentry/node');
    mod.init({ dsn, environment: process.env.NODE_ENV || 'development', tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0) });
    sentry = mod;
    logger.info('monitoring.sentry.enabled');
    return { enabled: true };
  } catch (err) {
    logger.warn('monitoring.sentry.not_installed', { message: err?.message });
    return { enabled: false, reason: 'package-not-installed' };
  }
}

export function captureException(err, context = {}) {
  if (sentry?.captureException) {
    sentry.captureException(err, { extra: context });
  }
}