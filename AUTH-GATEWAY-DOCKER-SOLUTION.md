# Auth Gateway Docker Deployment - Solution Guide

## Problem Summary

You attempted to deploy the Auth Gateway in Docker using the standalone build from `apps/auth-gateway` directory, but encountered errors:

```
failed to checksum file .next/dev/node_modules/pg-587764f78a6c7a9c:
archive/tar: unknown file mode ?rwxr-xr-x
```

## Root Cause

The Auth Gateway is part of a **monorepo** with workspace dependencies:

- `@healthai/database`
- `@healthai/services`
- `@healthai/ui`
- `@healthai/integrations`

These packages have nested dependencies that cannot be resolved in a standalone Docker build from the `apps/auth-gateway` directory.

## ✅ Working Solution: Docker Compose

### Quick Start

**From the ROOT directory of the project:**

```powershell
# Deploy auth-gateway with infrastructure
docker-compose -f docker-compose.qa.yml up -d postgres redis auth-gateway
```

Or use the deployment script:

```powershell
.\deploy-auth-gateway.ps1
```

### What This Does

1. Starts PostgreSQL (port 5432)
2. Starts Redis (port 6379)
3. Builds and starts Auth Gateway (port 3004)

### Access Points

- **Login**: http://localhost:3004/login
- **Health Check**: http://localhost:3004/api/health
- **Activate Account**: http://localhost:3004/activate

## Alternative: Local Development

For development without Docker:

```powershell
# From ROOT directory
npm install
npm run dev
```

Auth gateway will run on http://localhost:3004

## Useful Commands

```powershell
# View logs
docker logs -f healthai-auth-gateway-qa

# Stop services
docker-compose -f docker-compose.qa.yml stop

# Remove containers
docker-compose -f docker-compose.qa.yml down

# Rebuild and restart
docker-compose -f docker-compose.qa.yml up -d --build auth-gateway

# View all services
docker-compose -f docker-compose.qa.yml ps
```

## Environment Configuration

Create a `.env` file in the root directory:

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
SESSION_SECRET=your-session-secret-change-me
NEXTAUTH_SECRET=your-nextauth-secret-change-me
NEXTAUTH_URL=http://localhost:3004
JWT_SECRET=your-jwt-secret-change-me
```

## Why Standalone Build Doesn't Work

### Issue 1: Workspace Dependencies

The auth-gateway imports from workspace packages:

```typescript
import { PrismaClient } from "@healthai/database";
import { SessionService } from "@healthai/services";
import { Button } from "@healthai/ui";
```

These packages aren't available when building from `apps/auth-gateway`.

### Issue 2: Nested Dependencies

Workspace packages have their own dependencies:

- `@healthai/ui` → needs `sonner`, `lucide-react`
- `@healthai/services` → needs `xlsx`, `file-saver`, `@prisma/client`

### Issue 3: Build Artifacts

The `.next` directory contains development build artifacts with symlinks that cause Docker build errors.

## Deployment Options Comparison

| Method                    | Status         | Use Case                |
| ------------------------- | -------------- | ----------------------- |
| Docker Compose            | ✅ Working     | QA, Testing, Production |
| Local Dev (`npm run dev`) | ✅ Working     | Development             |
| Standalone Docker Build   | ❌ Not Working | Not Supported           |

## Full Platform Deployment

To deploy all services:

```powershell
docker-compose -f docker-compose.qa.yml up -d
```

This starts:

- PostgreSQL (5432)
- Redis (6379)
- Auth Gateway (3004)
- Super Admin (3000)
- Tenant Portal (3001)
- Patient Portal (3002)
- Diagnostic Center (3003)

## Troubleshooting

### Port Already in Use

```powershell
# Find process using port 3004
netstat -ano | findstr :3004

# Kill the process (replace PID)
taskkill /PID <PID> /F
```

### Build Fails

```powershell
# Clean Docker cache
docker system prune -a

# Rebuild
docker-compose -f docker-compose.qa.yml up -d --build
```

### Database Connection Issues

```powershell
# Check PostgreSQL status
docker ps | findstr postgres

# View logs
docker logs healthai-postgres-qa
```

## Files Created

During troubleshooting, these files were created:

1. **Root Directory:**
   - `deploy-auth-gateway.ps1` - Quick deployment script
   - `AUTH-GATEWAY-DOCKER-SOLUTION.md` - This file

2. **apps/auth-gateway:**
   - `DOCKER-COMPOSE-DEPLOY.md` - Detailed deployment guide
   - `clean-next.ps1` - Cleanup script (not needed with Docker Compose)
   - Updated `BUILD-INSTRUCTIONS.md` - Build documentation

3. **docker/ directory:**
   - `AUTH-GATEWAY-STATUS.md` - Status and alternatives
   - Various deployment scripts (use Docker Compose instead)

## Recommended Workflow

### For Development

```powershell
npm run dev
```

### For Testing/QA

```powershell
docker-compose -f docker-compose.qa.yml up -d auth-gateway
```

### For Production

Use a CI/CD pipeline with Docker Compose or Kubernetes that handles the monorepo structure.

## Summary

✅ **DO**: Use `docker-compose -f docker-compose.qa.yml up -d auth-gateway` from root  
✅ **DO**: Use `npm run dev` from root for development  
❌ **DON'T**: Try to build from `apps/auth-gateway` directory  
❌ **DON'T**: Use standalone Docker build scripts

The Docker Compose configuration is tested, working, and the recommended approach for deploying the Auth Gateway.

## Next Steps

1. Navigate to root directory
2. Run `.\deploy-auth-gateway.ps1`
3. Access http://localhost:3004/login
4. Check health at http://localhost:3004/api/health

That's it! 🎉
