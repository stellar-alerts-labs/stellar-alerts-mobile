# Roadmap — Stellar Alerts Mobile (Personal & Freelancer)

## Milestone 1 — Foundation & Core Personal Flow (Completed)
- [x] Expo Router + TypeScript strict scaffold with CI (`typecheck` + `vitest`)
- [x] Passwordless Magic Link sign-in, 30s resend cooldown, manual token fallback & deep-link verify (`stellaralerts://verify`)
- [x] `expo-secure-store` session persistence & Personal workspace hydration
- [x] Guided 2-step Freelancer onboarding flow (`/onboarding`)
- [x] Pure TypeScript StrKey CRC16-XMODEM `G...` public key validator
- [x] 3-tab Personal UX (`Payments`, `Wallets`, `Settings`) + 1-click Telegram connect

## Milestone 2 — Freelancer Payments & Wallet UX (In Progress)
- [x] Search, asset filter chips (`ALL`, `XLM`, `USDC`, `OTHER`), and multi-asset volume breakdown on Payments tab
- [x] Payment detail screen (`/payment/[id]`) with Stellar Expert link & Share Receipt
- [x] RFC 4180 CSV payment export with spreadsheet formula-injection protection
- [x] Wallets pull-to-refresh, skeleton loading, inline rename, share key, SEP-0007 `web+stellar:pay` URI parser/builder, `S...` secret seed guard, and live Synced/Syncing ingestion badge
- [x] Stellar Horizon account balance parser (`src/lib/horizon.ts`), WebSocket backoff/dedup (`src/lib/realtime.ts`), and versioned offline cache (`src/lib/cache.ts`)
- [x] ESLint v9 flat config enforced in GitHub Actions CI + Security workflow
- [x] Persisted Display Currency selector (`XLM`, `USD`, `EUR`, `GBP`, `NGN`) & platform-guarded haptics helper
- [ ] Expo Push Notifications registration & foreground/background notification handling
- [ ] Live WebSocket (`/ws`) connection wired to `src/lib/realtime.ts` & incoming toast banner
- [ ] QR code scanner (`expo-camera`) wired to `parseSep0007OrAddress`
- [ ] Tab bar vector icons (`@expo/vector-icons`) & active indicator polish

## Milestone 3 — Offline, Live Fiat Rates & Biometric Security (Drips Wave)
- [ ] Live XLM/fiat exchange rate feed wired to Payments Overview summary card
- [ ] Biometric app lock (FaceID / TouchID via `expo-local-authentication`)
- [ ] Offline read cache (`stale-while-revalidate`) for recent payments & wallets
- [ ] Visual image/PDF shareable client receipt card (`react-native-view-shot`)
