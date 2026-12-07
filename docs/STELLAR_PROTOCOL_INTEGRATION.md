# Stellar Protocol Integration

`stellar-alerts-mobile` is built natively around Stellar open standards and non-custodial security principles. This document maps every Stellar protocol feature implemented in the mobile codebase.

---

## 1. Ed25519 StrKey Validation (`src/lib/strkey.ts`)
- Implements pure TypeScript **RFC 4648 Base32 decoding** + **CRC16-XMODEM checksum verification** for Stellar Ed25519 public keys (`G...`, version byte `6 << 3 = 48`).
- Runs completely offline with zero native crypto dependencies so invalid or mistyped addresses are caught before any network request.

## 2. Address Classification & Secret Seed Guard (`src/lib/stellarAddress.ts`)
- Classifies pasted user input into:
  - `public_key` (`G...` — watchable after CRC16 verification)
  - `secret_seed` (`S...` — **explicitly blocked** with a non-custodial security warning)
  - `muxed_account` (`M...` SEP-0023 — detected with guidance to paste the base `G...` key)
  - `contract_id` (`C...` Soroban — detected and kept outside Personal scope)
  - `federation` (`name*domain` SEP-0002 — detected with resolution notice)

## 3. SEP-0007 `web+stellar:pay` URIs (`src/lib/sep0007.ts`)
- **Builder (`buildSep0007PayUri`)**: Generates spec-compliant `web+stellar:pay?destination=G...&amount=...&asset_code=...&asset_issuer=...&memo=...&memo_type=MEMO_TEXT` links so freelancers can request payment from clients directly from the Wallets tab.
- **Parser (`parseSep0007OrAddress`)**: Automatically extracts `destination` (and optional memo) when a user pastes or scans a `web+stellar:pay` URI, while rejecting `S...` secret seeds and unsupported operations.

## 4. Stellar Horizon Account Read Helper (`src/lib/horizon.ts`)
- Resolves `https://horizon-testnet.stellar.org` and `https://horizon.stellar.org` based on `EXPO_PUBLIC_STELLAR_NETWORK`.
- Parses `native` (`XLM`) and `credit_alphanum4`/`credit_alphanum12` (`USDC`, `EURC`, etc.) balances, filters out `liquidity_pool_shares`, and handles unfunded (`404`) accounts gracefully.

## 5. SEP-0002 Federation Resolver (`src/lib/federation.ts`)
- Parses `name*domain.com` federation addresses, fetches `https://{domain}/.well-known/stellar.toml`, requires an HTTPS `FEDERATION_SERVER`, and verifies that the returned `account_id` is a valid Ed25519 `G...` public key.

## 6. Stellar Expert Verification Links (`src/lib/explorer.ts`)
- Builds network-aware transaction and account verification URLs (`https://stellar.expert/explorer/{testnet|public}/tx/{txHash}`), embedded in the Payment Detail screen and shareable client receipts (`src/lib/receipt.ts`).
