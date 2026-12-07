export type PaymentCategory = 'invoice' | 'retainer' | 'milestone' | 'general';

export interface ParsedPaymentMemo {
  cleanMemo: string;
  invoiceRef: string | null;
  category: PaymentCategory;
  badgeLabel: string | null;
}

const INVOICE_REGEX = /\b(?:invoice|inv)\s*[#:-]?\s*([A-Z0-9-]{2,16})\b/i;

/**
 * Extracts structured freelancer invoice references and work categories
 * from free-text Stellar payment memos (max 28 bytes on-chain).
 */
export function parsePaymentMemo(raw?: string | null): ParsedPaymentMemo {
  const cleanMemo = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!cleanMemo) {
    return {
      cleanMemo: '',
      invoiceRef: null,
      category: 'general',
      badgeLabel: null,
    };
  }

  const invoiceMatch = cleanMemo.match(INVOICE_REGEX);
  if (invoiceMatch) {
    const ref = invoiceMatch[1].toUpperCase();
    return {
      cleanMemo,
      invoiceRef: ref,
      category: 'invoice',
      badgeLabel: `INV #${ref}`,
    };
  }

  const lower = cleanMemo.toLowerCase();
  if (lower.includes('retainer')) {
    return {
      cleanMemo,
      invoiceRef: null,
      category: 'retainer',
      badgeLabel: 'Retainer',
    };
  }

  if (lower.includes('milestone') || lower.includes('sprint')) {
    return {
      cleanMemo,
      invoiceRef: null,
      category: 'milestone',
      badgeLabel: 'Milestone',
    };
  }

  return {
    cleanMemo,
    invoiceRef: null,
    category: 'general',
    badgeLabel: null,
  };
}
