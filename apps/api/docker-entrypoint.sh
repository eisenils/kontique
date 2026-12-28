#!/bin/sh
# Runs inside the container: apply migrations, make sure built-in categories exist, start the server.
set -e
if [ ! -d prisma/migrations ]; then
  echo "ERROR: apps/api/prisma/migrations is missing. Create the initial migration once on your dev machine:" >&2
  echo "       pnpm db:up && pnpm db:migrate --name init   (then commit prisma/migrations)" >&2
  exit 1
fi
./node_modules/.bin/prisma migrate deploy
node dist/seed.js
exec node dist/server.js
