import { describe, expect, it } from 'vitest';
import { classifyStellarInput } from './stellarAddress';

const VALID_G = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
const FAKE_SECRET = `S${'A'.repeat(55)}`;
const FAKE_CONTRACT = `C${'A'.repeat(55)}`;
const FAKE_MUXED = `M${'A'.repeat(68)}`;

describe('classifyStellarInput', () => {
  it('accepts valid Ed25519 G... public keys', () => {
    const res = classifyStellarInput(`  ${VALID_G.toLowerCase()}  `);
    expect(res).toEqual({
      kind: 'public_key',
      normalized: VALID_G,
      watchable: true,
    });
  });

  it('explicitly blocks S... secret seeds with a non-custodial security warning', () => {
    const res = classifyStellarInput(FAKE_SECRET);
    expect(res.kind).toBe('secret_seed');
    expect(res.watchable).toBe(false);
    expect(res.reason).toContain('secret seed');
  });

  it('detects muxed (M...), Soroban contract (C...), and federation addresses', () => {
    expect(classifyStellarInput(FAKE_MUXED).kind).toBe('muxed_account');
    expect(classifyStellarInput(FAKE_CONTRACT).kind).toBe('contract_id');
    expect(classifyStellarInput('ada*stellar.org').kind).toBe('federation');
  });

  it('rejects malformed G... keys with checksum feedback', () => {
    const badChecksum = `${VALID_G.slice(0, -1)}A`;
    const res = classifyStellarInput(badChecksum);
    expect(res.kind).toBe('invalid');
    expect(res.watchable).toBe(false);
    expect(res.reason).toContain('checksum');
  });
});
