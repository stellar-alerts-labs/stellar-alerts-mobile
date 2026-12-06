# Contributing to Stellar Alerts Mobile

Thank you for your interest in contributing to **Stellar Alerts Mobile** — the non-custodial React Native + Expo companion app for **Personal & Freelancer** Stellar accounts.

This repository participates in the **Stellar Drips Wave** program. We keep the codebase small, modular, strictly typed, and easy for new contributors to work in offline.

---

## Quick Start

### Prerequisites
- **Node.js 22+** and **npm 10+**
- **Expo Go** on iOS or Android (SDK 58) for device testing

### Setup
```bash
git clone https://github.com/stellar-alerts-labs/stellar-alerts-mobile.git
cd stellar-alerts-mobile
npm install
cp .env.example .env
```

By default, `.env.example` sets `EXPO_PUBLIC_DEMO_MODE=true`, so you can run the full app immediately on your phone or simulator with realistic dummy wallets and payments — no local backend required:

```bash
npm start           # Start Expo dev server (or npx expo start --tunnel)
npm run typecheck   # TypeScript strict mode check
npm test            # Offline deterministic Vitest suite
```

To test against a live local `stellar-alerts` Fastify API (`http://localhost:3001`), set `EXPO_PUBLIC_DEMO_MODE=false` in `.env`.

---

## Running the Checks CI Runs

Before opening a pull request, run the exact checks our GitHub Actions workflows enforce:

```bash
npm run typecheck
npm run lint
npm test
```

**Never add a unit test that makes a live network call.** All tests in `src/lib/*.test.ts` must run completely offline and deterministically.

---

## Scope & Architecture Guardrails

1. **Personal & Freelancer Only:** This app is strictly scoped to Personal/Freelancer accounts. Do not add Merchant POS, Developer API key management, Soroban contract monitors, or SecOps views.
2. **100% Non-Custodial:** Only watch-only Stellar public keys (`G...`) are accepted. Never accept, store, log, or transmit Stellar secret seeds (`S...`).
3. **Pure Logic in `src/lib/`:** Keep business logic (validation, filtering, formatting, CSV escaping, API client, URL builders) in pure TypeScript modules under `src/lib/` with colocated `*.test.ts` unit tests so UI screens under `app/` stay thin and readable.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the directory layout and API contract.

---

## Drips Wave Complexity Tiers

Issues tagged `drips-wave` follow the official Drips Wave complexity scale:

| Complexity | Points | Typical Scope |
|---|---|---|
| **Trivial** | 100 pts | Small, clearly bounded UI polish, icons, tooling, or minor fixes |
| **Medium** | 150 pts | Standard feature work, new screen/modal, or helper + UI integration with unit tests |
| **High** | 200 pts | Native module integrations (push, camera QR, biometrics), realtime WebSocket, or offline cache |

Browse open issues on GitHub or review [docs/drips-wave-issues.json](docs/drips-wave-issues.json) and [ROADMAP.md](ROADMAP.md).

---

## Branch Naming & Commit Messages

Use descriptive branch names:
```text
feat/<short-description>
fix/<short-description>
docs/<short-description>
chore/<short-description>
```

Follow [Conventional Commits](https://www.conventionalcommits.org/):
```text
<type>(<scope>): <imperative summary>
```

Examples:
- `feat(payments): add live WebSocket incoming toast banner`
- `fix(wallets): handle empty nickname on inline rename`
- `test(csv): add edge case for quoted newline memos`

Commit granularly — one logical change per commit makes review much faster.

---

## Pull Request Checklist

Before opening a PR:
- [ ] Linked to an open issue (`Closes #<issue-number>`)
- [ ] `npm run typecheck` passes with 0 errors
- [ ] `npm test` passes (and new behavior in `src/lib/` includes unit tests)
- [ ] No Stellar secret keys (`S...`), tokens, or `.env` files committed
- [ ] PR description includes **evidence it works** (command output or simulator/device screenshot for UI changes)

---

## Security & Conduct

- **Security vulnerabilities:** Never open a public issue. Follow [SECURITY.md](SECURITY.md) or submit a private GitHub Security Advisory.
- **Code of Conduct:** All participants must follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- **License:** By contributing, you agree your contributions are licensed under the [MIT License](LICENSE).
