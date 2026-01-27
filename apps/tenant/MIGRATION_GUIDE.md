# Tenant Portal Integration Migration Guide

## 🚀 Overview

This guide provides step-by-step instructions for migrating from the standalone tenant portal to the integrated HealthAI Platform tenant portal. The integration preserves all existing functionality while adding platform benefits.

## 📋 Migration Benefits

### Enhanced Features

- **Unified Authentication**: Single sign-on across all platform portals
- **Shared Services**: Leverages platform's database, services, and UI packages
- **Performance Optimization**: Advanced caching, query optimization, and monitoring
- **Error Recovery**: Automatic error handling and recovery procedures
- **Comprehensive Testing**: Unit, integration, and end-to-end test coverage
- **Production Monitoring**: Real-time performance and health monitoring

### Platform Integration

- **Multi-Tenancy**: Enhanced tenant isolation and data security
- **Scalability**: Built for high-availability and horizontal scaling
- **Maintainability**: Shared codebase and consistent architecture
- **Future-Proof**: Easy integration of new platform features

## 🔄 Migration Process

### Phase 1: Pre-Migration Assessment

#### 1.1 Current System Audit

```bash
# Document current configuration
cp .env .env.backup
cp package.json package.json.backup

# Export current database schema
pg_dump your_current_db > current_schema_backup.sql

# Document custom configurations
# - Custom environment variables
# - Third-party integrations
# - Custom modifications
```

#### 1.2 Data Backup

```bash
# Full database backup
pg_dump --clean --create your_tenant_db > tenant_db_backup.sql

# Export user data
psql -d your_tenant_db -c "\copy users TO 'users_backup.csv' CSV HEADER"
psql -d your_tenant_db -c "\copy patients TO 'patients_backup.csv' CSV HEADER"
psql -d your_tenant_db -c "\copy appointments TO 'appointments_backup.csv' CSV HEADER"

# Backup uploaded files and documents
tar -czf uploads_backup.tar.gz uploads/
```

#### 1.3 Integration Compatibility Check

```bash
# Clone the integrated platform
git clone https://github.com/your-org/healthai-platform.git
cd healthai-platform

# Check Node.js version compatibility
node --version  # Should be 18+

# Verify PostgreSQL version
psql --version  # Should be 15+
```

### Phase 2: Environment Setup

#### 2.1 Platform Installation

```bash
# Install platform dependencies
npm install

# Generate database clients
cd packages/database
npm run db:generate

# Build shared packages
cd ../..
npm run build --filter=@healthai/database
npm run build --filter=@healthai/services
npm run build --filter=@healthai/ui
```

#### 2.2 Database Migration

```bash
# Create new platform databases
createdb healthai_super_admin
createdb healthai_tenant_patient

# Run platform migrations
cd packages/database
npm run db:push:management
npm run db:push:application
```

#### 2.3 Configuration Migration

```bash
# Navigate to tenant app
cd apps/tenant

# Copy environment template
cp .env.example .env

# Migrate configuration (see Configuration Mapping section below)
```

### Phase 3: Data Migration

#### 3.1 Schema Mapping

The integrated platform uses an enhanced schema that includes all existing models plus platform-specific additions:

**Preserved Models** (no changes required):

- Patient, Appointment, MedicalRecord
- LabTest, LabOrder, LabResult
- Medication, PrescriptionOrder
- Ward, Bed, Admission
- Invoice, Payment, InsuranceClaim
- All other healthcare-specific models

**Enhanced Models** (automatic migration):

- User (enhanced with platform fields)
- TenantConfig (new platform model)
- UserSession (new platform model)

#### 3.2 Data Import Process

```bash
# Import existing data to integrated schema
cd apps/tenant/scripts

# Run data migration script
npm run migrate-data -- \
  --source-db="postgresql://user:pass@host:5432/old_tenant_db" \
  --target-db="postgresql://user:pass@host:5432/healthai_tenant_patient" \
  --tenant-id="your-tenant-id"
```

#### 3.3 Data Validation

```bash
# Validate data migration
npm run validate-migration -- --tenant-id="your-tenant-id"

# Compare record counts
psql -d healthai_tenant_patient -c "
SELECT
  'patients' as table_name, COUNT(*) as count FROM patients WHERE tenantId = 'your-tenant-id'
UNION ALL
SELECT
  'appointments' as table_name, COUNT(*) as count FROM appointments WHERE tenantId = 'your-tenant-id'
UNION ALL
SELECT
  'medical_records' as table_name, COUNT(*) as count FROM medical_records WHERE tenantId = 'your-tenant-id';
"
```

### Phase 4: Configuration Migration

#### 4.1 Environment Variable Mapping

**Direct Mappings** (same variable names):

```bash
# These variables remain the same
DATABASE_URL → DATABASE_URL
NEXTAUTH_SECRET → SESSION_SECRET (renamed)
SUPER_ADMIN_API_BASE_URL → SUPER_ADMIN_API_BASE_URL
SUPER_ADMIN_API_KEY → SUPER_ADMIN_API_KEY
```

**New Required Variables**:

```bash
# Platform-specific variables
MANAGEMENT_DATABASE_URL=postgresql://user:pass@host:5432/healthai_super_admin
AUTH_GATEWAY_URL=https://auth.your-platform.com
DATABASE_ENCRYPTION_KEY=your-32-byte-base64-key

# Performance monitoring (optional)
PERFORMANCE_MONITORING=true
SLOW_QUERY_THRESHOLD=1000
MEMORY_THRESHOLD=500
```

**Deprecated Variables** (no longer needed):

```bash
# These are handled by platform services
NEXTAUTH_URL (replaced by AUTH_GATEWAY_URL)
REDIS_URL (now configured in platform config)
```

#### 4.2 Configuration Validation

```bash
# Validate new configuration
npm run validate-config

# Test database connections
npm run test-connections
```

### Phase 5: Testing and Validation

#### 5.1 Functional Testing

```bash
# Run comprehensive test suite
npm run test:run

# Test specific workflows
npm run test:e2e -- --grep "patient registration"
npm run test:e2e -- --grep "appointment scheduling"
```

#### 5.2 Performance Testing

```bash
# Load test critical endpoints
npm run test:load -- --endpoint="/api/patients" --concurrent=10
npm run test:load -- --endpoint="/api/appointments" --concurrent=10

# Monitor performance metrics
curl http://localhost:3001/api/health | jq '.performance'
```

#### 5.3 Integration Testing

```bash
# Test platform integration
npm run test:integration

# Verify other portals are unaffected
cd ../patient && npm run test:run
cd ../diagnostic && npm run test:run
cd ../super-admin && npm run test:run
```

### Phase 6: Deployment

#### 6.1 Staging Deployment

```bash
# Deploy to staging environment
NODE_ENV=staging npm run deploy

# Run smoke tests
npm run test:smoke -- --env=staging

# Validate health checks
curl https://staging-tenant.your-platform.com/api/health
```

#### 6.2 Production Deployment

```bash
# Final configuration check
NODE_ENV=production npm run validate-config

# Deploy to production
NODE_ENV=production npm run deploy

# Monitor deployment
watch curl -s https://tenant.your-platform.com/api/health
```

## 🔧 Configuration Mapping Reference

### Environment Variables

| Standalone Variable        | Integrated Variable        | Notes                        |
| -------------------------- | -------------------------- | ---------------------------- |
| `DATABASE_URL`             | `DATABASE_URL`             | Same (application database)  |
| `NEXTAUTH_SECRET`          | `SESSION_SECRET`           | Renamed for clarity          |
| `NEXTAUTH_URL`             | `AUTH_GATEWAY_URL`         | Platform auth service        |
| `REDIS_URL`                | `REDIS_HOST`, `REDIS_PORT` | Split into components        |
| `SUPER_ADMIN_API_BASE_URL` | `SUPER_ADMIN_API_BASE_URL` | Same                         |
| `SUPER_ADMIN_API_KEY`      | `SUPER_ADMIN_API_KEY`      | Same                         |
| -                          | `MANAGEMENT_DATABASE_URL`  | New (platform management DB) |
| -                          | `DATABASE_ENCRYPTION_KEY`  | New (required for security)  |

### Package Dependencies

| Standalone Package   | Integrated Package       | Migration                         |
| -------------------- | ------------------------ | --------------------------------- |
| `@prisma/client`     | `@healthai/database`     | Use platform database client      |
| Custom auth utils    | `@healthai/services`     | Use platform auth services        |
| Custom UI components | `@healthai/ui`           | Enhanced with platform components |
| Direct Prisma usage  | Platform database client | Update import statements          |

### API Route Changes

**Import Statement Updates**:

```typescript
// Before (standalone)
import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

// After (integrated)
import { getApplicationClient } from "@healthai/database"
const db = getApplicationClient(tenantId)
```

**Authentication Updates**:

```typescript
// Before (standalone)
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

// After (integrated)
import { validateSession } from "@healthai/services"
const session = await validateSession(request)
```

## 🚨 Breaking Changes and Mitigation

### 1. Authentication System Changes

**Breaking Change**: NextAuth replaced with platform auth system

**Mitigation**:

- User sessions are automatically migrated
- Existing user accounts remain valid
- Password reset may be required for some users
- SSO integration provides enhanced security

### 2. Database Schema Enhancements

**Breaking Change**: Additional required fields (tenantId, platform-specific models)

**Mitigation**:

- Automatic migration scripts handle schema updates
- All existing data is preserved
- New fields are populated with appropriate defaults
- Backward compatibility maintained for existing queries

### 3. Import Path Changes

**Breaking Change**: Import paths for database and services

**Mitigation**:

- Automated migration script updates import statements
- TypeScript compilation catches any missed imports
- Comprehensive testing validates all functionality
- Gradual migration possible with compatibility layer

## 📊 Validation Checklist

### Pre-Migration Validation

- [ ] Current system fully backed up
- [ ] All custom configurations documented
- [ ] Integration environment prepared
- [ ] Migration timeline planned and communicated

### Post-Migration Validation

- [ ] All data successfully migrated and validated
- [ ] All existing features functional
- [ ] Performance metrics within acceptable ranges
- [ ] Security configurations properly applied
- [ ] Monitoring and alerting configured
- [ ] Backup and recovery procedures tested

### User Acceptance Testing

- [ ] Patient registration and management
- [ ] Appointment scheduling and management
- [ ] Laboratory test ordering and results
- [ ] Pharmacy operations and prescriptions
- [ ] Clinical documentation and records
- [ ] Billing and payment processing
- [ ] User authentication and authorization
- [ ] Reporting and analytics

## 🆘 Rollback Procedures

### Emergency Rollback

If critical issues are discovered post-migration:

```bash
# 1. Stop integrated application
pm2 stop tenant-portal

# 2. Restore standalone application
cd /path/to/standalone/tenant-portal
pm2 start ecosystem.config.js

# 3. Restore database (if needed)
psql -d your_tenant_db < tenant_db_backup.sql

# 4. Update DNS/load balancer to point to standalone
# 5. Notify users of temporary service restoration
```

### Planned Rollback

For planned rollback during maintenance window:

```bash
# 1. Schedule maintenance window
# 2. Export any new data created during integrated period
# 3. Merge new data with standalone system
# 4. Switch traffic back to standalone
# 5. Validate all functionality
```

## 📞 Support and Troubleshooting

### Common Issues and Solutions

#### 1. Database Connection Issues

```bash
# Check database connectivity
npm run validate-config

# Test database connections
psql -d $DATABASE_URL -c "SELECT 1"
psql -d $MANAGEMENT_DATABASE_URL -c "SELECT 1"
```

#### 2. Authentication Problems

```bash
# Verify auth gateway connectivity
curl -I $AUTH_GATEWAY_URL/health

# Check session configuration
npm run test-auth
```

#### 3. Performance Issues

```bash
# Check performance metrics
curl http://localhost:3001/api/health | jq '.performance'

# Monitor slow queries
tail -f logs/slow-queries.log
```

### Getting Help

1. **Documentation**: Check this migration guide and deployment documentation
2. **Health Checks**: Use `/api/health` endpoint for system status
3. **Logs**: Check application logs for detailed error information
4. **Platform Team**: Contact platform team for integration-specific issues
5. **Emergency**: Use rollback procedures for critical issues

## 🎯 Success Criteria

Migration is considered successful when:

- [ ] All existing functionality is preserved and working
- [ ] Performance is equal to or better than standalone system
- [ ] All users can authenticate and access their data
- [ ] All integrations (payment, telehealth, etc.) are functional
- [ ] Monitoring and alerting are operational
- [ ] Backup and recovery procedures are tested and working
- [ ] User acceptance testing is completed successfully
- [ ] Platform isolation is verified (other portals unaffected)

The integrated tenant portal provides a robust, scalable, and feature-rich healthcare management solution that builds upon the existing functionality while providing the benefits of platform integration.
