# @healthai/config

Centralized configuration management for the HealthAI platform.

## Purpose

Eliminates hardcoded URLs across all portals by providing a single source of truth for service URLs.

## Installation

This package is internal to the HealthAI monorepo. It's automatically available to all apps and packages.

```typescript
import { ServiceURLs } from '@healthai/config'
```

## Usage

### Basic Usage

```typescript
import { ServiceURLs } from '@healthai/config'

// Get auth gateway URL
const authUrl = ServiceURLs.authGateway.public
// Returns: process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL

// Get super admin API URL
const apiUrl = ServiceURLs.superAdmin.api
// Returns: process.env.SUPER_ADMIN_API_BASE_URL
```

### Available URLs

| Service | Property | Environment Variable |
|---------|----------|---------------------|
| Auth Gateway (Public) | `ServiceURLs.authGateway.public` | `NEXT_PUBLIC_AUTH_GATEWAY_URL` |
| Auth Gateway (Internal) | `ServiceURLs.authGateway.internal` | `AUTH_GATEWAY_URL` |
| Super Admin (Public) | `ServiceURLs.superAdmin.public` | `NEXT_PUBLIC_SUPER_ADMIN_URL` |
| Super Admin (API) | `ServiceURLs.superAdmin.api` | `SUPER_ADMIN_API_BASE_URL` |
| Diagnostic Center | `ServiceURLs.diagnostic.public` | `NEXT_PUBLIC_DIAGNOSTIC_URL` |
| Tenant Portal | `ServiceURLs.tenant.public` | `NEXT_PUBLIC_TENANT_URL` |
| Patient Portal | `ServiceURLs.patient.public` | `NEXT_PUBLIC_PATIENT_URL` |

### Validation

Call `ServiceURLs.validate()` at application startup to ensure all required environment variables are set:

```typescript
// In your app's root layout or _app.tsx
import { ServiceURLs } from '@healthai/config'

// This will throw an error if any required env var is missing
ServiceURLs.validate()
```

## Environment Variables

Create a `.env` file in your app directory with these variables:

```bash
# Auth Gateway
NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3004
AUTH_GATEWAY_URL=http://localhost:3004

# Super Admin
NEXT_PUBLIC_SUPER_ADMIN_URL=http://localhost:3000
SUPER_ADMIN_API_BASE_URL=http://localhost:3000/api

# Diagnostic Center
NEXT_PUBLIC_DIAGNOSTIC_URL=http://localhost:3003

# Tenant Portal
NEXT_PUBLIC_TENANT_URL=http://localhost:3001

# Patient Portal
NEXT_PUBLIC_PATIENT_URL=http://localhost:3002
```

## Benefits

- ✅ **No Hardcoded URLs**: All URLs come from environment variables
- ✅ **Type Safe**: Full TypeScript support with autocomplete
- ✅ **Fail Fast**: Missing environment variables throw helpful errors
- ✅ **Single Source of Truth**: Change URLs in one place
- ✅ **Environment Aware**: Different URLs for dev/staging/production

## Migration Guide

### Before (Hardcoded URLs)

```typescript
// ❌ Bad: Hardcoded URL
const response = await fetch('http://localhost:3004/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password })
})
```

### After (Using @healthai/config)

```typescript
// ✅ Good: Using ServiceURLs
import { ServiceURLs } from '@healthai/config'

const response = await fetch(`${ServiceURLs.authGateway.internal}/api/auth/login`, {
  method: 'POST',
  body: JSON.stringify({ email, password })
})
```

## ESLint Integration

The root `.eslintrc.js` enforces this pattern:

```javascript
// This will cause an ESLint error:
const url = 'http://localhost:3004'  // ❌ Error: Hardcoded URL forbidden

// This is allowed:
import { ServiceURLs } from '@healthai/config'
const url = ServiceURLs.authGateway.public  // ✅ OK
```

## Related Packages

- `@healthai/proxy` - Uses ServiceURLs for authentication proxy
- `@healthai/services` - Uses ServiceURLs for inter-service communication
