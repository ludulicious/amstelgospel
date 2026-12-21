# syntax=docker/dockerfile:1.7
# Build Nuxt and its native SQLite dependency on the same platform as runtime.
FROM node:22-slim AS dependencies
WORKDIR /app

ENV PNPM_VERSION=10.26.1
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN npm install -g pnpm@${PNPM_VERSION} \
  && pnpm config set store-dir /pnpm/store

COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=amstelgospelchoir-pnpm-store,target=/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --ignore-scripts \
  && pnpm rebuild better-sqlite3 @parcel/watcher esbuild

FROM dependencies AS builder
COPY . .

ENV NODE_ENV=production
ENV NUXT_TELEMETRY_DISABLED=1
RUN NITRO_PRESET=node-server pnpm build \
  && rm -rf .output/public/images

FROM node:22-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Keep static layers before the changing server output so deploys only export ~40 MB.
RUN mkdir -p /app/.ipx-cache && chown node:node /app/.ipx-cache
COPY --chown=node:node public/images ./.output/public/images
COPY --from=builder --chown=node:node /app/.output ./.output
USER node

EXPOSE 3000
HEALTHCHECK --interval=3s --timeout=3s --start-period=2s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", ".output/server/index.mjs"]
