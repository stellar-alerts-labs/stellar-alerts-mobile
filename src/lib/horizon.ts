import { resolveStellarNetwork, type StellarNetwork } from './explorer';
import { isValidStellarPublicKey } from './strkey';

export interface HorizonRawBalance {
  asset_type: string;
  asset_code?: string;
  asset_issuer?: string;
  balance: string;
}

export interface ParsedWalletBalance {
  assetCode: string;
  assetIssuer?: string;
  balance: string;
  isNative: boolean;
}

export interface HorizonAccountOverview {
  publicKey: string;
  network: StellarNetwork;
  funded: boolean;
  sequence?: string;
  balances: ParsedWalletBalance[];
}

export function getHorizonBaseUrl(network?: string | null): string {
  const net = resolveStellarNetwork(network);
  return net === 'public'
    ? 'https://horizon.stellar.org'
    : 'https://horizon-testnet.stellar.org';
}

export function parseHorizonBalances(rawBalances: HorizonRawBalance[]): ParsedWalletBalance[] {
  return rawBalances
    .filter((entry) => entry.asset_type !== 'liquidity_pool_shares')
    .map((entry) => {
      const isNative = entry.asset_type === 'native';
      return {
        assetCode: isNative ? 'XLM' : (entry.asset_code ?? 'UNKNOWN').toUpperCase(),
        assetIssuer: isNative ? undefined : entry.asset_issuer,
        balance: entry.balance,
        isNative,
      };
    })
    .sort((a, b) => {
      if (a.isNative !== b.isNative) return a.isNative ? -1 : 1;
      return Number(b.balance) - Number(a.balance);
    });
}

export async function fetchHorizonAccountOverview(
  publicKey: string,
  options: { network?: string | null; fetchImpl?: typeof fetch } = {},
): Promise<HorizonAccountOverview> {
  const normalized = publicKey.trim().toUpperCase();
  if (!isValidStellarPublicKey(normalized)) {
    throw new Error('Invalid Stellar public key (G...).');
  }

  const network = resolveStellarNetwork(options.network);
  const fetchImpl = options.fetchImpl ?? fetch;
  const res = await fetchImpl(
    `${getHorizonBaseUrl(network)}/accounts/${encodeURIComponent(normalized)}`,
  );

  if (res.status === 404) {
    return {
      publicKey: normalized,
      network,
      funded: false,
      balances: [],
    };
  }

  if (!res.ok) {
    throw new Error(`Horizon request failed (${res.status})`);
  }

  const payload = (await res.json()) as {
    sequence?: string;
    balances?: HorizonRawBalance[];
  };

  return {
    publicKey: normalized,
    network,
    funded: true,
    sequence: payload.sequence,
    balances: parseHorizonBalances(payload.balances ?? []),
  };
}
