# StellarBond

On-chain bond issuance and trading platform on Stellar — enabling governments and corporations in emerging markets to issue tokenized bonds and automate coupon payments via Soroban.

## Architecture

```
stellarbond/
├── contract/          # Soroban smart contract (Rust)
├── backend/           # NestJS + Prisma + PostgreSQL + Horizon indexer
├── frontend/          # Next.js 14 app
└── scripts/           # Deploy & migration scripts
```

## Smart Contract

Located in `contract/src/lib.rs`. Five core entry points:

| Function | Description |
|---|---|
| `issue_bond(issuer, face_value, coupon_rate, maturity_date, supply, token)` | Issuer creates a bond. Returns `bond_id`. |
| `purchase_bond(bond_id, buyer, amount)` | Buyer transfers `face_value × amount` tokens to issuer; holdings recorded. |
| `pay_coupon(bond_id, holders)` | Issuer distributes `face_value × coupon_rate(bps) / 10_000 × held` to each holder. |
| `redeem_bond(bond_id, holder)` | After maturity, holder receives `face_value × held` back. |
| `transfer_bond(bond_id, from, to, amount)` | P2P transfer of bond units. |

`coupon_rate` is in basis points (500 = 5%). `face_value` is in stroops (1 XLM = 10,000,000 stroops).

## Prerequisites

- [Rust](https://rustup.rs/) + `wasm32-unknown-unknown` target
- [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/install-stellar-cli)
- Node.js 20+
- Docker & Docker Compose (for local stack)
- [Freighter wallet](https://freighter.app/) browser extension

## Quick Start

### 1. Clone & configure

```bash
git clone https://github.com/your-org/stellarbond
cd stellarbond
cp .env.example .env
# Edit .env with your values
```

### 2. Deploy the contract

```bash
# Create a Stellar CLI identity if you don't have one
stellar keys generate --global default --network testnet

# Fund it on testnet
stellar keys fund default --network testnet

# Build & deploy
npm run deploy:contract
# CONTRACT_ID is written to .env automatically
```

### 3. Run locally with Docker

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api

### 4. Run without Docker

```bash
# Start PostgreSQL (or use a cloud DB)
# Set DATABASE_URL in .env

# Backend
cd backend
npm install
npx prisma migrate deploy
npm run start:dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## Running Tests

### Contract tests

```bash
npm run test:contract
# or: cd contract && cargo test
```

### Backend tests

```bash
npm run test:backend
# or: cd backend && npm test
```

## REST API

| Method | Path | Description |
|---|---|---|
| GET | `/api/bonds` | List all bonds |
| GET | `/api/bonds/:id` | Get bond by DB id |
| GET | `/api/bonds/:id/holdings` | All holders for a bond |
| GET | `/api/bonds/:id/coupons` | Coupon payment history |
| GET | `/api/bonds/portfolio/:address` | Holdings for a Stellar address |

## Frontend Pages

| Route | Description |
|---|---|
| `/` | Bond marketplace — browse and purchase available bonds |
| `/issue` | 3-step wizard to issue a new bond |
| `/portfolio` | View your holdings and coupon history |
| `/redeem` | Redeem matured bonds for face value |

## Environment Variables

| Variable | Description |
|---|---|
| `CONTRACT_ID` | Deployed Soroban contract address |
| `DATABASE_URL` | PostgreSQL connection string |
| `HORIZON_URL` | Stellar Horizon endpoint |
| `NEXT_PUBLIC_API_URL` | Backend API base URL |
| `NEXT_PUBLIC_CONTRACT_ID` | Contract ID (browser) |
| `NEXT_PUBLIC_NETWORK` | `testnet` or `mainnet` |

## Security Notes

- `issue_bond` and `pay_coupon` require issuer auth (`require_auth()`).
- `purchase_bond`, `redeem_bond`, `transfer_bond` require the acting party's auth.
- `pay_coupon` accepts an explicit holder list to avoid unbounded on-chain iteration.
- All token transfers use the Stellar Asset Contract interface — no custom token logic.

## License

MIT
