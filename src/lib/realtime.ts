import type { Payment } from '@/types/api';

export interface BackoffOptions {
  baseMs?: number;
  maxMs?: number;
  jitterRatio?: number;
  random?: () => number;
}

/**
 * Computes bounded exponential reconnect delay with optional jitter for
 * mobile WebSocket connections to `/ws`.
 */
export function computeReconnectDelayMs(
  attempt: number,
  options: BackoffOptions = {},
): number {
  const baseMs = options.baseMs ?? 1000;
  const maxMs = options.maxMs ?? 30_000;
  const jitterRatio = options.jitterRatio ?? 0;
  const random = options.random ?? Math.random;

  const safeAttempt = Math.max(0, Math.floor(attempt));
  const raw = Math.min(maxMs, baseMs * Math.pow(2, safeAttempt));

  if (jitterRatio <= 0) return raw;

  const spread = raw * jitterRatio;
  const offset = (random() * 2 - 1) * spread;
  return Math.max(baseMs, Math.min(maxMs, Math.round(raw + offset)));
}

/**
 * Merges incoming realtime payments with the existing list, deduplicating by
 * `id` or `txHash` and sorting newest-first.
 */
export function mergeIncomingPayments(
  existing: Payment[],
  incoming: Payment[],
  maxItems = 100,
): Payment[] {
  const byKey = new Map<string, Payment>();

  for (const item of [...incoming, ...existing]) {
    const key = item.txHash || item.id;
    if (!byKey.has(key)) {
      byKey.set(key, item);
    }
  }

  return Array.from(byKey.values())
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime())
    .slice(0, maxItems);
}
