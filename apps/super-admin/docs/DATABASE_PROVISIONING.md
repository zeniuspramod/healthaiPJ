# Database Provisioning for Isolated Deployments

## Overview

The Database Provisioning feature allows the Super Admin Portal to provision dedicated databases for tenants requiring isolated deployments. This provides true physical data isolation for enterprise customers with strict security and compliance requirements.

## Requirements

This implementation satisfies the following requirements:
- **Requirement 6.4**: Super admin can provision dedicated databases for isolated deployments
- **Requirement 21.2**: System provisions dedicated PostgreSQL database instances with encrypted connection credentials
- **Requirement 21.3**: System deploys dedicated Tenant Portal and Patient Portal instances configured to connect only to the isolated database

## Architecture

### Deployment Models

The system supports two deployment models:

#### 1. Shared Database (Multi-Tenant)
- **Mode**: `schema`
- **Isolation**: Application-level using tenantId filtering
- **Implementation**: PostgreSQL schemas within a shared database
- **Use Case**: Small to medium customers, cost-effective deployment
- **Pros**: Lower cost, simpler operations, faster onboarding
- **Cons**: Requires strong application-level controls

#### 2. Isolated Database (Dedicated)
- **Mode**: `database`
- **Isolation**: Physical database separation
- **Implementation**: Separate PostgreSQL database per tenant
- **Use Case**: Enterprise customers, regulatory requirements, maximum security
- **Pros**: Maximum isolation, easier compliance auditing, independent scaling
- **Cons**: Higher cost, more operational complexity

### Configuration

The provisioning mode is controlled by environment variables:

```bash
# Provisioning mode: 'schema' or 'database'
DB_PROVISIONING_MODE=database

# Database host for dedicated databases
DEDICATED_DB_HOST=localhost
DEDICATED_DB_PORT=5432

# Admin credentials for database provisioning (required for 'database' mode)
DB_ADMIN_USER=postgres
DB_ADMIN_PASSWORD=your_secure_password

# Encryption key for storing credentials
ENCRYPTION_KEY=your_encryption_key_change_in_production
```

## Usage

### Provisioning a Dedicated Database

When creating a tenant with `deploymentModel: 'isolated'`, the system automatically provisions a dedicated database:

```typescript
import { TenantService } from '@/lib/services/tenant-service'

const tenant = await TenantService.createTenant({
  name: 'Enterprise Hospital',
  type: 'hospital',
  email: 'admin@enterprise.com',
  phone: '+1234567890',
  timezone: 'America/New_York',
  deploymentModel: 'isolated', // Triggers database provisioning
  // ... other fields
})
```

### Manual Provisioning

You can also manually provision a database for an existing tenant:

```typescript
import { DatabaseIsolationService } from '@/lib/services/database-isolation-service'

const dbInstance = await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)
```

### Testing Database Connection

Test the connection to a tenant's database:

```typescript
const result = await DatabaseIsolationService.testDatabaseConnection(tenantId)

if (result.success) {
  console.log(`Connection successful! Latency: ${result.latency}ms`)
} else {
  console.error(`Connection failed: ${result.error}`)
}
```

### Getting Database Connection

Retrieve the connection details for a tenant:

```typescript
const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId)

console.log(`Type: ${connection.type}`)
console.log(`Connection String: ${connection.connectionString}`)
console.log(`Requires Tenant Filter: ${connection.requiresTenantFilter}`)
```

### Migrating from Shared to Isolated

Migrate an existing tenant from shared to isolated deployment:

```typescript
const result = await DatabaseIsolationService.migrateToDedicatedDatabase(tenantId)

if (result.success) {
  console.log(`Migration successful! Records copied: ${result.recordsCopied}`)
  console.log(`Duration: ${result.duration}ms`)
} else {
  console.error(`Migration failed: ${result.errors}`)
}
```

### Deprovisioning a Database

**WARNING**: This permanently deletes all tenant data!

```typescript
await DatabaseIsolationService.deprovisionDedicatedDatabase(tenantId)
```

## Database Schema

### Schema Mode

In `schema` mode, the system creates a PostgreSQL schema within the shared database:

```sql
CREATE SCHEMA IF NOT EXISTS "tenant_abc123"
```

All tenant tables are created within this schema:
- `tenant_abc123.patients`
- `tenant_abc123.appointments`
- `tenant_abc123.staff_members`
- `tenant_abc123.clinical_records`
- `tenant_abc123.prescriptions`
- `tenant_abc123.tenant_config`

### Database Mode

In `database` mode, the system creates a completely separate PostgreSQL database:

```sql
-- Create database user
CREATE USER "user_abc123" WITH PASSWORD 'secure_password'

-- Create database
CREATE DATABASE "tenant_abc123" OWNER "user_abc123"

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE "tenant_abc123" TO "user_abc123"
```

All tenant tables are created in the default `public` schema of the new database.

## Tables Created

The following tables are automatically created in the tenant's database:

1. **patients**: Patient records with demographics and medical information
2. **appointments**: Appointment scheduling and management
3. **staff_members**: Staff information and credentials
4. **clinical_records**: Clinical documentation and notes
5. **prescriptions**: Medication prescriptions
6. **tenant_config**: Tenant-specific configuration and API credentials

Each table includes appropriate indexes for performance optimization.

## Security

### Credential Encryption

All database credentials are encrypted before storage:

- **Algorithm**: AES-256-CBC
- **Key Derivation**: SHA-256 hash of `ENCRYPTION_KEY` environment variable
- **IV**: Random 16-byte initialization vector prepended to encrypted data

### Connection String Storage

For `database` mode, the complete connection string is encrypted and stored in:
- `Tenant.dedicatedDatabaseUrl` field in the Super Admin Database
- Decrypted on-demand when needed for connections

### Password Generation

Database passwords are generated using cryptographically secure random bytes:

```typescript
crypto.randomBytes(32).toString('base64').slice(0, 32)
```

## Error Handling

The service implements comprehensive error handling:

### Provisioning Errors

If provisioning fails, the system automatically cleans up:
- Drops the created database (in `database` mode)
- Drops the created user (in `database` mode)
- Drops the created schema (in `schema` mode)
- Deletes the `DatabaseInstance` record

### Connection Errors

Connection test failures return detailed error information:

```typescript
{
  success: false,
  error: "connection refused",
  timestamp: new Date()
}
```

### Migration Errors

Migration failures trigger automatic rollback:
- Deletes the provisioned database instance
- Reverts tenant deployment model to `shared`
- Returns detailed error information

## Monitoring

### Database Instance Status

The `DatabaseInstance` model tracks the status of each provisioned database:

- `provisioning`: Database is being created
- `active`: Database is ready for use
- `error`: Provisioning or migration failed
- `migrating`: Data is being migrated

### Connection Testing

Regular connection tests can be scheduled to monitor database health:

```typescript
// Test all tenant databases
const tenants = await prisma.tenant.findMany({
  where: { deploymentModel: 'isolated' }
})

for (const tenant of tenants) {
  const result = await DatabaseIsolationService.testDatabaseConnection(tenant.id)
  // Log or alert based on result
}
```

## Best Practices

### Production Deployment

1. **Use a dedicated database server** for isolated deployments
2. **Configure proper backup schedules** for each tenant database
3. **Monitor disk space** as each tenant has its own database
4. **Use a secrets manager** (AWS Secrets Manager, HashiCorp Vault) instead of environment variables for production
5. **Implement connection pooling** to manage database connections efficiently
6. **Set up database monitoring** (CloudWatch, DataDog) for each tenant database

### Security

1. **Rotate encryption keys** regularly
2. **Use strong admin passwords** for database provisioning
3. **Restrict network access** to database servers
4. **Enable SSL/TLS** for all database connections
5. **Audit database access** regularly

### Performance

1. **Use read replicas** for read-heavy tenants
2. **Implement query caching** to reduce database load
3. **Monitor slow queries** and optimize indexes
4. **Set appropriate connection pool sizes** based on tenant usage

## Troubleshooting

### Provisioning Fails

**Symptom**: Database provisioning fails with "permission denied"

**Solution**: Ensure `DB_ADMIN_USER` has `CREATEDB` and `CREATEROLE` privileges:

```sql
ALTER USER postgres CREATEDB CREATEROLE;
```

### Connection Test Fails

**Symptom**: Connection test fails with "connection refused"

**Solution**: Check that:
1. Database server is running
2. Firewall allows connections on the database port
3. `pg_hba.conf` allows connections from the application server
4. Credentials are correct

### Migration Fails

**Symptom**: Migration from shared to isolated fails

**Solution**: 
1. Check database server has sufficient disk space
2. Verify admin credentials are correct
3. Check application logs for detailed error messages
4. Ensure no active connections to the source database

## Future Enhancements

1. **Cloud Provider Integration**: Direct integration with AWS RDS, Azure Database, or Google Cloud SQL APIs for automated database provisioning
2. **Automated Backups**: Scheduled backups for each tenant database
3. **Database Scaling**: Automatic scaling based on tenant usage
4. **Multi-Region Support**: Provision databases in different regions for global tenants
5. **Database Cloning**: Clone tenant databases for testing or staging environments
6. **Cost Tracking**: Track infrastructure costs per tenant for billing purposes

## API Reference

### DatabaseIsolationService

#### `provisionDedicatedDatabase(tenantId: string): Promise<DatabaseInstance>`

Provisions a dedicated database for a tenant based on the configured mode.

**Parameters:**
- `tenantId`: The ID of the tenant

**Returns:** `DatabaseInstance` object with connection details

**Throws:** Error if tenant not found or already has a dedicated database

---

#### `testDatabaseConnection(tenantId: string): Promise<ConnectionTestResult>`

Tests the database connection for a tenant.

**Parameters:**
- `tenantId`: The ID of the tenant

**Returns:** `ConnectionTestResult` with success status, latency, and error details

---

#### `getTenantDatabaseConnection(tenantId: string): Promise<DatabaseConnection>`

Gets the database connection details for a tenant.

**Parameters:**
- `tenantId`: The ID of the tenant

**Returns:** `DatabaseConnection` with connection string and metadata

---

#### `migrateToDedicatedDatabase(tenantId: string): Promise<MigrationResult>`

Migrates a tenant from shared to isolated deployment.

**Parameters:**
- `tenantId`: The ID of the tenant

**Returns:** `MigrationResult` with success status, records copied, and duration

---

#### `deprovisionDedicatedDatabase(tenantId: string): Promise<void>`

Deprovisions a dedicated database for a tenant.

**WARNING**: This permanently deletes all tenant data!

**Parameters:**
- `tenantId`: The ID of the tenant

**Throws:** Error if tenant not found or doesn't have a dedicated database

## Related Documentation

- [Portal Separation Design](../../.kiro/specs/portal-separation/design.md)
- [Portal Separation Requirements](../../.kiro/specs/portal-separation/requirements.md)
- [Deployment Models Comparison](../../.kiro/specs/portal-separation/DEPLOYMENT_MODELS_COMPARISON.md)
