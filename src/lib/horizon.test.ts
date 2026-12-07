import { describe, expect, it, vi } from 'vitest';
import {
  fetchHorizonAccountOverview,
  getHorizonBaseUrl,
  parseHorizonBalances,
} from './horizon';

const VALID_G = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';

describe('Horizon account balance helper', () => {
  it('resolves testnet and public Horizon base URLs', () => {
    expect(getHorizonBaseUrl('testnet')).toBe('https://horizon-testnet.stellar.org');
    expect(getHorizonBaseUrl('mainnet')).toBe('https://horizon.stellar.org');
  });

  it('parses and sorts native XLM first, filtering liquidity pool shares', () => {
    const parsed = parseHorizonBalances([
      { asset_type: 'liquidity_pool_shares', balance: '10.0000000' },
      { asset_type: 'credit_alphanum4', asset_code: 'USDC', asset_issuer: 'GISSUER', balance: '500.00' },
      { asset_type: 'native', balance: '120.5000000' },
      { asset_type: 'credit_alphanum4', asset_code: 'EURC', asset_issuer: 'GISSUER2', balance: '900.00' },
    ]);

    expect(parsed.map((b) => b.assetCode)).toEqual(['XLM', 'EURC', 'USDC']);
    expect(parsed[0].isNative).toBe(true);
    expect(parsed[1].assetIssuer).toBe('GISSUER2');
  });

  it('handles funded and unfunded (404) Horizon accounts cleanly', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          sequence: '123456',
          balances: [{ asset_type: 'native', balance: '42.0000000' }],
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

    const funded = await fetchHorizonAccountOverview(VALID_G, {
      network: 'testnet',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(funded.funded).toBe(true);
    expect(funded.balances[0].assetCode).toBe('XLM');

    const unfunded = await fetchHorizonAccountOverview(VALID_G, {
      network: 'testnet',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(unfunded.funded).toBe(false);
    expect(unfunded.balances).toEqual([]);
  });
});
