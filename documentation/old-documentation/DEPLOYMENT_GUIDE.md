# HealthAI Platform - Complete Deployment Guide

## 🎯 Overview

This guide covers deploying the entire HealthAI Platform to production, including:

- **Auth Gateway** (Port 3004) - Centralized authentication
- **Super Admin Portal** (Port 3000) - Platform management
- **Diagnostic Center Portal** (Port 3002) - Diagnostic operations
- **Tenant Portal** (Port 3001) - Healthcare management
- **Patient Portal** (Port 3003) - Patient interface

## 📋 Prerequisites

### Required Software

- **Node.js**: 18.x or higher
- **PostgreSQL**: 15.x or higher
- **Redis**: 7.x or higher (for sessions and caching)
- **Docker**: 24.x or higher (optional, for containerized deployment)
- **Git**: For version control

### Required Services

- **Database Server**: PostgreSQL with 3 databases (management, application, diagnostic)
- **Cache Server**: Redis for session management
- **SSL Certificates**: For HTTPS in production
- **Domain Names**: For each portal (e.g., auth.yourdomain.com, admin.yourdomain.com)

### Infrastructure Requirements

#### Minimum Production Setup

- **CPU**: 4 cores
- **RAM**: 8GB
- **Storage**: 50GB SSD
- **Network**: 100Mbps

#### Recommended Production Setup

- **CPU**: 8+ cores
- **RAM**: 16GB+
- **Storage**: 100GB+ SSD
- **Network**: 1Gbps
- **Load Balancer**: For high availability

---

## 🔐 Step 1: Environment Configuration

### 1.1 Create Environment File

Create a `.env` file in the project root:

```bash
# Copy the example file
cp .env.example .env
```

### 1.2 Configure Database URLs

```bash
# Management Database (stores tenants, auth identities, platform config)
MANAGEMENT_DATABASE_URL="postgresql://user:password@host:5432/healthai_super_admin"

# Application Database (stores tenant-specific data)
APPLICATION_DATABASE_URL="postgresql://user:password@host:5432/healthai_tenant_patient"

# Diagnostic Database (stores diagnostic center data)
DIAGNOSTIC_DATABASE_URL="postgresql://user:password@host:5432/healthai_diagnostic"
```

### 1.3 Configure Redis

```bash
# Redis Configuration
REDIS_HOST="your-redis-host"
REDIS_PORT="6379"
REDIS_PASSWORD="your-redis-password"
```

### 1.4 Configure Authentication

```bash
# Session Secret (generate with: openssl rand -base64 32)
SESSION_SECRET="your-secure-session-secret-min-32-chars"

# NextAuth Configuration
NEXTAUTH_SECRET="your-nextauth-secret"
NEXTAUTH_URL="https://yourdomain.com"

# Auth Gateway URL
AUTH_GATEWAY_URL="https://auth.yourdomain.com"
```

### 1.5 Configure Database Encryption

```bash
# Generate encryption key: openssl rand -base64 32
DATABASE_ENCRYPTION_KEY="your-32-byte-base64-encryption-key"
```

### 1.6 Configure Super Admin API

```bash
# Super Admin API Configuration
SUPER_ADMIN_API_BASE_URL="https://admin.yourdomain.com"
SUPER_ADMIN_API_KEY="your-super-admin-api-key"
```

### 1.7 Configure Portal URLs

```bash
# Portal URLs
NEXT_PUBLIC_AUTH_GATEWAY_URL="https://auth.yourdomain.com"
NEXT_PUBLIC_SUPER_ADMIN_URL="https://admin.yourdomain.com"
NEXT_PUBLIC_TENANT_URL="https://tenant.yourdomain.com"
NEXT_PUBLIC_DIAGNOSTIC_URL="https://diagnostic.yourdomain.com"
NEXT_PUBLIC_PATIENT_URL="https://patient.yourdomain.com"
```

---

## 🗄️ Step 2: Database Setup

### 2.1 Create Databases

```sql
-- Connect to PostgreSQL
psql -U postgres

-- Create databases
CREATE DATABASE healthai_super_admin;
CREATE DATABASE healthai_tenant_patient;
CREATE DATABASE healthai_diagnostic;

-- Create user (if needed)
CREATE USER healthai WITH PASSWORD 'your-secure-password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE healthai_super_admin TO healthai;
GRANT ALL PRIVILEGES ON DATABASE healthai_tenant_patient TO healthai;
GRANT ALL PRIVILEGES ON DATABASE healthai_diagnostic TO healthai;
```

### 2.2 Run Database Migrations

```bash
# Navigate to database package
cd packages/database

# Generate Prisma clients
npm run generate

# Run migrations for all databases
npm run migrate:deploy

# Seed initial data (optional)
npm run seed
```

### 2.3 Verify Database Setup

```bash
# Check management database
psql -U healthai -d healthai_super_admin -c "\dt"

# Check application database
psql -U healthai -d healthai_tenant_patient -c "\dt"

# Check diagnostic database
psql -U healthai -d healthai_diagnostic -c "\dt"
```

---

## 🏗️ Step 3: Build the Platform

### 3.1 Install Dependencies

```bash
# From project root
npm install
```

**Important**: This installs dependencies for:

- All 5 portal applications (`apps/*`)
- All shared packages (`packages/*`)
- Root workspace dependencies

The monorepo structure ensures shared packages are linked automatically.

### 3.2 Understanding Shared Packages

Your platform uses a **monorepo with shared packages**. Here's how they work:

#### Shared Packages Structure

```
packages/
├── database/          # Prisma clients, DB connections
├── services/          # Business logic, API services
├── ui/               # Shared React components
├── integrations/     # External API connectors
├── config/           # Shared configuration
└── testing/          # Test utilities
```

#### How Shared Packages Are Deployed

**During Build:**

1. Shared packages are **compiled** during `npm run build`
2. Each portal **bundles** the shared code it uses
3. No separate deployment needed - packages are embedded in portals

**Key Points:**

- ✅ Shared packages are **NOT** deployed separately
- ✅ They are **bundled into** each portal during build
- ✅ Updates to shared packages require **rebuilding all portals**
- ✅ No runtime dependency on `packages/` directory in production

**Example:**

```typescript
// In diagnostic-center portal
import { getDiagnosticTenantContext } from "@healthai/database";
import { LabOrderService } from "@healthai/services";

// During build, these are bundled into the portal
// No need to deploy packages/ separately
```

### 3.3 Generate Prisma Clients

```bash
# Generate all Prisma clients
npm run db:generate
```

This generates:

- Management DB client (`packages/database/src/generated/management-client`)
- Application DB client (`packages/database/src/generated/application-client`)
- Diagnostic DB client (`packages/database/src/generated/diagnostic-client`)

### 3.4 Build All Applications

```bash
# Build entire platform (recommended)
npm run build

# Or build specific portals
npm run build --filter=auth-gateway
npm run build --filter=super-admin-portal
npm run build --filter=diagnostic-center
npm run build --filter=tenant-portal
npm run build --filter=patient-portal
```

**What Happens During Build:**

1. TypeScript compilation
2. Shared packages bundled into each portal
3. Next.js optimization (code splitting, minification)
4. Static assets generated
5. Production-ready bundles created

### 3.5 Verify Builds

Check that `.next` directories exist in each app:

```bash
ls -la apps/auth-gateway/.next
ls -la apps/super-admin/.next
ls -la apps/diagnostic-center/.next
ls -la apps/tenant/.next
ls -la apps/patient/.next
```

**Build Output Structure:**

```
apps/[portal]/.next/
├── standalone/        # Self-contained production build
├── static/           # Static assets (JS, CSS, images)
└── server/           # Server-side code
```

---

## 🚀 Step 4: Deployment Options

### Option A: Traditional Server Deployment

#### 4.1 Using PM2 (Recommended)

Install PM2:

```bash
npm install -g pm2
```

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: "auth-gateway",
      cwd: "./apps/auth-gateway",
      script: "npm",
      args: "start",
      env: {
        PORT: 3004,
        NODE_ENV: "production",
      },
    },
    {
      name: "super-admin",
      cwd: "./apps/super-admin",
      script: "npm",
      args: "start",
      env: {
        PORT: 3000,
        NODE_ENV: "production",
      },
    },
    {
      name: "diagnostic-center",
      cwd: "./apps/diagnostic-center",
      script: "npm",
      args: "start",
      env: {
        PORT: 3002,
        NODE_ENV: "production",
      },
    },
    {
      name: "tenant-portal",
      cwd: "./apps/tenant",
      script: "npm",
      args: "start",
      env: {
        PORT: 3001,
        NODE_ENV: "production",
      },
    },
    {
      name: "patient-portal",
      cwd: "./apps/patient",
      script: "npm",
      args: "start",
      env: {
        PORT: 3003,
        NODE_ENV: "production",
      },
    },
  ],
};
```

Start all services:

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### 4.2 Using Systemd

Create service files for each portal in `/etc/systemd/system/`:

Example: `healthai-auth-gateway.service`

```ini
[Unit]
Description=HealthAI Auth Gateway
After=network.target postgresql.service redis.service

[Service]
Type=simple
User=healthai
WorkingDirectory=/opt/healthai-platform/apps/auth-gateway
Environment="NODE_ENV=production"
Environment="PORT=3004"
EnvironmentFile=/opt/healthai-platform/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start services:

```bash
sudo systemctl enable healthai-auth-gateway
sudo systemctl start healthai-auth-gateway
sudo systemctl status healthai-auth-gateway
```

### Option B: Docker Deployment

#### 4.1 Create Dockerfiles

Each app needs a Dockerfile. Example for auth-gateway:

`apps/auth-gateway/Dockerfile`:

```dockerfile
FROM node:18-alpine AS base

# Install dependencies
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package*.json ./
COPY turbo.json ./
COPY apps/auth-gateway/package.json ./apps/auth-gateway/
COPY packages/*/package.json ./packages/*/
RUN npm ci --only=production

# Build application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run db:generate
RUN npx turbo build --filter=auth-gateway

# Production image
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3004

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/auth-gateway/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/auth-gateway/.next/static ./apps/auth-gateway/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/auth-gateway/public ./apps/auth-gateway/public

USER nextjs
EXPOSE 3004

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3004/api/health || exit 1

CMD ["node", "apps/auth-gateway/server.js"]
```

#### 4.2 Create Docker Compose

`docker-compose.yml`:

```yaml
version: "3.8"

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: healthai
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U healthai"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  auth-gateway:
    build:
      context: .
      dockerfile: apps/auth-gateway/Dockerfile
    ports:
      - "3004:3004"
    environment:
      - NODE_ENV=production
      - PORT=3004
    env_file:
      - .env
    depends_on:
      - postgres
      - redis
    restart: unless-stopped

  super-admin:
    build:
      context: .
      dockerfile: apps/super-admin/Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
    env_file:
      - .env
    depends_on:
      - postgres
      - redis
      - auth-gateway
    restart: unless-stopped

  diagnostic-center:
    build:
      context: .
      dockerfile: apps/diagnostic-center/Dockerfile
    ports:
      - "3002:3002"
    environment:
      - NODE_ENV=production
      - PORT=3002
    env_file:
      - .env
    depends_on:
      - postgres
      - redis
      - auth-gateway
    restart: unless-stopped

  tenant-portal:
    build:
      context: .
      dockerfile: apps/tenant/Dockerfile
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - PORT=3001
    env_file:
      - .env
    depends_on:
      - postgres
      - redis
      - auth-gateway
    restart: unless-stopped

  patient-portal:
    build:
      context: .
      dockerfile: apps/patient/Dockerfile
    ports:
      - "3003:3003"
    environment:
      - NODE_ENV=production
      - PORT=3003
    env_file:
      - .env
    depends_on:
      - postgres
      - redis
      - auth-gateway
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

Deploy with Docker Compose:

```bash
docker-compose up -d
```

### Option C: Cloud Deployment (AWS/Azure/GCP)

#### AWS Deployment

1. **Use AWS Elastic Beanstalk**:

```bash
# Install EB CLI
pip install awsebcli

# Initialize
eb init -p node.js healthai-platform

# Create environment
eb create healthai-production

# Deploy
eb deploy
```

2. **Use AWS ECS with Fargate**:

- Create ECR repositories for each service
- Push Docker images to ECR
- Create ECS task definitions
- Deploy services to ECS cluster

3. **Use AWS App Runner** (simplest):

- Connect to GitHub repository
- Configure build settings
- Deploy automatically on push

#### Vercel Deployment (Next.js optimized)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy each portal
cd apps/auth-gateway && vercel --prod
cd apps/super-admin && vercel --prod
cd apps/diagnostic-center && vercel --prod
cd apps/tenant && vercel --prod
cd apps/patient && vercel --prod
```

---

## 🔒 Step 5: SSL/HTTPS Setup

### Understanding Ports vs Domains

**Important**: When you configure domains with a reverse proxy (Nginx), end users will **NOT** see or use ports directly.

#### Without Reverse Proxy (Development)

```
Users access: http://localhost:3004
              http://localhost:3000
              http://localhost:3002
              etc.
```

❌ **Not suitable for production** - exposes ports, no SSL

#### With Reverse Proxy (Production)

```
Users access: https://auth.yourdomain.com      (port 443)
              https://admin.yourdomain.com     (port 443)
              https://diagnostic.yourdomain.com (port 443)
              etc.
```

✅ **Production setup** - clean URLs, SSL, no exposed ports

**How It Works:**

1. User visits `https://auth.yourdomain.com` (port 443)
2. Nginx receives request on port 443
3. Nginx forwards to `localhost:3004` (internal)
4. Application responds
5. Nginx returns response to user

**Firewall Configuration:**

```bash
# Allow only HTTPS (443) and SSH (22)
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 80/tcp    # HTTP (redirects to HTTPS)
sudo ufw allow 22/tcp    # SSH

# Block direct access to application ports
sudo ufw deny 3000:3004/tcp

# Users can ONLY access via domains, not ports
```

### Using Nginx as Reverse Proxy

Install Nginx:

```bash
sudo apt install nginx certbot python3-certbot-nginx
```

Configure Nginx (`/etc/nginx/sites-available/healthai`):

```nginx
# Auth Gateway
server {
    listen 80;
    server_name auth.yourdomain.com;

    location / {
        proxy_pass http://localhost:3004;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Super Admin
server {
    listen 80;
    server_name admin.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Diagnostic Center
server {
    listen 80;
    server_name diagnostic.yourdomain.com;

    location / {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Tenant Portal
server {
    listen 80;
    server_name tenant.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Patient Portal
server {
    listen 80;
    server_name patient.yourdomain.com;

    location / {
        proxy_pass http://localhost:3003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site and get SSL certificates:

```bash
sudo ln -s /etc/nginx/sites-available/healthai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Get SSL certificates
sudo certbot --nginx -d auth.yourdomain.com
sudo certbot --nginx -d admin.yourdomain.com
sudo certbot --nginx -d diagnostic.yourdomain.com
sudo certbot --nginx -d tenant.yourdomain.com
sudo certbot --nginx -d patient.yourdomain.com
```

---

## 📊 Step 6: Monitoring & Health Checks

### 6.1 Health Check Endpoints

Each portal has a health check endpoint:

- Auth Gateway: `https://auth.yourdomain.com/api/health`
- Super Admin: `https://admin.yourdomain.com/api/health`
- Diagnostic: `https://diagnostic.yourdomain.com/api/health`
- Tenant: `https://tenant.yourdomain.com/api/health`
- Patient: `https://patient.yourdomain.com/api/health`

### 6.2 Setup Monitoring

Create a monitoring script (`scripts/health-check.sh`):

```bash
#!/bin/bash

SERVICES=(
  "auth-gateway:3004"
  "super-admin:3000"
  "diagnostic-center:3002"
  "tenant-portal:3001"
  "patient-portal:3003"
)

for service in "${SERVICES[@]}"; do
  name="${service%%:*}"
  port="${service##*:}"

  if curl -f http://localhost:$port/api/health > /dev/null 2>&1; then
    echo "✅ $name is healthy"
  else
    echo "❌ $name is down"
    # Send alert (email, Slack, etc.)
  fi
done
```

Add to crontab:

```bash
*/5 * * * * /opt/healthai-platform/scripts/health-check.sh
```

### 6.3 Log Management

Configure log rotation (`/etc/logrotate.d/healthai`):

```
/var/log/healthai/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 healthai healthai
    sharedscripts
    postrotate
        systemctl reload healthai-* > /dev/null 2>&1 || true
    endscript
}
```

---

## 🔄 Step 7: Backup & Recovery

### 7.1 Database Backups

Create backup script (`scripts/backup-db.sh`):

```bash
#!/bin/bash

BACKUP_DIR="/backups/healthai"
DATE=$(date +%Y%m%d_%H%M%S)

# Backup management database
pg_dump -U healthai healthai_super_admin > "$BACKUP_DIR/management_$DATE.sql"

# Backup application database
pg_dump -U healthai healthai_tenant_patient > "$BACKUP_DIR/application_$DATE.sql"

# Backup diagnostic database
pg_dump -U healthai healthai_diagnostic > "$BACKUP_DIR/diagnostic_$DATE.sql"

# Compress backups
gzip "$BACKUP_DIR"/*_$DATE.sql

# Delete backups older than 30 days
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete
```

Schedule daily backups:

```bash
0 2 * * * /opt/healthai-platform/scripts/backup-db.sh
```

### 7.2 Application Backups

```bash
# Backup application code
tar -czf /backups/healthai/app_$(date +%Y%m%d).tar.gz /opt/healthai-platform

# Backup environment files
cp /opt/healthai-platform/.env /backups/healthai/env_$(date +%Y%m%d).backup
```

---

## 🚨 Step 8: Security Hardening

### 8.1 Firewall Configuration

```bash
# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Block direct access to application ports
sudo ufw deny 3000:3004/tcp

# Enable firewall
sudo ufw enable
```

### 8.2 Security Headers

Add to Nginx configuration:

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
```

### 8.3 Rate Limiting

Configure in Nginx:

```nginx
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;

location /api/ {
    limit_req zone=api_limit burst=20 nodelay;
    # ... other config
}
```

---

## ✅ Step 9: Verification

### 9.1 Check All Services

```bash
# Check if all services are running
pm2 status

# Or with systemd
systemctl status healthai-*

# Or with Docker
docker-compose ps
```

### 9.2 Test Health Endpoints

```bash
curl https://auth.yourdomain.com/api/health
curl https://admin.yourdomain.com/api/health
curl https://diagnostic.yourdomain.com/api/health
curl https://tenant.yourdomain.com/api/health
curl https://patient.yourdomain.com/api/health
```

### 9.3 Test Authentication Flow

1. Visit auth gateway login page
2. Create test user
3. Login and verify session
4. Access each portal
5. Verify cross-portal authentication

---

## 📝 Post-Deployment Checklist

- [ ] All services running and healthy
- [ ] SSL certificates installed and valid
- [ ] Database migrations completed
- [ ] Backup scripts configured and tested
- [ ] Monitoring and alerting configured
- [ ] Firewall rules applied
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Log rotation configured
- [ ] Health checks passing
- [ ] Cross-portal authentication working
- [ ] Documentation updated with production URLs

---

## 🆘 Troubleshooting

### Service Won't Start

```bash
# Check logs
pm2 logs <service-name>
# or
journalctl -u healthai-<service-name> -f
# or
docker-compose logs <service-name>
```

### Database Connection Issues

```bash
# Test database connection
psql -U healthai -d healthai_super_admin -c "SELECT 1"

# Check if database is running
sudo systemctl status postgresql
```

### Redis Connection Issues

```bash
# Test Redis connection
redis-cli -h localhost -p 6379 -a your-password ping

# Check if Redis is running
sudo systemctl status redis
```

### Port Already in Use

```bash
# Find process using port
sudo lsof -i :3000

# Kill process
sudo kill -9 <PID>
```

---

## 📞 Support

For deployment issues:

1. Check application logs
2. Verify environment variables
3. Test database connectivity
4. Check health endpoints
5. Review this guide
6. Contact platform team

---

## 🔄 Step 10: Automated Updates & CI/CD

### 10.1 Understanding Update Process

When you update shared packages or portal code, you need to:

1. **Update shared packages** → Rebuild **all** portals that use them
2. **Update portal code** → Rebuild **only** that portal
3. **Update database schema** → Run migrations **before** deploying

#### Update Scenarios

**Scenario 1: Shared Package Update**

```bash
# Example: Update @healthai/services
cd packages/services
# Make changes...

# MUST rebuild ALL portals that use it
npm run build --filter=auth-gateway
npm run build --filter=super-admin
npm run build --filter=diagnostic-center
npm run build --filter=tenant-portal
npm run build --filter=patient-portal
```

**Scenario 2: Single Portal Update**

```bash
# Example: Update diagnostic-center only
cd apps/diagnostic-center
# Make changes...

# Only rebuild this portal
npm run build --filter=diagnostic-center
```

**Scenario 3: Database Schema Update**

```bash
# 1. Update Prisma schema
cd packages/database
# Edit schema.prisma...

# 2. Create migration
npx prisma migrate dev --name add_new_field

# 3. Generate new clients
npm run generate

# 4. Rebuild ALL portals (they use new DB client)
cd ../..
npm run build
```

### 10.2 Manual Update Process

```bash
# 1. Pull latest code
git pull origin main

# 2. Install new dependencies (if any)
npm install

# 3. Run database migrations
cd packages/database
npm run migrate:deploy
cd ../..

# 4. Regenerate Prisma clients
npm run db:generate

# 5. Rebuild platform
npm run build

# 6. Restart services
pm2 restart all
# or
sudo systemctl restart healthai-*
# or
docker-compose up -d --build
```

### 10.3 Automated CI/CD Pipeline

#### Option A: GitHub Actions (Recommended)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Run linter
        run: npm run lint

      - name: Run tests
        run: npm run test

      - name: Check build
        run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - uses: actions/checkout@v3

      - name: Deploy to server
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            cd /opt/healthai-platform
            git pull origin main
            npm install
            npm run db:generate
            npm run build
            pm2 restart all

      - name: Health check
        run: |
          sleep 30
          curl -f https://auth.yourdomain.com/api/health
          curl -f https://admin.yourdomain.com/api/health
          curl -f https://diagnostic.yourdomain.com/api/health
          curl -f https://tenant.yourdomain.com/api/health
          curl -f https://patient.yourdomain.com/api/health

      - name: Notify on failure
        if: failure()
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          text: "Deployment failed!"
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

**Setup GitHub Secrets:**

```bash
# In GitHub repository settings → Secrets
SERVER_HOST=your-server-ip
SERVER_USER=healthai
SSH_PRIVATE_KEY=<your-ssh-private-key>
SLACK_WEBHOOK=<your-slack-webhook-url>
```

#### Option B: GitLab CI/CD

Create `.gitlab-ci.yml`:

```yaml
stages:
  - test
  - build
  - deploy

variables:
  NODE_VERSION: "18"

test:
  stage: test
  image: node:18
  script:
    - npm ci
    - npm run lint
    - npm run test
  only:
    - main
    - merge_requests

build:
  stage: build
  image: node:18
  script:
    - npm ci
    - npm run db:generate
    - npm run build
  artifacts:
    paths:
      - apps/*/. next/
    expire_in: 1 hour
  only:
    - main

deploy:
  stage: deploy
  image: alpine:latest
  before_script:
    - apk add --no-cache openssh-client
    - eval $(ssh-agent -s)
    - echo "$SSH_PRIVATE_KEY" | tr -d '\r' | ssh-add -
    - mkdir -p ~/.ssh
    - chmod 700 ~/.ssh
  script:
    - ssh $SERVER_USER@$SERVER_HOST "
      cd /opt/healthai-platform &&
      git pull origin main &&
      npm install &&
      npm run db:generate &&
      npm run build &&
      pm2 restart all
      "
  only:
    - main
```

#### Option C: Simple Webhook Deployment

Create a deployment webhook on your server:

**File**: `/opt/healthai-platform/deploy-webhook.js`

```javascript
const express = require("express");
const { exec } = require("child_process");
const crypto = require("crypto");

const app = express();
app.use(express.json());

const SECRET = process.env.WEBHOOK_SECRET;

app.post("/deploy", (req, res) => {
  // Verify webhook signature
  const signature = req.headers["x-hub-signature-256"];
  const hash = crypto
    .createHmac("sha256", SECRET)
    .update(JSON.stringify(req.body))
    .digest("hex");

  if (`sha256=${hash}` !== signature) {
    return res.status(401).send("Invalid signature");
  }

  console.log("Deployment triggered...");

  exec("cd /opt/healthai-platform && ./deploy.sh", (error, stdout, stderr) => {
    if (error) {
      console.error(`Deployment failed: ${error}`);
      return res.status(500).send("Deployment failed");
    }
    console.log(stdout);
    res.send("Deployment successful");
  });
});

app.listen(9000, () => {
  console.log("Webhook server listening on port 9000");
});
```

**Deployment Script**: `/opt/healthai-platform/deploy.sh`

```bash
#!/bin/bash
set -e

echo "🚀 Starting deployment..."

# 1. Pull latest code
echo "📥 Pulling latest code..."
git pull origin main

# 2. Install dependencies
echo "📦 Installing dependencies..."
npm install

# 3. Run migrations
echo "🗄️ Running database migrations..."
cd packages/database
npm run migrate:deploy
cd ../..

# 4. Generate Prisma clients
echo "🔧 Generating Prisma clients..."
npm run db:generate

# 5. Build platform
echo "🏗️ Building platform..."
npm run build

# 6. Restart services
echo "🔄 Restarting services..."
pm2 restart all

# 7. Health check
echo "🏥 Running health checks..."
sleep 10
curl -f http://localhost:3004/api/health || exit 1
curl -f http://localhost:3000/api/health || exit 1
curl -f http://localhost:3002/api/health || exit 1
curl -f http://localhost:3001/api/health || exit 1
curl -f http://localhost:3003/api/health || exit 1

echo "✅ Deployment successful!"
```

Make it executable:

```bash
chmod +x /opt/healthai-platform/deploy.sh
```

### 10.4 Zero-Downtime Deployment

#### Using PM2 Cluster Mode

**Update `ecosystem.config.js`:**

```javascript
module.exports = {
  apps: [
    {
      name: "auth-gateway",
      cwd: "./apps/auth-gateway",
      script: "npm",
      args: "start",
      instances: 2, // Run 2 instances
      exec_mode: "cluster", // Cluster mode
      wait_ready: true,
      listen_timeout: 10000,
      kill_timeout: 5000,
      env: {
        PORT: 3004,
        NODE_ENV: "production",
      },
    },
    // ... other services
  ],
};
```

**Deploy with zero downtime:**

```bash
pm2 reload ecosystem.config.js
```

PM2 will:

1. Start new instances
2. Wait for them to be ready
3. Gracefully shutdown old instances
4. No downtime!

#### Using Blue-Green Deployment

**Setup:**

```bash
# Create two deployment directories
/opt/healthai-platform-blue/
/opt/healthai-platform-green/

# Nginx points to active deployment
upstream backend {
  server localhost:3004;  # Blue
  # server localhost:3014;  # Green (commented out)
}
```

**Deployment Process:**

1. Deploy to inactive environment (green)
2. Test green environment
3. Switch Nginx to green
4. Reload Nginx (no downtime)
5. Green becomes active, blue becomes inactive

### 10.5 Rollback Procedure

If deployment fails:

```bash
# 1. Immediate rollback
git revert HEAD
git push

# 2. Or restore from backup
cd /opt/healthai-platform
git reset --hard <previous-commit-hash>

# 3. Rebuild and restart
npm run build
pm2 restart all

# 4. Verify
curl http://localhost:3004/api/health
```

**Automated Rollback:**

Add to deployment script:

```bash
# Save current commit before deploying
PREVIOUS_COMMIT=$(git rev-parse HEAD)

# Deploy...
if [ $? -ne 0 ]; then
  echo "❌ Deployment failed, rolling back..."
  git reset --hard $PREVIOUS_COMMIT
  npm run build
  pm2 restart all
  exit 1
fi
```

### 10.6 Database Migration Strategy

**Safe Migration Process:**

```bash
# 1. Backup database BEFORE migration
pg_dump -U healthai healthai_super_admin > backup_before_migration.sql

# 2. Run migration
cd packages/database
npm run migrate:deploy

# 3. If migration fails, restore backup
psql -U healthai healthai_super_admin < backup_before_migration.sql
```

**For Breaking Changes:**

1. **Phase 1**: Add new column (nullable)
2. **Deploy**: Application uses old column
3. **Phase 2**: Migrate data to new column
4. **Deploy**: Application uses new column
5. **Phase 3**: Remove old column

### 10.7 Monitoring Deployments

**Add deployment tracking:**

```bash
# In deploy.sh
DEPLOYMENT_ID=$(date +%Y%m%d_%H%M%S)
echo "Deployment ID: $DEPLOYMENT_ID" >> /var/log/healthai/deployments.log

# Log to monitoring service
curl -X POST https://your-monitoring-service.com/deployments \
  -H "Content-Type: application/json" \
  -d "{
    \"deployment_id\": \"$DEPLOYMENT_ID\",
    \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"status\": \"success\"
  }"
```

---

## 📊 Step 11: Production Checklist

### Pre-Deployment

- [ ] All tests passing
- [ ] Database backup created
- [ ] Environment variables configured
- [ ] SSL certificates valid
- [ ] Monitoring configured
- [ ] Rollback plan documented

### During Deployment

- [ ] Services stopped gracefully
- [ ] Database migrations run
- [ ] Code deployed
- [ ] Services restarted
- [ ] Health checks passing

### Post-Deployment

- [ ] All portals accessible
- [ ] Authentication working
- [ ] Database queries working
- [ ] No errors in logs
- [ ] Performance metrics normal
- [ ] Monitoring alerts configured

---

**Last Updated**: January 2026
**Platform Version**: 1.0.0
