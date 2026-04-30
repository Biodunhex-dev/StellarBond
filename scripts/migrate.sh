#!/usr/bin/env bash
# migrate.sh — Run Prisma migrations
set -euo pipefail
cd "$(dirname "$0")/../backend"
npx prisma migrate deploy
echo "Migrations applied."
