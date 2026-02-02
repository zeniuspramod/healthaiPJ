# Dental EHR Database Schema

This directory contains the Prisma schema for the Dental EHR system, supporting multi-tenant SaaS deployment for dental practices globally.

## Schema Overview

The dental schema supports:

- **Multi-tenant isolation**: All tables include `tenantId` for data isolation
- **Multi-region support**: Region-specific fields (currency, language, timezone)
- **AI-native architecture**: Structured data for ML model training and inference
- **Compliance**: HIPAA, GDPR, DISHA (India), DCI (Dental Council of India)
- **Deployment models**: Shared database or isolated database per tenant

## Database Setup

### Environment Variables

Add to your `.env` file:

```bash
# Shared Dental Database (for multi-tenant shared deployment)
DENTAL_DATABASE_URL="postgresql://user:password@localhost:5432/healthai_dental?schema=public"
```

### Generate Prisma Client

```bash
# From workspace root
npm run db:generate

# Or specifically for dental schema
cd packages/database
npx prisma generate --schema=prisma/dental/schema.prisma
```

### Create Database

```bash
# Create the database
createdb healthai_dental

# Or using psql
psql -U postgres -c "CREATE DATABASE healthai_dental;"
```

### Push Schema (Development)

For development, use `prisma db push` to sync schema without migrations:

```bash
cd packages/database
npx prisma db push --schema=prisma/dental/schema.prisma
```

### Create Migration (Production)

For production, create proper migrations:

```bash
cd packages/database
npx prisma migrate dev --name init_dental_schema --schema=prisma/dental/schema.prisma
```

## Migration Strategy

### Initial Setup

1. **Create database**: `createdb healthai_dental`
2. **Generate client**: `npx prisma generate --schema=prisma/dental/schema.prisma`
3. **Create migration**: `npx prisma migrate dev --name init --schema=prisma/dental/schema.prisma`
4. **Seed data**: `npm run seed:dental` (when seed script is created)

### Schema Evolution

When adding new models or fields:

1. **Update schema**: Edit `schema.prisma`
2. **Generate client**: `npx prisma generate --schema=prisma/dental/schema.prisma`
3. **Create migration**: `npx prisma migrate dev --name <description> --schema=prisma/dental/schema.prisma`
4. **Test migration**: Verify in development environment
5. **Deploy**: Apply migration to production with `npx prisma migrate deploy`

### Migration Best Practices

- **Descriptive names**: Use clear migration names (e.g., `add_orthodontic_models`, `add_india_gst_fields`)
- **Backward compatibility**: Ensure migrations don't break existing data
- **Test thoroughly**: Test migrations on copy of production data
- **Rollback plan**: Document rollback procedures for each migration
- **Data migrations**: For complex data transformations, create separate data migration scripts

## Deployment Models

### Shared Database

Multiple tenants share a single PostgreSQL instance:

- Application-level isolation via `tenantId` filtering
- Cost-effective for small to medium practices
- Middleware enforces tenant isolation

### Isolated Database

Dedicated PostgreSQL instance per tenant:

- Database-level isolation for compliance
- Supports data residency requirements
- Connection pooling per tenant

## Tenant Isolation

All queries automatically filter by `tenantId` through Prisma middleware:

```typescript
import { getDentalTenantContext } from "@healthai/database";

// Get tenant-specific database client
const { db, tenantId } = await getDentalTenantContext(tenantId);

// All queries are automatically scoped to this tenant
const patients = await db.patient.findMany({
  where: { tenantId }, // Enforced by middleware
});
```

## Schema Phases

The schema is implemented in phases:

- **Phase 1** ✅: Core infrastructure (tenant config, audit logs)
- **Phase 2**: Patient management, tooth charting, periodontal charting
- **Phase 3**: Treatment planning, clinical documentation
- **Phase 4**: Scheduling, appointments
- **Phase 5**: Billing, insurance (US)
- **Phase 6**: India & international support
- **Phase 7**: Imaging, AI infrastructure
- **Phase 8**: Patient engagement
- **Phase 9**: Practice management
- **Phase 10**: Future-proofing technologies

## Testing

### Unit Tests

```bash
# Run all database tests
npm test

# Run dental-specific tests
npm test -- dental
```

### Property-Based Tests

Property tests ensure correctness across all inputs:

```bash
# Run property tests
npm test -- dental.property
```

## Prisma Studio

Explore the database with Prisma Studio:

```bash
cd packages/database
npx prisma studio --schema=prisma/dental/schema.prisma
```

## Troubleshooting

### Client Generation Issues

If Prisma client generation fails:

```bash
# Clean generated clients
rm -rf src/generated/dental-client

# Regenerate
npx prisma generate --schema=prisma/dental/schema.prisma
```

### Migration Issues

If migrations fail:

```bash
# Check migration status
npx prisma migrate status --schema=prisma/dental/schema.prisma

# Reset database (CAUTION: deletes all data)
npx prisma migrate reset --schema=prisma/dental/schema.prisma

# Resolve migration conflicts
npx prisma migrate resolve --schema=prisma/dental/schema.prisma
```

### Connection Issues

If database connection fails:

1. Verify `DENTAL_DATABASE_URL` in `.env`
2. Check PostgreSQL is running: `pg_isready`
3. Test connection: `psql $DENTAL_DATABASE_URL`
4. Check firewall/network settings
5. Verify SSL settings for production

## Performance Optimization

### Indexes

Critical indexes are defined in the schema:

- `tenantId` on all tables
- Composite indexes for common queries
- Partial indexes for active records

### Connection Pooling

Connection pool configuration in `dental-client.ts`:

- `connection_limit`: 5 per client
- `pool_timeout`: 20 seconds
- `idle_timeout`: 60 seconds

### Query Optimization

- Use `select` to limit returned fields
- Use `include` judiciously to avoid N+1 queries
- Implement cursor-based pagination for large result sets
- Use database views for complex analytics

## Security

### Data Encryption

- **At rest**: PostgreSQL TDE (Transparent Data Encryption)
- **In transit**: TLS 1.3
- **Backups**: Encrypted backups

### Access Control

- Row-level security for tenant isolation
- Role-based access control via AuthIdentity
- Audit all access to sensitive data

### Compliance

- HIPAA: Audit logging, encryption, access controls
- GDPR: Data portability, right to be forgotten
- DISHA (India): Patient data protection
- DCI (India): Dental-specific record keeping

## Support

For issues or questions:

1. Check this README
2. Review Prisma documentation: https://www.prisma.io/docs
3. Check project documentation in `documentation/`
4. Contact the development team

## References

- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Multi-Tenancy Patterns](https://www.prisma.io/docs/guides/database/multi-tenancy)
- [Dental EHR Design Document](/.kiro/specs/dental-ehr-schema/design.md)
