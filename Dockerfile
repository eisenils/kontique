# syntax=docker/dockerfile:1
# One image: Fastify API + the built web app (same origin). Built locally on the server.

FROM node:22-bookworm-slim AS base
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @kontique/api exec prisma generate
RUN pnpm build
# Drop dev dependencies, then regenerate the Prisma client for the production tree.
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --prod --frozen-lockfile \
 && pnpm --filter @kontique/api exec prisma generate

FROM base AS runtime
ENV NODE_ENV=production \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1
WORKDIR /app
COPY --from=build /repo /app
WORKDIR /app/apps/api
USER node
EXPOSE 3000
CMD ["sh", "./docker-entrypoint.sh"]
