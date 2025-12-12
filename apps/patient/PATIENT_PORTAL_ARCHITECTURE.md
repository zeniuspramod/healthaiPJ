# Patient Portal Architecture

## Overview

The Patient Portal is designed to work with the same subdomain-based routing and dynamic database connection architecture as the Tenant Portal. This allows patients to access their health information regardless of whether their healthcare provider uses a shared database or isolated database deployment model.

## Architecture Pattern

### Subdomain-Based Routing

The Patient Portal follows the same pattern as the Tenant Portal:

1. **No Subdomain Access**: `patient-portal.com` → Uses shared database (`healthai_tenant_patient`)
2. **Subdomain Access**: `{tenant}.patient-portal.com` → Looks up tenant configuration and uses appropriate database

### Database Connection Strategy

The Patient Portal implements the same dynamic database connection pattern:

```typescript
// Shared Deployment (Multi-tenant)
- Database: healthai_tenant_patient (shared)
- Tenant Filtering: Required (all queries must include tenantId)
- Use Case: Small to medium healthcare providers

// Isolated Deployment (Dedicated)
- Database: Dedicated PostgreSQL per tenant
- Tenant Filtering: Not required (physical isolation)
- Use Case: Enterprise customers, regulatory requirements
```

## Key Components

### 1. Database Connection Manager (`lib/services/database-connection-manager.ts`)

Manages dynamic database connections based on tenant deployment model:

- **Singleton Pattern**: One instance manages all connections
- **Connection Caching**: Reuses connections for performance
- **Deployment Model Detection**: Automatically determines shared vs isolated
- **Connection Pooling**: Manages multiple database connections efficiently

### 2. Tenant Config Service (`lib/services/tenant-config-service.ts`)

Handles tenant configuration and encrypted credentials:

- **Configuration Lookup**: Gets tenant config by tenantId
- **Encryption**: Encrypts sensitive data (API keys, connection strings)
- **Deployment Model**: Stores whether tenant uses shared or isolated database
- **API Credentials**: Manages Super Admin API access credentials

### 3. Database Client (`lib/db-client.ts`)

Provides tenant-aware database access:

- **Dynamic Client**: Returns appropriate Prisma client for tenant
- **Tenant Context**: Requires tenantId for all operations
- **Fallback Support**: Uses shared database when no tenant specified
- **Error Handling**: Proper error messages for missing tenant context

### 4. Legacy Database Client (`lib/db.ts`)

Fallback client for shared database access:

- **Shared Database**: Always connects to `healthai_tenant_patient`
- **Backward Compatibility**: Maintains existing API for migration
- **Development Support**: Provides direct database access for testing

## Patient Authentication Flow

### 1. Subdomain Detection

```typescript
// Example: patient.acme-hospital.patient-portal.com
const subdomain = extractSubdomain(request.url)
const tenantId = await lookupTenantBySubdomain(subdomain)
```

### 2. Tenant Configuration Lookup

```typescript
const tenantConfig = await TenantConfigService.getConfig(tenantId)
const deploymentModel = tenantConfig.deploymentModel // 'shared' | 'isolated'
```

### 3. Database Connection Selection

```typescript
const dbClient = await dbConnectionManager.getClient(tenantId)
// Returns appropriate client based on deployment model
```

### 4. Patient Data Access

```typescript
// For shared deployment - requires tenantId filtering
const patient = await dbClient.patient.findUnique({
  where: { 
    id: patientId,
    tenantId: tenantId // Required for shared deployments
  }
})

// For isolated deployment - no tenantId filtering needed (but still included for security)
const patient = await dbClient.patient.findUnique({
  where: { 
    id: patientId,
    tenantId: tenantId // Additional security layer
  }
})
```

## Security Considerations

### 1. Tenant Isolation

- **Shared Deployments**: Application-level filtering by tenantId
- **Isolated Deployments**: Physical database separation
- **Universal Filtering**: tenantId filtering applied regardless of deployment model

### 2. Patient Data Access Control

- **Role-Based Access**: Only users with role='patient' can access patient portal
- **Patient-Level Isolation**: Patients can only access their own data
- **Session Validation**: JWT tokens include patientId and tenantId claims

### 3. API Security

- **Encrypted Credentials**: All API keys and connection strings encrypted at rest
- **HTTPS Only**: All communication uses TLS encryption
- **Token Validation**: JWT tokens validated on every request

## Environment Configuration

### Required Environment Variables

```bash
# Database Connection
DATABASE_URL="postgresql://user:pass@localhost:5432/healthai_tenant_patient"

# Authentication
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="https://patient-portal.com"

# API Configuration
SUPER_ADMIN_API_BASE_URL="https://super-admin.com"
TENANT_API_BASE_URL="https://tenant-portal.com"

# Encryption
ENCRYPTION_KEY="your-encryption-key"
```

### Subdomain Configuration

For subdomain support, configure DNS and Next.js:

```javascript
// next.config.js
module.exports = {
  async rewrites() {
    return [
      {
        source: '/:path*',
        destination: '/:path*',
        has: [
          {
            type: 'host',
            value: '(?<subdomain>.*)\\.patient-portal\\.com',
          },
        ],
      },
    ]
  },
}
```

## Data Flow Examples

### Example 1: Shared Database Access

1. Patient visits `acme.patient-portal.com`
2. System extracts subdomain: `acme`
3. Looks up tenant config for `acme`
4. Finds `deploymentModel: 'shared'`
5. Uses shared database with tenantId filtering
6. Patient sees only their data from Acme Hospital

### Example 2: Isolated Database Access

1. Patient visits `enterprise.patient-portal.com`
2. System extracts subdomain: `enterprise`
3. Looks up tenant config for `enterprise`
4. Finds `deploymentModel: 'isolated'`
5. Uses dedicated database connection
6. Patient sees their data from dedicated Enterprise Hospital database

### Example 3: Fallback Access

1. Patient visits `patient-portal.com` (no subdomain)
2. System uses shared database connection
3. Patient must specify tenant during login
4. System applies tenantId filtering based on patient's tenant

## Benefits

### 1. Unified Architecture

- **Consistency**: Same pattern as Tenant Portal
- **Maintainability**: Single codebase supports both deployment models
- **Scalability**: Can handle both small and enterprise customers

### 2. Flexibility

- **Deployment Options**: Supports shared and isolated deployments
- **Migration Path**: Easy migration from shared to isolated
- **Cost Optimization**: Shared deployment for cost-conscious customers

### 3. Security

- **Data Isolation**: Guaranteed tenant separation
- **Compliance**: Meets enterprise security requirements
- **Audit Trail**: Comprehensive logging for HIPAA compliance

## Future Enhancements

### 1. Multi-Region Support

- **Geographic Distribution**: Deploy portals closer to patients
- **Data Residency**: Keep patient data in specific regions
- **Latency Optimization**: Reduce response times

### 2. Advanced Caching

- **Redis Integration**: Cache tenant configurations
- **Connection Pooling**: Optimize database connections
- **CDN Integration**: Cache static assets globally

### 3. Monitoring & Analytics

- **Performance Metrics**: Track portal usage and performance
- **Health Checks**: Monitor database connections
- **Usage Analytics**: Understand patient engagement patterns

## Implementation Status

✅ **Completed:**
- Database connection architecture
- Tenant configuration service
- Dynamic database client
- Landing page with correct color scheme
- Login page with patient-friendly design

🔄 **Next Steps:**
- Implement patient authentication (Task 6.3)
- Create patient services (Tasks 6.4-6.6)
- Build patient portal pages (Task 6.7)
- Add patient portal components (Task 6.8)

This architecture ensures that the Patient Portal can seamlessly work with both shared and isolated database deployments while maintaining security, performance, and user experience standards.