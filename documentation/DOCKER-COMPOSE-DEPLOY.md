# Auth Gateway - Docker Compose Deployment

## ⚠️ Important: Standalone Docker Build Not Supported

The standalone Docker build from `apps/auth-gateway` directory **does not work** due to monorepo workspace dependencies. The auth-gateway depends on:

- `@healthai/database`
- `@healthai/services`
- `@healthai/ui`
- `@healthai/integrations`

These packages have nested dependencies that cannot be resolved in a standalone build.

## ✅ Working Solution: Docker Compose

Use Docker Compose from the **root directory** to deploy auth-gateway.

### Option 1: Deploy Only Auth Gateway + Infrastructure

```powershell
# From root directory
cd /path/to/healthai-platform

# Start only auth-gateway with required services
docker-compose -f docker-compose.qa.yml up -d postgres redis auth-gateway
```

This will start:

- PostgreSQL (port 5432)
- Redis (port 6379)
- Auth Gateway (port 3004)

### Option 2: Deploy Full Platform

```powershell
# From root directory
docker-compose -f docker-compose.qa.yml up -d
```

This will start all services:

- PostgreSQL (port 5432)
- Redis (port 6379)
- Auth Gateway (port 3004)
- Super Admin (port 3000)
- Tenant Portal (port 3001)
- Patient Portal (port 3002)
- Diagnostic Center (port 3003)

## Access Points

After deployment:

- **Login**: http://localhost:3004/login
- **Health Check**: http://localhost:3004/api/health
- **Activate Account**: http://localhost:3004/activate

## Useful Commands

```powershell
# View logs
docker logs -f healthai-auth-gateway-qa

# Stop services
docker-compose -f docker-compose.qa.yml stop

# Stop and remove containers
docker-compose -f docker-compose.qa.yml down

# Rebuild and restart
docker-compose -f docker-compose.qa.yml up -d --build auth-gateway

# View all running services
docker-compose -f docker-compose.qa.yml ps
```

## Environment Variables

Create a `.env` file in the root directory with:

```env
# Database
POSTGRES_DB=healthai_qa
POSTGRES_USER=healthai
POSTGRES_PASSWORD=healthai_qa_password
POSTGRES_PORT=5432

# Redis
REDIS_PORT=6379

# Auth Gateway
AUTH_GATEWAY_PORT=3004
SESSION_SECRET=your-session-secret-here
NEXTAUTH_SECRET=your-nextauth-secret-here
NEXTAUTH_URL=http://localhost:3004
```

## Development Alternative

For development, run locally without Docker:

```powershell
# From root directory
npm install
npm run dev
```

Auth gateway will be available at http://localhost:3004

## Troubleshooting

### Build Fails

```powershell
# Clean Docker cache and rebuild
docker-compose -f docker-compose.qa.yml down
docker system prune -a
docker-compose -f docker-compose.qa.yml up -d --build
```

### Port Already in Use

```powershell
# Check what's using the port
netstat -ano | findstr :3004

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

### Database Connection Issues

```powershell
# Check if PostgreSQL is running
docker ps | findstr postgres

# View PostgreSQL logs
docker logs healthai-postgres-qa
```

## Why Standalone Docker Build Doesn't Work

The error you encountered:

```
failed to checksum file .next/dev/node_modules/pg-587764f78a6c7a9c
```

This happens because:

1. `.next` directories contain build artifacts with symlinks
2. Workspace dependencies aren't resolved in standalone builds
3. The build context doesn't include the entire monorepo structure

**Solution**: Always use Docker Compose from the root directory, which handles the monorepo structure correctly.

## Summary

✅ **Use**: `docker-compose -f docker-compose.qa.yml up -d auth-gateway` from root  
❌ **Don't use**: `docker build` or `docker-run.ps1` from `apps/auth-gateway`

The Docker Compose configuration is tested and working for the entire platform.
