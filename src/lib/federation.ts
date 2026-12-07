import { isValidStellarPublicKey } from './strkey';

export interface FederationResolution {
  stellarAddress: string;
  accountId: string;
  memoType?: string;
  memo?: string;
}

const FEDERATION_ADDRESS_REGEX = /^([^\s*<>@,]+)\*([a-z0-9.-]+\.[a-z]{2,})$/i;

export function parseFederationAddress(
  input: string,
): { name: string; domain: string; normalized: string } | null {
  const trimmed = input.trim();
  const match = trimmed.match(FEDERATION_ADDRESS_REGEX);
  if (!match) return null;
  const name = match[1];
  const domain = match[2].toLowerCase();
  return { name, domain, normalized: `${name}*${domain}` };
}

export function extractFederationServerFromToml(tomlText: string): string | null {
  const match = tomlText.match(/^\s*FEDERATION_SERVER\s*=\s*["']([^"']+)["']/m);
  if (!match) return null;
  const url = match[1].trim();
  if (!url.startsWith('https://')) return null;
  return url;
}

/**
 * Resolves a SEP-0002 Stellar federation address (`alice*example.com`)
 * into a verified `G...` public key using the domain's `stellar.toml`.
 */
export async function resolveFederationAddress(
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<FederationResolution> {
  const parsed = parseFederationAddress(address);
  if (!parsed) {
    throw new Error('Invalid SEP-0002 federation address. Expected format: name*domain.com');
  }

  const tomlRes = await fetchImpl(
    `https://${parsed.domain}/.well-known/stellar.toml`,
  );
  if (!tomlRes.ok) {
    throw new Error(`Could not fetch stellar.toml for ${parsed.domain} (${tomlRes.status})`);
  }

  const tomlText = await tomlRes.text();
  const federationServer = extractFederationServerFromToml(tomlText);
  if (!federationServer) {
    throw new Error(`No HTTPS FEDERATION_SERVER found in ${parsed.domain}/.well-known/stellar.toml`);
  }

  const sep = federationServer.includes('?') ? '&' : '?';
  const fedRes = await fetchImpl(
    `${federationServer}${sep}q=${encodeURIComponent(parsed.normalized)}&type=name`,
  );
  if (!fedRes.ok) {
    throw new Error(`Federation lookup failed for ${parsed.normalized} (${fedRes.status})`);
  }

  const payload = (await fedRes.json()) as {
    stellar_address?: string;
    account_id?: string;
    memo_type?: string;
    memo?: string;
  };

  if (!payload.account_id || !isValidStellarPublicKey(payload.account_id)) {
    throw new Error('Federation server returned an invalid Stellar public key.');
  }

  return {
    stellarAddress: payload.stellar_address ?? parsed.normalized,
    accountId: payload.account_id,
    memoType: payload.memo_type,
    memo: payload.memo,
  };
}
