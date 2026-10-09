# syntax=docker/dockerfile:1

# =====================================================================
# Snapdeal Learning Hub   — single-container image
#
# One Node process serves BOTH the Express API (/api/*) and the built
# React/Vite SPA (everything else, with client-side routing fallback).
# Static video files are NOT baked in — they are streamed from a private
# S3 bucket via short-lived presigned URLs (see the chart README / Vault).
# =====================================================================

# ---------- Stage 1: build the monorepo (API + frontend) ----------
FROM node:20-bookworm-slim AS builder

# pnpm via corepack; version pinned to match the repo toolchain.
RUN corepack enable && corepack prepare pnpm@10.33.2 --activate

WORKDIR /app

# Vite needs these at build time (vite.config.ts asserts on them).
ARG BASE_PATH=/
ENV BASE_PATH=${BASE_PATH}
ENV PORT=8080
ENV NODE_ENV=production

# Install with the committed lockfile for reproducible builds.
COPY . .
RUN pnpm install --frozen-lockfile

# Typecheck shared libs, then build the API bundle and the SPA.
RUN pnpm run typecheck:libs \
 && pnpm --filter @workspace/api-server run build \
 && pnpm --filter @workspace/lms run build

# ---------- Stage 2: minimal runtime ----------
FROM node:20-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=8080 \
    CLIENT_DIST_DIR=/app/public \
    HOME=/tmp

WORKDIR /app

# The API bundle (esbuild) inlines all workspace + npm deps EXCEPT a small set
# marked "external" in build.mjs. The only external package actually imported by
# the code is the AWS SDK (used for S3 presigned video URLs), so install just
# that at runtime. Keep the versions in sync with artifacts/api-server/package.json.
RUN npm install --no-save --omit=dev \
      @aws-sdk/client-s3@3.1127.0 \
      @aws-sdk/s3-request-presigner@3.1127.0 \
 && npm cache clean --force

# Built API bundle and the built SPA (served by the API via CLIENT_DIST_DIR).
COPY --from=builder /app/artifacts/api-server/dist /app/dist
COPY --from=builder /app/artifacts/lms/dist/public /app/public
# Files advisors can download from the Downloads page (e.g. the Win-back scripts workbook).
COPY --from=builder /app/artifacts/api-server/downloads /app/downloads

# Run as a non-root, unprivileged user (matches the chart's securityContext).
RUN useradd -r -u 10001 -m appuser && chown -R appuser:appuser /app
USER 10001

EXPOSE 8080

# The chart wraps this to export the Vault env.properties first, then exec.
CMD ["node", "--enable-source-maps", "/app/dist/index.mjs"]
