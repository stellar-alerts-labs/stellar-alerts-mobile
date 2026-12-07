import { describe, expect, it } from 'vitest';
import { parsePaymentMemo } from './memo';

describe('parsePaymentMemo', () => {
  it('extracts invoice numbers across common freelancer formats', () => {
    expect(parsePaymentMemo('Invoice #1048 — Mobile UI Sprint')).toMatchObject({
      invoiceRef: '1048',
      category: 'invoice',
      badgeLabel: 'INV #1048',
    });
    expect(parsePaymentMemo('INV-2026-09')).toMatchObject({
      invoiceRef: '2026-09',
      category: 'invoice',
      badgeLabel: 'INV #2026-09',
    });
  });

  it('classifies retainer and milestone memos cleanly', () => {
    expect(parsePaymentMemo('November Retainer')).toMatchObject({
      category: 'retainer',
      badgeLabel: 'Retainer',
    });
    expect(parsePaymentMemo('Audit Milestone 2')).toMatchObject({
      category: 'milestone',
      badgeLabel: 'Milestone',
    });
  });

  it('handles empty or generic memos gracefully', () => {
    expect(parsePaymentMemo(null)).toEqual({
      cleanMemo: '',
      invoiceRef: null,
      category: 'general',
      badgeLabel: null,
    });
    expect(parsePaymentMemo('Coffee reimbursement')).toMatchObject({
      category: 'general',
      badgeLabel: null,
    });
  });
});
