# Subdomain-Based Authentication

## Overview

The tenant portal now supports subdomain-based authentication that automatically determines the tenant and routes to the appropriate database based on the request subdomain.

## How It Works

### 1. Subdomain Detection
- **With Subdomain**: `tenant1.healthai.com` → extracts `tenant1` as tenant identifier
- **Without Subdomain**: `localhost:3001` → falls back to shared database authentication

### 2. Tenant Lookup
- Queries Super Admin API: `/api/tenants/by-subdomain/{subdomain}`
- Retrieves tenant configuration including deployment model and database URL
- Caches configuration for 5 minutes to improve performance

### 3. Database Routing
- **Shared Deployment**: Uses shared database with tenant filtering
- **Isolated Deployment**: Uses tenant's dedicated database

### 4. Authentication Flow
```
User Login Request
       ↓
Extract Subdomain (if present)
       ↓
Query Super Admin API for Tenant Config
       ↓
Create Database Client (Shared or Isolated)
       ↓
Authenticate User
       ↓
Create Session with Tenant Context
```

## Configuration

### Environment Variables

#### Tenant Portal (.env)
```env
# Shared Database (fallback)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/healthai_tenant_patient"

# Super Admin API
SUPER_ADMIN_API_BASE_URL="http://localhost:3000"
SUPER_ADMIN_API_KEY="super-admin-api-key-placeholder"

# NextAuth
NEXTAUTH_SECRET="tenant-portal-secret-key-change-in-production"
NEXTAUTH_URL="http://localhost:3001"
```

#### Super Admin Portal (.env)
```env
# Super Admin API Key (must match tenant portal)
SUPER_ADMIN_API_KEY="super-admin-api-key-placeholder"
```

## API Endpoints

### Super Admin Portal

#### Get Tenant by Subdomain
```
GET /api/tenants/by-subdomain/{subdomain}
Authorization: Bearer {SUPER_ADMIN_API_KEY}

Response:
{
  "tenantId": "tenant-123",
  "tenantName": "Hospital ABC",
  "deploymentModel": "shared|isolated",
  "subdomain": "hospital-abc",
  "databaseUrl": "postgresql://..." // Only for isolated
}
```

#### Get Tenant Config by ID
```
GET /api/tenants/{id}/config
Authorization: Bearer {SUPER_ADMIN_API_KEY}

Response:
{
  "tenantId": "tenant-123",
  "tenantName": "Hospital ABC", 
  "deploymentModel": "shared|isolated",
  "subdomain": "hospital-abc",
  "databaseUrl": "postgresql://..." // Only for isolated
}
```

## Authentication Scenarios

### Scenario 1: Subdomain with Shared Database
```
URL: tenant1.healthai.com/login
Flow:
1. Extract "tenant1" from subdomain
2. Query Super Admin API → deploymentModel: "shared"
3. Use shared database with tenant filtering
4. Verify user belongs to tenant1
```

### Scenario 2: Subdomain with Isolated Database
```
URL: hospital-abc.healthai.com/login
Flow:
1. Extract "hospital-abc" from subdomain
2. Query Super Admin API → deploymentModel: "isolated", databaseUrl: "..."
3. Use isolated database connection
4. Authenticate directly (no tenant filtering needed)
```

### Scenario 3: No Subdomain (Fallback)
```
URL: localhost:3001/login
Flow:
1. No subdomain detected
2. Use shared database connection
3. Authenticate user and determine tenant from user record
```

## Security Features

### 1. API Key Authentication
- All Super Admin API calls require valid API key
- API key configured in environment variables

### 2. Tenant Isolation
- Subdomain-based tenant boundaries
- Database-level isolation for isolated deployments
- Application-level filtering for shared deployments

### 3. Configuration Caching
- Tenant configurations cached for 5 minutes
- Reduces API calls and improves performance
- Cache invalidation on errors

### 4. Input Validation
- Subdomain format validation (alphanumeric + hyphens)
- Reserved subdomain protection (www, api, admin, etc.)
- Host header validation

## Testing

### Local Development
```bash
# Start Super Admin Portal
cd super-admin-portal
npm run dev  # Port 3000

# Start Tenant Portal  
cd tenant-portal
npm run dev  # Port 3001

# Test subdomain authentication
# Note: Use hosts file or DNS for subdomain testing
```

### Test Scenarios
1. **Valid Subdomain**: `tenant1.localhost:3001`
2. **Invalid Subdomain**: `www.localhost:3001` 
3. **No Subdomain**: `localhost:3001`
4. **Unknown Tenant**: `nonexistent.localhost:3001`

### Test Script
```bash
cd tenant-portal
npx tsx test-subdomain-auth.ts
```

## Deployment Considerations

### DNS Configuration
```
# Wildcard DNS for subdomains
*.healthai.com    CNAME    app.healthai.com
tenant1.healthai.com    CNAME    app.healthai.com
```

### SSL Certificates
- Wildcard SSL certificate for `*.healthai.com`
- Or individual certificates per subdomain

### Load Balancer
- Route all subdomains to same tenant portal instance
- Preserve Host header for subdomain detection

## Migration Strategy

### Phase 1: Dual Support (Current)
- Support both subdomain and fallback authentication
- Existing tenants continue working without changes
- New tenants can use subdomain-based routing

### Phase 2: Subdomain-Only (Future)
- Require subdomain for all tenant authentication
- Remove fallback shared database authentication
- Simplified authentication flow

## Troubleshooting

### Common Issues

#### 1. Tenant Not Found
```
Error: Tenant not found for subdomain: xyz
Solution: Verify tenant exists in Super Admin portal with correct subdomain
```

#### 2. API Key Invalid
```
Error: Invalid API key
Solution: Verify SUPER_ADMIN_API_KEY matches in both portals
```

#### 3. Database Connection Failed
```
Error: Database connection failed
Solution: Check database URL and credentials for isolated deployments
```

#### 4. Subdomain Not Detected
```
Issue: Authentication falls back to shared database
Solution: Verify Host header contains subdomain, check DNS configuration
```

### Debug Mode
Set `NODE_ENV=development` to enable detailed logging:
- Subdomain extraction
- API calls to Super Admin
- Database connection details
- Authentication flow steps

## Benefits

### 1. Scalability
- Single tenant portal deployment serves all tenants
- Automatic tenant routing based on subdomain
- Reduced infrastructure overhead

### 2. User Experience  
- Clean, branded URLs for each tenant
- Automatic tenant context detection
- No manual tenant selection required

### 3. Security
- Clear tenant boundaries via subdomains
- Isolated database connections when needed
- Secure API-based tenant configuration

### 4. Flexibility
- Supports both shared and isolated deployments
- Fallback authentication for development
- Easy migration path from environment-based approach