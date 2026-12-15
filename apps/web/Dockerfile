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
# The /check page runs the CLI's config reader.
COPY packages/cli/src packages/cli/src
# One id per deploy: a tab left open from the previous deploy reloads on its next click instead of mixing old page code
# with the new server (the old settings page showing, then failing). Cloud Build passes the commit.
ARG DEPLOY_ID
ENV NEXT_DEPLOYMENT_ID=$DEPLOY_ID
ENV STANDALONE=1 NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SITE_URL=https://duom.cloud
# Secrets arrive as files in /run/secrets (Cloud Build's Docker has no env= secret mounts).
RUN --mount=type=secret,id=DATABASE_URL --mount=type=secret,id=README_DATABASE_URL --mount=type=secret,id=ACCOUNTS_DATABASE_URL \
    DATABASE_URL="$(cat /run/secrets/DATABASE_URL)" README_DATABASE_URL="$(cat /run/secrets/README_DATABASE_URL)" \
    ACCOUNTS_DATABASE_URL="$(cat /run/secrets/ACCOUNTS_DATABASE_URL)" pnpm --filter @duom/web build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8080 HOSTNAME=0.0.0.0
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY --from=build /app/apps/web/public apps/web/public
USER node
EXPOSE 8080
CMD ["node", "apps/web/server.js"]
