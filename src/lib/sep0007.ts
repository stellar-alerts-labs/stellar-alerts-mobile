import { classifyStellarInput } from './stellarAddress';
import { isValidStellarPublicKey } from './strkey';

export interface Sep0007PayRequest {
  destination: string;
  amount?: string;
  assetCode?: string;
  assetIssuer?: string;
  memo?: string;
  memoType?: 'MEMO_TEXT' | 'MEMO_ID' | 'MEMO_HASH' | 'MEMO_RETURN';
  msg?: string;
}

export interface ParsedSep0007Result {
  ok: boolean;
  request?: Sep0007PayRequest;
  error?: string;
}

/**
 * Builds a SEP-0007 `web+stellar:pay` payment request URI for freelancers to
 * share with clients or display as a QR code.
 */
export function buildSep0007PayUri(input: Sep0007PayRequest): string {
  const destination = input.destination.trim().toUpperCase();
  if (!isValidStellarPublicKey(destination)) {
    throw new Error('SEP-0007 destination must be a valid Stellar public key (G...).');
  }

  const params = new URLSearchParams();
  params.set('destination', destination);

  if (input.amount !== undefined && input.amount.trim()) {
    const num = Number(input.amount.trim());
    if (!Number.isFinite(num) || num <= 0) {
      throw new Error('SEP-0007 amount must be a positive number.');
    }
    params.set('amount', input.amount.trim());
  }

  const assetCode = input.assetCode?.trim().toUpperCase();
  if (assetCode && assetCode !== 'XLM' && assetCode !== 'NATIVE') {
    params.set('asset_code', assetCode);
    if (input.assetIssuer?.trim()) {
      const issuer = input.assetIssuer.trim().toUpperCase();
      if (!isValidStellarPublicKey(issuer)) {
        throw new Error('SEP-0007 asset_issuer must be a valid Stellar public key (G...).');
      }
      params.set('asset_issuer', issuer);
    }
  }

  if (input.memo?.trim()) {
    params.set('memo', input.memo.trim());
    params.set('memo_type', input.memoType ?? 'MEMO_TEXT');
  }

  if (input.msg?.trim()) {
    params.set('msg', input.msg.trim());
  }

  return `web+stellar:pay?${params.toString()}`;
}

/**
 * Parses either a `web+stellar:pay?...` SEP-0007 URI or a raw Stellar public key.
 * Explicitly blocks secret seeds (`S...`).
 */
export function parseSep0007OrAddress(raw: string): ParsedSep0007Result {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty Stellar address or URI.' };
  }

  if (!trimmed.toLowerCase().startsWith('web+stellar:')) {
    const classified = classifyStellarInput(trimmed);
    if (classified.watchable) {
      return { ok: true, request: { destination: classified.normalized } };
    }
    return { ok: false, error: classified.reason };
  }

  const afterScheme = trimmed.slice('web+stellar:'.length);
  const [operation, queryString = ''] = afterScheme.split('?');
  if (operation.toLowerCase() !== 'pay') {
    return {
      ok: false,
      error: `Unsupported SEP-0007 operation "${operation}". Only "pay" URIs are supported.`,
    };
  }

  const params = new URLSearchParams(queryString);
  const destinationRaw = params.get('destination') ?? '';
  const classified = classifyStellarInput(destinationRaw);
  if (!classified.watchable) {
    return {
      ok: false,
      error: classified.reason ?? 'SEP-0007 URI is missing a valid destination public key.',
    };
  }

  const memoType = params.get('memo_type') as Sep0007PayRequest['memoType'] | null;

  return {
    ok: true,
    request: {
      destination: classified.normalized,
      amount: params.get('amount') ?? undefined,
      assetCode: params.get('asset_code') ?? undefined,
      assetIssuer: params.get('asset_issuer') ?? undefined,
      memo: params.get('memo') ?? undefined,
      memoType: memoType ?? undefined,
      msg: params.get('msg') ?? undefined,
    },
  };
}
