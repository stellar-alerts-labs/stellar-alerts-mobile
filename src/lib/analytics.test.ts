import { describe, expect, it } from 'vitest';
import { computeAssetBreakdown } from './analytics';
import type { Payment } from '@/types/api';

const sample: Payment[] = [
  {
    id: '1',
    walletId: 'w1',
    txHash: 't1',
    fromAddress: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
    amount: '500',
    asset: 'USDC',
    receivedAt: '2026-12-01T10:00:00Z',
  },
  {
    id: '2',
    walletId: 'w1',
    txHash: 't2',
    fromAddress: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
    amount: '250.5',
    asset: 'native',
    receivedAt: '2026-12-01T11:00:00Z',
  },
  {
    id: '3',
    walletId: 'w1',
    txHash: 't3',
    fromAddress: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
    amount: '750',
    asset: 'USDC',
    receivedAt: '2026-12-01T12:00:00Z',
  },
];

describe('computeAssetBreakdown', () => {
  it('groups normalized assets and sums totals accurately', () => {
    const result = computeAssetBreakdown(sample);
    expect(result).toEqual([
      { asset: 'USDC', totalAmount: 1250, count: 2 },
      { asset: 'XLM', totalAmount: 250.5, count: 1 },
    ]);
  });

  it('returns an empty array for empty input', () => {
    expect(computeAssetBreakdown([])).toEqual([]);
  });
});
