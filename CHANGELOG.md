# Changelog

All notable changes to **Stellar Alerts Mobile** are documented in this file.

## [Unreleased]

### Added
- **Stellar Protocol Modules**:
  - Ed25519 StrKey CRC16-XMODEM validator (`src/lib/strkey.ts`) and address classifier (`src/lib/stellarAddress.ts`) that explicitly blocks `S...` secret seeds and detects `M...`, `C...`, and SEP-0002 federation inputs.
  - SEP-0007 `web+stellar:pay` URI parser & builder (`src/lib/sep0007.ts`) wired to Wallets input auto-extraction and **Request Pay** sharing.
  - Stellar Horizon account balance parser & unfunded (`404`) account helper (`src/lib/horizon.ts`).
  - SEP-0002 federation address resolver (`src/lib/federation.ts`) via HTTPS `stellar.toml` discovery.
- **Payments & Freelancer Workflows**:
  - Multi-asset volume breakdown pills (`USDC`, `XLM`, `EURC`) on the Payments tab (`src/lib/analytics.ts`) and parsed invoice/retainer/milestone memo badges (`src/lib/memo.ts`).
  - Case-insensitive search & asset filter chips, Payment Detail route (`/payment/[id]`) with Stellar Expert link, native Share Receipt (`src/lib/receipt.ts`), and RFC 4180 CSV export with formula-injection protection (`src/lib/csv.ts`).
- **Mobile Resilience & DX**:
  - WebSocket exponential backoff & payment deduplication helpers (`src/lib/realtime.ts`) and versioned offline read cache (`src/lib/cache.ts`).
  - Zero-backend Demo Mode (`src/lib/mockApi.ts`) and Settings environment diagnostics card for instant device preview on Expo Go SDK 58.
  - ESLint v9 flat config (`eslint.config.mjs`) enforced in GitHub Actions CI alongside `typecheck`, `vitest` (20 suites / 62 tests), and `security.yml`.
