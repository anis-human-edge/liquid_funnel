# Multi-stage Dockerfile for Liquid services
# Usage: docker build --build-arg SERVICE=api -t liquid-api .

ARG SERVICE=api

# ---- Base ----
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

# ---- Dependencies ----
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/${SERVICE}/package.json ./apps/${SERVICE}/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/db/package.json ./packages/db/package.json
COPY packages/llm-gateway/package.json ./packages/llm-gateway/package.json
COPY packages/guardrail/package.json ./packages/guardrail/package.json
COPY packages/analytics/package.json ./packages/analytics/package.json
RUN pnpm install --frozen-lockfile 2>/dev/null || pnpm install

# ---- Build ----
FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/${SERVICE}/ ./apps/${SERVICE}/
RUN pnpm --filter @liquid/${SERVICE} run build 2>/dev/null || true

# ---- Production ----
FROM base AS production
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/apps/${SERVICE} ./apps/${SERVICE}

ARG SERVICE=api
ENV SERVICE=${SERVICE}

EXPOSE 3001

CMD ["sh", "-c", "node apps/${SERVICE}/dist/server.js"]
