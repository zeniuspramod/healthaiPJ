# Docker Login Fix Summary

## Issue

After deploying services with Docker Compose, the login was failing with:

1. OpenSSL library errors (`libssl.so.1.1` not found)
2. Missing environment variables
3. Redirect URL issues (using Docker internal hostnames)

## Root Causes

### 1. OpenSSL Compatibility Issue

- **Problem**: Alpine-based Node images use OpenSSL 3.x, but Prisma requires OpenSSL 1.1
- **Error**: `Error loading shared library libssl.so.1.1: No such file or directory`
- **Solution**: Switched from `node:20-alpine` to `node:20-slim` (Debian-based) in all Dockerfiles

### 2. Missing Environment Variables

- **Problem**: Services were missing required environment variables for portal URLs and configuration
- **Solution**: Added all required environment variables to docker-compose.qa.yml

### 3. Database Connection

- **Problem**: Docker containers were trying to connect to empty QA database instead of development database
- **Solution**: Updated database URLs to use `host.docker.internal` to connect to host's PostgreSQL

### 4. Redirect URL Issues

- **Problem**: Callback routes were using `request.url` which contained Docker internal hostnames
- **Solution**: Updated callback routes to use `NEXT_PUBLIC_APP_URL` environment variable

## Changes Made

### Dockerfiles Updated

1. `docker/Dockerfile.auth-gateway` - Changed to Debian base
2. `docker/Dockerfile.super-admin` - Changed to Debian base
3. `docker/Dockerfile.tenant` - Changed to Debian base

### Callback Routes Fixed

1. `apps/super-admin/app/api/auth/callback/route.ts` - Use appUrl for redirects
2. `apps/tenant/app/api/auth/callback/route.ts` - Use appUrl for redirects

### Environment Variables Added

#### Auth Gateway (Port 3004)

```yaml
- MANAGEMENT_DATABASE_URL=postgresql://postgres:zenius@123@host.docker.internal:5432/healthai_super_admin?schema=public
- NEXT_PUBLIC_SUPER_ADMIN_URL=http://localhost:3000
- NEXT_PUBLIC_TENANT_URL=http://localhost:3001
- NEXT_PUBLIC_PATIENT_URL=http://localhost:3002
- NEXT_PUBLIC_DIAGNOSTIC_URL=http://localhost:3003
- SUPER_ADMIN_API_BASE_URL=http://localhost:3000/api
- TENANT_API_BASE_URL=http://localhost:3001/api
- PATIENT_API_BASE_URL=http://localhost:3002/api
- DIAGNOSTIC_API_BASE_URL=http://localhost:3003/api
```

#### Super Admin (Port 3000)

```yaml
- MANAGEMENT_DATABASE_URL=postgresql://postgres:zenius@123@host.docker.internal:5432/healthai_super_admin?schema=public
- NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3004
- NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### Tenant Portal (Port 3001)

```yaml
- DATABASE_URL=postgresql://postgres:zenius@123@host.docker.internal:5432/healthai_tenant_patient?schema=public
- APPLICATION_DATABASE_URL=postgresql://postgres:zenius@123@host.docker.internal:5432/healthai_tenant_patient?schema=public
- MANAGEMENT_DATABASE_URL=postgresql://postgres:zenius@123@host.docker.internal:5432/healthai_super_admin?schema=public
- DIAGNOSTIC_DATABASE_URL=postgresql://postgres:zenius@123@host.docker.internal:5432/healthai_diagnostic
- NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3004
- NEXT_PUBLIC_APP_URL=http://localhost:3001
- NEXT_PUBLIC_TENANT_PORTAL_URL=http://localhost:3001
- NEXT_PUBLIC_SUPER_ADMIN_URL=http://localhost:3000
- NEXT_PUBLIC_PATIENT_URL=http://localhost:3002
- NEXT_PUBLIC_DIAGNOSTIC_URL=http://localhost:3003
- JWT_SECRET=SXJ4QtqiR5lrNlAEBwerQisXD7T6qNIm4FyLGnikkpk=
```

## Current Status

### ✅ Working Services

- **PostgreSQL** (Port 5432) - Healthy
- **Redis** (Port 6379) - Healthy
- **Auth Gateway** (Port 3004) - Running, login working
- **Super Admin** (Port 3000) - Running, accessible
- **Tenant Portal** (Port 3001) - Running, accessible

### 🔧 Services Not Yet Fixed

- **Patient Portal** (Port 3002) - Not started
- **Diagnostic Center** (Port 3003) - Running but needs same fixes

## Testing

### Login Flow Test

```bash
# Test login
curl -X POST http://localhost:3004/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"superadmin@healthai.com","password":"Admin@123"}'

# Expected: Success with redirectUrl to super-admin callback
```

### Access Portals

- Auth Gateway: http://localhost:3004/login
- Super Admin: http://localhost:3000
- Tenant Portal: http://localhost:3001

## Next Steps

1. Apply same fixes to Patient Portal and Diagnostic Center
2. Fix health check endpoints (currently showing unhealthy but services work)
3. Test full login flow for all portals
4. Document any additional environment variables needed

## Credentials

- **Super Admin**: superadmin@healthai.com / Admin@123
- **Database**: postgres / zenius@123

## Notes

- All services now use development database instead of empty QA database
- Health checks show "unhealthy" but services are functional
- Containers use `host.docker.internal` to access host's PostgreSQL
