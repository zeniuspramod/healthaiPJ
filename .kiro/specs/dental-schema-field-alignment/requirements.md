# Dental Schema Field Alignment - Requirements

**Created:** 2026-02-02  
**Status:** Requirements Defined  
**Priority:** Critical (Blocking Tenant Creation)

---

## Problem Statement

Dental tenant creation fails with field mismatch errors because the dental schema's `TenantConfig` model is missing critical fields that the service layer expects.

---

## User Story

**As a** super admin  
**I want to** create dental clinic tenants via the wizard  
**So that** dental practices can use the platform

**Acceptance Criteria:**

1. Dental tenant creation completes without errors
2. TenantConfig is created with all required fields
3. Administrator account is created successfully
4. Administrator can login to dental portal
5. Existing portals (diagnostic, hospital, clinic) are unaffected

---

## Current Behavior (Broken)

### Error 1: Field Mismatch

```
Unknown field `tenantName` for select statement on model `TenantConfig`
```

**What happens:**

- Service layer tries to select `tenantName` field
- Dental schema has `practiceName` instead
- Prisma throws validation error

### Error 2: Cascading Failure

```
Tenant configuration not found for tenant: cml54yh720000h5ru43yqq10d
```

**What happens:**

- After Error 1, configuration lookup fails
- Super admin API client can't be created
- License refresh fails
- Subscription creation fails
- Administrator creation fails

---

## Expected Behavior (Fixed)

### Success Flow

1. **User creates dental tenant:**
   - Organization Type: Clinic
   - Specialty: Dental
   - Fills in all required fields
   - Clicks "Create Tenant"

2. **System provisions tenant:**
   - Creates tenant record in management database
   - Detects dental specialty
   - Uses dental database context
   - Creates TenantConfig with all required fields
   - Creates administrator account
   - Sends welcome email

3. **Administrator can login:**
   - Receives welcome email with credentials
   - Logs in to dental portal
   - Sees dental-specific dashboard

---

## Requirements

### Functional Requirements

#### FR-1: Schema Alignment

**Priority:** Critical  
**Description:** Dental schema's `TenantConfig` model must have all fields that service layer expects

**Fields to Add:**

1. `tenantName` (String, required) - Tenant display name
2. `deploymentModel` (String, default "shared") - Deployment type
3. `superAdminApiUrl` (String, required) - Super admin API URL
4. `superAdminApiKey` (String, required) - Super admin API key (encrypted)
5. `appointmentDuration` (Int, default 30) - Default appointment duration
6. `cachedLicenses` (Json, nullable) - Cached license data
7. `cachedIntegrations` (Json, nullable) - Cached integration config
8. `lastLicenseSync` (DateTime, nullable) - Last license sync timestamp
9. `lastIntegrationSync` (DateTime, nullable) - Last integration sync timestamp

**Fields to Remove:**

1. `practiceName` - Redundant with `legalName`

**Fields to Keep Unchanged:**

1. `legalName` - Keep optional (not changed)

#### FR-2: Data Migration

**Priority:** High  
**Description:** Existing dental tenants (if any) must be migrated to new schema

**Migration Steps:**

1. Copy `practiceName` to `legalName` if `legalName` is null
2. Set `tenantName` = `legalName` (or `practiceName` if `legalName` is null)
3. Set `deploymentModel` = "shared"
4. Set `superAdminApiUrl` from environment variable
5. Generate `superAdminApiKey`

#### FR-3: Backward Compatibility

**Priority:** High  
**Description:** Existing portals must continue to work without changes

**Verification:**

1. Diagnostic center creation works
2. Hospital creation works
3. Regular clinic creation works
4. Existing tenants can login

### Non-Functional Requirements

#### NFR-1: Performance

**Priority:** Medium  
**Description:** Schema changes must not impact performance

**Metrics:**

- Tenant creation time: < 5 seconds
- Database query time: < 100ms
- No additional database queries

#### NFR-2: Security

**Priority:** Critical  
**Description:** Sensitive fields must be encrypted

**Requirements:**

- `superAdminApiKey` must be encrypted at rest
- `databaseConnectionString` must be encrypted at rest
- No sensitive data in logs

#### NFR-3: Reliability

**Priority:** High  
**Description:** Schema changes must be reliable and reversible

**Requirements:**

- Migration must be idempotent
- Rollback plan must be tested
- No data loss during migration

---

## Technical Constraints

### Database Constraints

1. PostgreSQL database
2. Prisma ORM
3. Multi-tenant architecture
4. Shared and isolated deployments

### Schema Constraints

1. Must align with diagnostic and application schemas
2. Must support dental-specific fields
3. Must support regional compliance fields

### Service Layer Constraints

1. No code changes required
2. Service layer expects specific fields
3. Must work with existing provisioning flow

---

## Success Criteria

### Definition of Done

1. ✅ Schema updated with all required fields
2. ✅ Migration generated and applied
3. ✅ Prisma clients regenerated
4. ✅ TypeScript compilation successful
5. ✅ No linting errors
6. ✅ Dental tenant creation works (shared)
7. ✅ Dental tenant creation works (isolated)
8. ✅ Administrator creation works
9. ✅ Administrator login works
10. ✅ Existing portals unaffected

### Testing Requirements

#### Unit Tests

- Not applicable (schema-only change)

#### Integration Tests

1. Create dental tenant (shared deployment)
2. Create dental tenant (isolated deployment)
3. Verify TenantConfig fields
4. Verify administrator creation
5. Verify administrator login

#### Regression Tests

1. Create diagnostic center
2. Create hospital
3. Create regular clinic
4. Verify existing tenants work

---

## Dependencies

### Upstream Dependencies

1. Dental schema exists (`packages/database/prisma/dental/schema.prisma`)
2. Service layer expects specific fields
3. Database provisioning flow implemented

### Downstream Dependencies

1. Dental portal application (not yet built)
2. Dental services (not yet built)
3. Dental UI components (not yet built)

---

## Risks & Mitigation

### Risk 1: Data Loss

**Probability:** Low  
**Impact:** Critical  
**Mitigation:**

- Backup schema before changes
- Test migration in development first
- Have rollback plan ready

### Risk 2: Breaking Existing Portals

**Probability:** Very Low  
**Impact:** Critical  
**Mitigation:**

- Schema changes are additive
- No code changes required
- Regression testing

### Risk 3: Migration Failure

**Probability:** Low  
**Impact:** High  
**Mitigation:**

- Review migration SQL before applying
- Test in development first
- Have rollback plan ready

---

## Timeline

### Estimated Effort

- Schema update: 15 minutes
- Migration generation: 5 minutes
- Migration application: 5 minutes
- Client regeneration: 5 minutes
- Testing: 30 minutes
- **Total: 1 hour**

### Milestones

1. ✅ Requirements defined
2. ⏳ Schema updated
3. ⏳ Migration applied
4. ⏳ Testing complete
5. ⏳ Production ready

---

## Approval

**Requires Approval From:**

- User (schema changes)
- Technical Lead (migration plan)

**Approval Status:** ⏳ Pending User Approval

---

## References

- **Analysis Document:** `.kiro/specs/dental-schema-field-alignment/analysis-and-plan.md`
- **Dental Schema:** `packages/database/prisma/dental/schema.prisma`
- **Diagnostic Schema:** `packages/database/prisma/diagnostic/schema.prisma`
- **Application Schema:** `packages/database/prisma/application/schema.prisma`
