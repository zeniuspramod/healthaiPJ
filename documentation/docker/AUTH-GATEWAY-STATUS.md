# Auth Gateway Docker Build - Current Status

## Issue Summary

The Auth Gateway Docker build is failing due to complex monorepo dependency issues. The build process encounters missing modules from workspace packages.

### Root Cause

1. **Workspace Dependencies**: Auth Gateway depends on:
   - `@healthai/database`
   - `@healthai/services`
   - `@healthai/ui`
   - `@healthai/integrations`

2. **Nested Dependencies**: These workspace packages have their own dependencies:
   - `@healthai/ui` needs: `sonner`, `lucide-react`, etc.
   - `@healthai/services` needs: `xlsx`, `file-saver`, `@prisma/client`, etc.

3. **Build Order**: Workspace packages must be built before auth-gateway, but their dependencies aren't being resolved correctly in the Docker build context.

## Current Errors

```
Module not found: Can't resolve 'sonner'
Module not found: Can't resolve 'xlsx'
Module not found: Can't resolve 'file-saver'
Module not found: Can't resolve '@prisma/client'
```

## Working Alternatives

### Option 1: Run Locally (Recommended for Development)

```bash
# From root directory
npm install
npm run dev

# Auth gateway will run on http://localhost:3004
```

### Option 2: Use Docker Compose for Full Stack

The full stack deployment works because it builds all services together:

```bash
# From root directory
docker-compose -f docker-compose.qa.yml up -d
```

This will start:

- PostgreSQL
- Redis
- Auth Gateway (port 3004)
- Super Admin (port 3000)
- Tenant Portal (port 3001)
- Patient Portal (port 3002)
- Diagnostic Center (port 3003)

### Option 3: Fix Package Dependencies (Advanced)

To fix the Docker build, we need to:

1. **Ensure all workspace packages have their dependencies installed**
2. **Build workspace packages in correct order**
3. **Copy built packages to the final image**

This requires significant Dockerfile changes and is complex for a monorepo.

## Recommended Approach

**For Development:**

```bash
npm run dev
```

**For QA/Testing:**

```bash
docker-compose -f docker-compose.qa.yml up -d
```

**For Production:**

- Use a CI/CD pipeline that handles monorepo builds properly
- Consider using tools like Nx or Turborepo's remote caching
- Or deploy each service separately after building the entire monorepo

## Next Steps

If you need standalone Docker deployment:

1. **Simplify Dependencies**: Remove unused imports from auth-gateway
2. **Bundle Workspace Packages**: Pre-build and bundle workspace packages
3. **Use Multi-Stage Build**: Build entire monorepo, then copy only auth-gateway artifacts

## Quick Start (What Works Now)

```bash
# Development
cd /path/to/healthai-platform
npm install
npm run dev
# Access: http://localhost:3004

# Full Stack with Docker
docker-compose -f docker-compose.qa.yml up -d
# Access: http://localhost:3004
```

## Files Created

- `.dockerignore` - Root ignore file (prevents .next from being copied)
- `docker/Dockerfile.auth-gateway` - Multi-stage Dockerfile (needs fixes)
- `docker/clean-and-deploy-auth-gateway.ps1` - Cleanup and deploy script
- `docker/deploy-auth-gateway.ps1` - Simple deploy script
- Various documentation files

## Support

For immediate deployment needs, use Docker Compose:

```bash
docker-compose -f docker-compose.qa.yml up -d auth-gateway
```

This is the tested and working approach for the full platform.
