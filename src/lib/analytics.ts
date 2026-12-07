import type { Payment } from '@/types/api';
import { normalizeAssetCode } from './paymentFilter';

export interface AssetVolumeTotal {
  asset: string;
  totalAmount: number;
  count: number;
}

/**
 * Aggregates payment totals grouped by normalized Stellar asset code
 * (e.g., USDC, XLM, EURC), sorted by payment count descending.
 */
export function computeAssetBreakdown(payments: Payment[]): AssetVolumeTotal[] {
  const buckets = new Map<string, AssetVolumeTotal>();

  for (const payment of payments) {
    const asset = normalizeAssetCode(payment.asset);
    const amount = Number(payment.amount);
    const safeAmount = Number.isFinite(amount) ? amount : 0;

    const current = buckets.get(asset);
    if (current) {
      current.totalAmount += safeAmount;
      current.count += 1;
    } else {
      buckets.set(asset, { asset, totalAmount: safeAmount, count: 1 });
    }
  }

  return Array.from(buckets.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return b.totalAmount - a.totalAmount;
  });
}
