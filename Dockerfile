# syntax=docker/dockerfile:1.7
#
# Targets:
#   dev      Next.js dev server with hot reload (used by docker-compose.yml)
#   runner   Small production image: the standalone Next.js server (default; what Dokploy builds)
#
# `next build` validates the environment and inlines the NEXT_PUBLIC_* values, so the build needs the
# real environment values. It does not need the database: pages are rendered on request. The values
# reach the build in one of three ways:
#   - Dokploy: nothing to do. It writes the application's Environment values to a .env file beside
#     this Dockerfile, and `next build` reads it.
#   - a BuildKit secret holding a .env file:  docker build --secret id=dotenv,src=.env -t crackwits .
#   - build arguments (--build-arg NAME=value), listed in the builder stage below.
# The .env file only exists in the throw-away "builder" stage; it is deleted before the final image
# is assembled.
#
# At runtime the same variables come from the container environment (Dokploy: Environment tab).

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- dependencies --------------------------------------------------------------------------------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---- development ---------------------------------------------------------------------------------
FROM deps AS dev
ENV NODE_ENV=development
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]

# ---- build -----------------------------------------------------------------------------------------
FROM deps AS builder
# Build-time values (all optional here; src/lib/env.ts refuses to build when a required one is missing).
ARG NEXT_PUBLIC_SITE_URL
ARG PAYLOAD_SECRET
ARG PREVIEW_SECRET
ARG DATABASE_URI
ARG ALLOWED_ORIGINS
ARG NEXT_PUBLIC_HIDE_DRAFT_MARKERS
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ARG TURNSTILE_SECRET_KEY
ARG S3_BUCKET
ARG S3_REGION
ARG S3_ENDPOINT
ARG S3_ACCESS_KEY_ID
ARG S3_SECRET_ACCESS_KEY
ARG S3_PUBLIC_URL
ARG SMTP_HOST
ARG SMTP_PORT
ARG SMTP_USER
ARG SMTP_PASS
ARG SMTP_FROM
ARG HR_EMAIL
ARG HR_EMAIL1
ARG CLICKUP_EMAIL
ARG CLICKUP_SUBJECT
COPY . .
# Next copies the .env it loaded into the standalone folder; remove it so no secret ships in the image.
RUN --mount=type=secret,id=dotenv,target=/app/.env,required=false     npm run build && rm -f .next/standalone/.env .next/standalone/.env.*

# ---- production image ------------------------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Uploads land here when no S3/R2 bucket is configured. Mount a volume to keep them.
RUN mkdir -p /app/media && chown nextjs:nodejs /app/media
VOLUME ["/app/media"]

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
