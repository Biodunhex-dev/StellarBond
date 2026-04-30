#!/usr/bin/env bash
# deploy.sh — Build and deploy the StellarBond Soroban contract to testnet
set -euo pipefail

NETWORK="${NETWORK:-testnet}"
SOURCE="${SOURCE:-default}"   # stellar CLI identity name

echo "==> Building contract (release)…"
cd "$(dirname "$0")/../contract"
cargo build --target wasm32-unknown-unknown --release

WASM="target/wasm32-unknown-unknown/release/stellar_bond.wasm"

echo "==> Optimising WASM…"
stellar contract optimize --wasm "$WASM"
OPT_WASM="${WASM%.wasm}.optimized.wasm"

echo "==> Deploying to $NETWORK…"
CONTRACT_ID=$(stellar contract deploy \
  --wasm "$OPT_WASM" \
  --source "$SOURCE" \
  --network "$NETWORK")

echo "Contract deployed: $CONTRACT_ID"
echo "NEXT_PUBLIC_CONTRACT_ID=$CONTRACT_ID" >> ../.env
echo "CONTRACT_ID=$CONTRACT_ID" >> ../.env
echo "Done. CONTRACT_ID written to .env"
