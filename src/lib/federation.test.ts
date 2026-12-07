import { describe, expect, it, vi } from 'vitest';
import {
  extractFederationServerFromToml,
  parseFederationAddress,
  resolveFederationAddress,
} from './federation';

const VALID_G = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';

describe('SEP-0002 federation resolver', () => {
  it('parses valid name*domain addresses and rejects invalid formats', () => {
    expect(parseFederationAddress('Ada*Stellar.ORG')).toEqual({
      name: 'Ada',
      domain: 'stellar.org',
      normalized: 'Ada*stellar.org',
    });
    expect(parseFederationAddress('not-a-federation')).toBeNull();
    expect(parseFederationAddress('ada@stellar.org')).toBeNull();
  });

  it('extracts HTTPS FEDERATION_SERVER from stellar.toml and rejects plain http', () => {
    const toml = `
      VERSION="2.0.0"
      FEDERATION_SERVER="https://federation.example.com/federation"
    `;
    expect(extractFederationServerFromToml(toml)).toBe(
      'https://federation.example.com/federation',
    );
    expect(
      extractFederationServerFromToml('FEDERATION_SERVER="http://insecure.example.com"'),
    ).toBeNull();
  });

  it('resolves a federation address to a verified G... account ID', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => 'FEDERATION_SERVER="https://fed.example.com/lookup"',
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          stellar_address: 'ada*example.com',
          account_id: VALID_G,
          memo_type: 'text',
          memo: 'Client1',
        }),
      });

    const result = await resolveFederationAddress(
      'ada*example.com',
      fetchMock as unknown as typeof fetch,
    );

    expect(result).toEqual({
      stellarAddress: 'ada*example.com',
      accountId: VALID_G,
      memoType: 'text',
      memo: 'Client1',
    });
  });
});
