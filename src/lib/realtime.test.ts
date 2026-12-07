import { describe, expect, it } from 'vitest';
import { computeReconnectDelayMs, mergeIncomingPayments } from './realtime';
import type { Payment } from '@/types/api';

const makePayment = (id: string, txHash: string, receivedAt: string): Payment => ({
  id,
  walletId: 'w1',
  txHash,
  fromAddress: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
  amount: '100',
  asset: 'XLM',
  receivedAt,
});

describe('realtime WebSocket helpers', () => {
  it('computes bounded exponential backoff delays', () => {
    expect(computeReconnectDelayMs(0, { baseMs: 1000, maxMs: 30_000 })).toBe(1000);
    expect(computeReconnectDelayMs(1, { baseMs: 1000, maxMs: 30_000 })).toBe(2000);
    expect(computeReconnectDelayMs(4, { baseMs: 1000, maxMs: 30_000 })).toBe(16_000);
    expect(computeReconnectDelayMs(10, { baseMs: 1000, maxMs: 30_000 })).toBe(30_000);
  });

  it('deduplicates incoming payments by txHash and orders newest-first', () => {
    const existing = [
      makePayment('p1', 'tx_1', '2026-12-01T10:00:00Z'),
      makePayment('p2', 'tx_2', '2026-12-01T09:00:00Z'),
    ];
    const incoming = [
      makePayment('p1_dup', 'tx_1', '2026-12-01T10:00:00Z'),
      makePayment('p3', 'tx_3', '2026-12-01T11:00:00Z'),
    ];

    const merged = mergeIncomingPayments(existing, incoming);
    expect(merged.map((p) => p.txHash)).toEqual(['tx_3', 'tx_1', 'tx_2']);
  });
});
