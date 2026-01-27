# HealthAI Platform - Quick Start Deployment

## 🚀 Deploy in 5 Minutes

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+

### Step 1: Clone and Setup

```bash
git clone <your-repo-url>
cd healthai-platform
cp .env.example .env
```

### Step 2: Configure Environment

Edit `.env` and set these **required** variables:

```bash
# Database URLs
MANAGEMENT_DATABASE_URL="postgresql://user:pass@host:5432/healthai_super_admin"
APPLICATION_DATABASE_URL="postgresql://user:pass@host:5432/healthai_tenant_patient"
DIAGNOSTIC_DATABASE_URL="postgresql://user:pass@host:5432/healthai_diagnostic"

# Security Keys (generate with: openssl rand -base64 32)
SESSION_SECRET="your-32-char-secret"
DATABASE_ENCRYPTION_KEY="your-32-byte-base64-key"

# Redis
REDIS_HOST="localhost"
REDIS_PORT="6379"
REDIS_PASSWORD="your-redis-password"

# Auth Gateway
AUTH_GATEWAY_URL="http://localhost:3004"
```

### Step 3: Deploy

#### Option A: Automated Script (Recommended)

**Linux/Mac:**

```bash
chmod +x deploy.sh
./deploy.sh
```

**Windows:**

```powershell
.\deploy.ps1
```

#### Option B: Manual Steps

```bash
# Install dependencies
npm install

# Generate Prisma clients
cd packages/database && npm run generate && cd ../..

# Run migrations
cd packages/database && npm run migrate:deploy && cd ../..

# Build
npm run build

# Start with PM2
npm install -g pm2
pm2 start ecosystem.config.js
```

### Step 4: Verify

Visit these URLs:

- Auth Gateway: http://localhost:3004
- Super Admin: http://localhost:3000
- Diagnostic Center: http://localhost:3002
- Tenant Portal: http://localhost:3001
- Patient Portal: http://localhost:3003

Check health:

```bash
curl http://localhost:3004/api/health
curl http://localhost:3000/api/health
curl http://localhost:3002/api/health
curl http://localhost:3001/api/health
curl http://localhost:3003/api/health
```

---

## 🐳 Docker Deployment

### Quick Start with Docker Compose

```bash
# Create .env file
cp .env.example .env

# Edit .env with your configuration
nano .env

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

---

## 🌐 Production Deployment

For production deployment with SSL, domain names, and monitoring:

1. **Read the full guide**: See `DEPLOYMENT_GUIDE.md`
2. **Use the checklist**: See `DEPLOYMENT_CHECKLIST.md`
3. **Configure SSL**: Use Nginx + Let's Encrypt
4. **Setup monitoring**: Configure health checks and alerts
5. **Enable backups**: Schedule automated database backups

---

## 📊 Port Reference

| Service           | Port | URL                   |
| ----------------- | ---- | --------------------- |
| Auth Gateway      | 3004 | http://localhost:3004 |
| Super Admin       | 3000 | http://localhost:3000 |
| Diagnostic Center | 3002 | http://localhost:3002 |
| Tenant Portal     | 3001 | http://localhost:3001 |
| Patient Portal    | 3003 | http://localhost:3003 |
| PostgreSQL        | 5432 | -                     |
| Redis             | 6379 | -                     |

---

## 🔧 Common Commands

### PM2 Management

```bash
pm2 status              # View all services
pm2 logs                # View logs
pm2 restart all         # Restart all services
pm2 stop all            # Stop all services
pm2 delete all          # Remove all services
```

### Docker Management

```bash
docker-compose ps       # View services
docker-compose logs -f  # View logs
docker-compose restart  # Restart services
docker-compose down     # Stop services
docker-compose up -d    # Start services
```

### Database Operations

```bash
# Backup
pg_dump -U healthai healthai_super_admin > backup.sql

# Restore
psql -U healthai healthai_super_admin < backup.sql

# Migrations
cd packages/database
npm run migrate:deploy
```

---

## 🆘 Troubleshooting

### Service won't start

```bash
# Check logs
pm2 logs <service-name>

# Check port availability
netstat -tulpn | grep <port>

# Kill process on port
kill -9 $(lsof -t -i:<port>)
```

### Database connection error

```bash
# Test connection
psql -U healthai -d healthai_super_admin -c "SELECT 1"

# Check if PostgreSQL is running
sudo systemctl status postgresql
```

### Build errors

```bash
# Clean and rebuild
rm -rf node_modules package-lock.json
rm -rf apps/*/node_modules apps/*/.next
npm install
npm run build
```

---

## 📞 Need Help?

1. Check `DEPLOYMENT_GUIDE.md` for detailed instructions
2. Review `DEPLOYMENT_CHECKLIST.md` for complete checklist
3. Check application logs for errors
4. Verify environment variables are set correctly
5. Ensure all prerequisites are installed

---

## 🎯 Next Steps After Deployment

1. **Configure SSL**: Set up HTTPS with valid certificates
2. **Setup Monitoring**: Configure uptime and performance monitoring
3. **Enable Backups**: Schedule automated database backups
4. **Security Hardening**: Configure firewall, rate limiting, security headers
5. **Load Testing**: Test performance under load
6. **Documentation**: Update with your specific configuration

---

**Quick Links:**

- [Full Deployment Guide](DEPLOYMENT_GUIDE.md)
- [Deployment Checklist](DEPLOYMENT_CHECKLIST.md)
- [Architecture Documentation](AI_CONTEXT.md)
