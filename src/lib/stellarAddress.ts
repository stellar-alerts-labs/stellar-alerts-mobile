import { isValidStellarPublicKey } from './strkey';

export type StellarAddressKind =
  | 'public_key'
  | 'secret_seed'
  | 'muxed_account'
  | 'contract_id'
  | 'federation'
  | 'invalid';

export interface AddressClassification {
  kind: StellarAddressKind;
  normalized: string;
  watchable: boolean;
  reason?: string;
}

const BASE32_BODY_55 = /^[A-Z2-7]{55}$/;
const MUXED_REGEX = /^M[A-Z2-7]{68}$/;
const FEDERATION_REGEX = /^[^\s*<>@,]+\*[a-z0-9.-]+\.[a-z]{2,}$/i;

/**
 * Classifies a user-pasted Stellar string so the mobile UI can give
 * clear, non-custodial feedback (e.g. explicitly blocking S... secret seeds).
 */
export function classifyStellarInput(raw: string): AddressClassification {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      kind: 'invalid',
      normalized: '',
      watchable: false,
      reason: 'Enter a 56-character Stellar public key starting with G.',
    };
  }

  const upper = trimmed.toUpperCase();

  if (upper.startsWith('S') && BASE32_BODY_55.test(upper.slice(1))) {
    return {
      kind: 'secret_seed',
      normalized: upper,
      watchable: false,
      reason:
        'Security warning: Never paste a Stellar secret seed (S...). Stellar Alerts is 100% non-custodial and only accepts public keys (G...).',
    };
  }

  if (upper.startsWith('G')) {
    if (isValidStellarPublicKey(upper)) {
      return {
        kind: 'public_key',
        normalized: upper,
        watchable: true,
      };
    }
    return {
      kind: 'invalid',
      normalized: upper,
      watchable: false,
      reason: 'Invalid Stellar public key checksum. Double-check all 56 characters.',
    };
  }

  if (MUXED_REGEX.test(upper)) {
    return {
      kind: 'muxed_account',
      normalized: upper,
      watchable: false,
      reason:
        'Muxed accounts (M...) are not yet directly watchable — paste the underlying base public key (G...).',
    };
  }

  if (upper.startsWith('C') && BASE32_BODY_55.test(upper.slice(1))) {
    return {
      kind: 'contract_id',
      normalized: upper,
      watchable: false,
      reason:
        'Soroban contract IDs (C...) are not supported in Personal accounts. Paste a G... wallet address.',
    };
  }

  if (FEDERATION_REGEX.test(trimmed)) {
    return {
      kind: 'federation',
      normalized: trimmed.toLowerCase(),
      watchable: false,
      reason:
        'Federation addresses (name*domain) must be resolved to a G... public key before watching.',
    };
  }

  return {
    kind: 'invalid',
    normalized: trimmed,
    watchable: false,
    reason: 'Enter a valid 56-character Stellar public key starting with G.',
  };
}
