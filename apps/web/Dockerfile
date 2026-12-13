# syntax=docker/dockerfile:1
# The DuoM website for Cloud Run. Build context is the repository root (cloudbuild.yaml):
#   docker build -f apps/web/Dockerfile .
# The build reads the catalog (sitemap, home page), so the database URLs come in as BuildKit secrets, never as build args
# (those stay in the image history).
FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/cli/package.json packages/cli/
RUN pnpm install --frozen-lockfile --filter @duom/web...
COPY apps/web apps/web
ENV STANDALONE=1 NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SITE_URL=https://duom.cloud
RUN --mount=type=secret,id=DATABASE_URL,env=DATABASE_URL \
    --mount=type=secret,id=README_DATABASE_URL,env=README_DATABASE_URL \
    --mount=type=secret,id=ACCOUNTS_DATABASE_URL,env=ACCOUNTS_DATABASE_URL \
    pnpm --filter @duom/web build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8080 HOSTNAME=0.0.0.0
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY --from=build /app/apps/web/public apps/web/public
USER node
EXPOSE 8080
CMD ["node", "apps/web/server.js"]
