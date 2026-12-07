import { describe, expect, it } from 'vitest';
import { buildSep0007PayUri, parseSep0007OrAddress } from './sep0007';

const VALID_G = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
const ISSUER_G = 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37';
const FAKE_SECRET = `S${'A'.repeat(55)}`;

describe('SEP-0007 web+stellar:pay URI helper', () => {
  it('builds a valid SEP-0007 pay URI with amount, USDC issuer, and memo', () => {
    const uri = buildSep0007PayUri({
      destination: VALID_G,
      amount: '250.50',
      assetCode: 'USDC',
      assetIssuer: ISSUER_G,
      memo: 'Invoice #109',
    });

    expect(uri.startsWith('web+stellar:pay?')).toBe(true);
    expect(uri).toContain(`destination=${VALID_G}`);
    expect(uri).toContain('amount=250.50');
    expect(uri).toContain('asset_code=USDC');
    expect(uri).toContain(`asset_issuer=${ISSUER_G}`);
    expect(uri).toContain('memo_type=MEMO_TEXT');
  });

  it('omits asset_code when native XLM is requested', () => {
    const uri = buildSep0007PayUri({
      destination: VALID_G,
      amount: '100',
      assetCode: 'XLM',
    });
    expect(uri).not.toContain('asset_code');
  });

  it('parses valid SEP-0007 pay URIs back into structured fields', () => {
    const uri = `web+stellar:pay?destination=${VALID_G}&amount=42.5&memo=Retainer&memo_type=MEMO_TEXT`;
    const parsed = parseSep0007OrAddress(uri);
    expect(parsed.ok).toBe(true);
    expect(parsed.request).toEqual({
      destination: VALID_G,
      amount: '42.5',
      assetCode: undefined,
      assetIssuer: undefined,
      memo: 'Retainer',
      memoType: 'MEMO_TEXT',
      msg: undefined,
    });
  });

  it('blocks secret seeds inside raw input or SEP-0007 destination', () => {
    const rawRes = parseSep0007OrAddress(FAKE_SECRET);
    expect(rawRes.ok).toBe(false);
    expect(rawRes.error).toContain('secret seed');

    const uriRes = parseSep0007OrAddress(`web+stellar:pay?destination=${FAKE_SECRET}`);
    expect(uriRes.ok).toBe(false);
    expect(uriRes.error).toContain('secret seed');
  });

  it('rejects unsupported SEP-0007 operations like tx', () => {
    const res = parseSep0007OrAddress('web+stellar:tx?xdr=AAAA');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Unsupported SEP-0007 operation');
  });
});
