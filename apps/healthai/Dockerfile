# ============================================
# HEALTHAI PLATFORM - HEALTHAI PORTAL DOCKERFILE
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
COPY apps/healthai/package.json ./apps/healthai/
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

# Build the healthai portal using turbo
RUN npx turbo build --filter=healthai

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3004
ENV HOSTNAME="0.0.0.0"

RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Copy built application from builder
COPY --from=builder /app/apps/healthai/.next/standalone ./
COPY --from=builder /app/apps/healthai/.next/static ./apps/healthai/.next/static
COPY --from=builder /app/apps/healthai/public ./apps/healthai/public

USER nextjs

EXPOSE 3004

CMD ["node", "apps/healthai/server.js"]
