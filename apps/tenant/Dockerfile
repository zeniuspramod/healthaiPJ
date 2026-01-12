# ============================================
# HEALTHAI PLATFORM - TENANT PORTAL DOCKERFILE
# Platform-compatible multi-stage build
# ============================================

# Use the official Node.js runtime as the base image
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy root package files for workspace setup
COPY package.json package-lock.json* ./
COPY turbo.json ./

# Copy workspace configuration
COPY apps/tenant/package.json ./apps/tenant/
COPY packages/*/package.json ./packages/*/

# Install dependencies for the entire workspace
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json ./package.json
COPY --from=deps /app/turbo.json ./turbo.json

# Copy source code
COPY . .

# Generate Prisma clients for all packages
RUN npm run db:generate

# Build the tenant portal using turbo
RUN npx turbo build --filter=tenant-portal

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

# Create system user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy the built application
COPY --from=builder --chown=nextjs:nodejs /app/apps/tenant/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/tenant/.next/static ./apps/tenant/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/tenant/public ./apps/tenant/public

# Copy Prisma files for database operations
COPY --from=builder --chown=nextjs:nodejs /app/packages/database/prisma ./packages/database/prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma

# Copy configuration validation script
COPY --from=builder --chown=nextjs:nodejs /app/apps/tenant/scripts/validate-config.ts ./apps/tenant/scripts/
COPY --from=builder --chown=nextjs:nodejs /app/apps/tenant/lib/config ./apps/tenant/lib/config

USER nextjs

EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1

# Validate configuration before starting
CMD ["sh", "-c", "node apps/tenant/scripts/validate-config.js && node apps/tenant/server.js"]