# ⬡ WaveLens

> Observability toolkit for Soroban smart contracts — turns failed or complex transactions into fully readable, interactive debugging sessions.

[![CI](https://github.com/boseshittu2323-design/WaveLens/actions/workflows/ci.yml/badge.svg)](https://github.com/boseshittu2323-design/WaveLens/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](#license)

---

## Table of Contents

- [The Problem](#the-problem)
- [What WaveLens Does](#what-wavelens-does)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

---

## The Problem

Debugging Soroban smart contracts on Stellar is painful. When a transaction fails, developers receive an opaque XDR blob and a cryptic error code. There is no native way to:

- See **which function call** caused the failure
- Understand **what state changed** (or didn't change) during execution
- Know **how much gas** each operation consumed
- Get a human-readable **explanation** of why it failed and how to fix it

This forces developers to manually decode XDR, read Rust source code, guess at root causes, and re-deploy repeatedly — wasting hours on each bug.

---

## What WaveLens Does

WaveLens fetches any Soroban transaction from the RPC, decodes its full execution metadata, and presents it as an interactive debugging session:

| Feature | Description |
|---|---|
| **Execution Timeline** | Step-by-step trace of every function call, return, event, and storage operation with depth indentation |
| **Call Stack Tree** | Visual nested tree of all contract-to-contract calls |
| **State Diff Viewer** | Before/after table of every storage key touched during execution |
| **Replay Controls** | Step forward, back, rewind, and scrub through execution like a debugger |
| **Failure Analysis** | Heuristic engine detects the failure point and explains the cause (auth errors, balance issues, overflow, TTL expiry) with suggested fixes |
| **Flamegraph Profiler** | D3 partition chart showing gas consumption per call frame, plus a ranked hotspots table |
| **Trace Cache** | PostgreSQL-backed cache so repeated lookups are instant |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│  Next.js 14 Dashboard                                       │
│  Search → Timeline → CallStack → StateDiff → Flamegraph     │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP (REST)
┌────────────────────────▼────────────────────────────────────┐
│                   Backend (Express / TypeScript)            │
│                                                             │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Trace Engine│  │Analysis Layer│  │ Profiler          │  │
│  │             │  │              │  │                   │  │
│  │ RPC Fetcher │  │ Heuristic    │  │ Flamegraph        │  │
│  │ XDR Decoder │  │ Failure Det. │  │ Gas Hotspots      │  │
│  │ Step Recon. │  │ Fix Suggester│  │                   │  │
│  └──────┬──────┘  └──────────────┘  └───────────────────┘  │
│         │                                                   │
│  ┌──────▼──────────────────────────────────────────────┐   │
│  │              PostgreSQL Trace Store                  │   │
│  │  traces(hash, ledger, success, trace_data JSONB)     │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                         │
          ┌──────────────┴──────────────┐
          │                             │
   Soroban RPC                   Horizon API
   (getTransaction,              (transaction
    getLedgerEntries)              metadata)
```

### Data Flow

1. User submits a transaction hash in the dashboard
2. Backend checks PostgreSQL cache — returns immediately on hit
3. On miss: fetches raw XDR from Soroban RPC (`getTransaction`)
4. `decoder.ts` parses `TransactionMetaV3` — extracts diagnostic events (call/return frames), soroban meta (gas, contract events), and `txChangesAfter` (storage diffs)
5. `engine.ts` runs heuristic rules over the step list to identify the failure point and generate fix suggestions
6. `flamegraph.ts` walks the call frame stack to compute per-function gas cost and build the D3 tree
7. Results are cached in PostgreSQL and returned as JSON
8. Frontend renders with SWR (stale-while-revalidate), lazy-loading analysis and profile tabs only when opened

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, React 18, D3 v7, SWR |
| Backend | Node.js 20, Express, TypeScript 5 |
| Blockchain | `@stellar/stellar-sdk` (XDR decode, RPC) |
| Database | PostgreSQL 16 (JSONB trace store, GIN index) |
| Testing | Jest, ts-jest, Testing Library |
| Infrastructure | Docker, Docker Compose |
| CI/CD | GitHub Actions |

---

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose

### With Docker (recommended)

```bash
git clone https://github.com/boseshittu2323-design/WaveLens.git
cd WaveLens
cp .env.example .env
docker compose up
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- PostgreSQL: localhost:5432

### Local Development

```bash
# Install all workspace deps
npm install

# Start backend (requires local postgres or DATABASE_URL set)
npm run dev --workspace=backend

# Start frontend
npm run dev --workspace=frontend
```

### Run Tests

```bash
# All workspaces
npm test

# Backend only
npm test --workspace=backend

# Frontend only
npm test --workspace=frontend
```

---

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed.

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql://wavelens:wavelens@localhost:5432/wavelens` | PostgreSQL connection string |
| `SOROBAN_RPC_URL` | `https://soroban-testnet.stellar.org` | Soroban RPC endpoint |
| `HORIZON_URL` | `https://horizon-testnet.stellar.org` | Horizon API endpoint |
| `PORT` | `3001` | Backend port |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Backend URL (visible to browser) |

To use Mainnet:
```
SOROBAN_RPC_URL=https://mainnet.stellar.validationcloud.io/v1/<key>
HORIZON_URL=https://horizon.stellar.org
```

---

## API Reference

All endpoints return JSON.

### `GET /api/trace/:hash`
Fetch full execution trace for a transaction hash.

**Response:** `TraceResult` — steps, events, stateDiff, totalGas, success, ledger.

### `GET /api/trace?limit=20&offset=0`
List recently cached traces.

### `GET /api/analysis/:hash`
Failure analysis — failure point, cause, and fix suggestions.

**Response:** `AnalysisResult` — failurePoint, warnings[], suggestions[].

### `GET /api/profile/:hash`
Gas performance profile.

**Response:** `ProfileResult` — flamegraph tree, hotspots[], totalGas.

### `GET /health`
Returns `{ ok: true }`.

---

## Project Structure

```
WaveLens/
├── backend/
│   ├── src/
│   │   ├── rpc/client.ts          # Soroban RPC + Horizon fetchers
│   │   ├── tracer/
│   │   │   ├── decoder.ts         # XDR → ExecutionStep[] (core engine)
│   │   │   └── service.ts         # Fetch + cache orchestrator
│   │   ├── analysis/engine.ts     # Heuristic failure detector
│   │   ├── profiler/flamegraph.ts # Gas profiler + hotspot ranking
│   │   ├── routes/                # Express route handlers
│   │   └── db/                    # PostgreSQL client + schema
│   └── __tests__/                 # Unit tests
├── frontend/
│   ├── src/
│   │   ├── app/                   # Next.js App Router pages
│   │   ├── components/            # Timeline, CallStack, StateDiff, Replay, Flamegraph
│   │   └── lib/                   # API client + shared types
│   └── __tests__/                 # Component tests
├── docker-compose.yml
├── .github/workflows/ci.yml
└── .env.example
```

---

## Contributing

Contributions are welcome. Please follow these steps:

1. **Fork** the repository and create a branch: `git checkout -b feat/your-feature`
2. **Install deps:** `npm install` from the root
3. **Make changes** — keep PRs focused on a single concern
4. **Write tests** — new backend logic needs a test in `backend/__tests__/`, UI components in `frontend/__tests__/`
5. **Verify locally:**
   ```bash
   npm run build
   npm test
   ```
6. **Open a PR** against `main` with a clear description of what changed and why

### Good first issues

- Add support for additional heuristic rules in `backend/src/analysis/engine.ts`
- Improve XDR decoding for more `ScVal` types in `decoder.ts`
- Add source map integration to map steps back to Rust source lines
- Add pagination to the timeline for very large traces
- Dark/light theme toggle in the frontend

### Code style

- TypeScript strict mode is enforced
- No unused imports or variables — the CI will catch them
- Keep functions small and single-purpose

---

## Security

### Reporting a vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Email: `security@wavelens.dev` (or open a [GitHub Security Advisory](https://github.com/boseshittu2323-design/WaveLens/security/advisories/new))

Include: affected component, steps to reproduce, potential impact, and any suggested fix. You will receive a response within 72 hours.

### Security model

- WaveLens is a **read-only** tool — it never submits transactions or holds private keys
- All RPC calls are outbound GET/POST to public Stellar endpoints
- Transaction hashes are validated as 64-character hex strings before use (`zod` schema, `routes/trace.ts`)
- PostgreSQL queries use parameterized statements via `pg` — no string interpolation
- No authentication layer by default — if self-hosting with sensitive network access, place behind a reverse proxy with auth (nginx, Caddy, etc.)
- Container images use `node:20-alpine` (minimal attack surface)

---

## License

MIT License — see [LICENSE](LICENSE) for full text.

```
Copyright (c) 2026 WaveLens Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
