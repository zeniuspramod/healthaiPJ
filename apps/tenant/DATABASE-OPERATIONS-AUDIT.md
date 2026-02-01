# Database Operations Audit - Task 50.1

**Date**: 2026-02-01
**Scope**: Audit all database operations in tenant portal to ensure compliance with service layer architecture

## Executive Summary

This audit identifies all direct database operations in the tenant portal codebase. According to the architecture pattern (same as diagnostic portal), **ALL database operations MUST be in service layer**, NOT in API routes.

### Key Findings

1. **Scripts with Direct DB Access**: 3 files (ACCEPTABLE - administrative scripts)
2. **API Routes with Direct DB Access**: 50+ files (VIOLATION - must be refactored)
3. **Services Using getTenantContext**: Compliant (CORRECT pattern)
4. **Middleware with DB Access**: 2 files (ACCEPTABLE - infrastructure)

---

## 1. Acceptable Direct Database Access

These files legitimately need direct database access for administrative purposes:

### 1.1 Administrative Scripts (3 files)

✅ **ACCEPTABLE** - Scripts require direct management database access

1. `apps/tenant/scripts/validate-production-readiness.ts`
   - Uses: `managementDb`, `getTenantContext`
   - Purpose: Production validation script
   - Comment: `// eslint-disable-next-line no-restricted-imports -- Administrative script requires direct management database access`

2. `apps/tenant/scripts/seed-departments.ts`
   - Uses: `managementDb`, `prisma`
   - Purpose: Database seeding
   - Comment: `// eslint-disable-next-line no-restricted-imports -- Seed script requires direct management database access`

3. `apps/tenant/scripts/production-migration.ts`
   - Uses: `managementDb`, `getTenantContext`
   - Purpose: Production migration script
   - Comment: `// eslint-disable-next-line no-restricted-imports -- Administrative script requires direct management database access`

### 1.2 Infrastructure/Middleware (2 files)

✅ **ACCEPTABLE** - Infrastructure code needs database access

1. `apps/tenant/lib/middleware/tenant-isolation.ts`
   - Uses: `managementDb`
   - Purpose: Tenant context middleware

2. `apps/tenant/lib/middleware/database-helpers.ts`
   - Uses: `PrismaClient` type
   - Purpose: Database helper utilities

### 1.3 Database Client Module (1 file)

✅ **ACCEPTABLE** - Core database module

1. `apps/tenant/lib/db.ts`
   - Uses: `getTenantContext`, `sharedApplicationDb`, `ApplicationClient`
   - Purpose: Database client factory

---

## 2. VIOLATIONS - API Routes with Direct Database Access

❌ **CRITICAL VIOLATIONS** - These API routes have direct database operations and MUST be refactored

According to the architecture:

- **API Routes**: Handle authentication, validation, request/response formatting
- **Services**: Handle ALL database operations, business logic, transactions

### 2.1 Pattern Analysis

**Current Pattern (WRONG)**:

```typescript
// API Route with direct database access
export async function GET(request: NextRequest) {
  const session = await auth()
  const prisma = await getDbClient()
  const data = await prisma.model.findMany({ where: { tenantId } }) // ❌ DB in API route
  return Response.json(data)
}
```

**Required Pattern (CORRECT)**:

```typescript
// API Route - NO database operations
export async function GET(request: NextRequest) {
  const session = await auth()
  const tenantId = session.user.tenantId
  const data = await ModelService.findMany(tenantId) // ✅ Service call only
  return Response.json(data)
}

// Service - ALL database operations
export class ModelService {
  static async findMany(tenantId: string) {
    const { db } = await getTenantContext(tenantId)
    return db.model.findMany({ where: { tenantId } }) // ✅ DB in service
  }
}
```

### 2.2 API Routes Requiring Refactoring

#### Category A: High Priority (Core Features)

1. **Users API** - `apps/tenant/app/api/users/route.ts`
   - Direct usage: `prisma.user.findMany()`, `prisma.user.findUnique()`
   - Action: Create `TenantUserService` and move all DB operations

2. **Triage API** - `apps/tenant/app/api/triage/[id]/route.ts`
   - Direct usage: `prisma.triageAssessment.findUnique()`, `update()`, `delete()`
   - Action: Create `TenantTriageService` and move all DB operations

3. **Triage Queue API** - `apps/tenant/app/api/triage/route.ts`
   - Direct usage: `db.triageAssessment.findMany()`, `create()`
   - Action: Use `TenantTriageService`

4. **Telehealth Start API** - `apps/tenant/app/api/telehealth/[appointmentId]/start/route.ts`
   - Direct usage: `prisma.appointment.findUnique()`, `prisma.telehealthSession.create()`, `update()`
   - Action: Create `TenantTelehealthService` and move all DB operations

5. **Telehealth End API** - `apps/tenant/app/api/telehealth/[appointmentId]/end/route.ts`
   - Direct usage: `prisma.appointment.update()`, `prisma.telehealthSession.update()`
   - Action: Use `TenantTelehealthService`

6. **Telehealth Sessions API** - `apps/tenant/app/api/telehealth/sessions/route.ts`
   - Direct usage: `prisma.telehealthSession.findUnique()`
   - Action: Use `TenantTelehealthService`

7. **Surgeries API** - `apps/tenant/app/api/surgeries/[id]/route.ts`
   - Direct usage: `prisma.surgery.findFirst()`, `update()`, `delete()`
   - Action: Create `TenantSurgeryService` and move all DB operations

8. **Surgeries List API** - `apps/tenant/app/api/surgeries/route.ts`
   - Direct usage: `db.surgery.findMany()`, `create()`
   - Action: Use `TenantSurgeryService`

9. **Operation Theaters API** - `apps/tenant/app/api/operation-theaters/[id]/route.ts`
   - Direct usage: `prisma.operationTheater.findFirst()`, `update()`, `delete()`
   - Action: Create `TenantOperationTheaterService` and move all DB operations

10. **Operation Theaters List API** - `apps/tenant/app/api/operation-theaters/route.ts`
    - Direct usage: `db.operationTheater.findMany()`, `create()`
    - Action: Use `TenantOperationTheaterService`

#### Category B: Patient-Related APIs

11. **Patient Telehealth Recordings** - `apps/tenant/app/api/patients/[id]/telehealth-recordings/route.ts`
    - Direct usage: `prisma.appointment.findMany()`
    - Action: Extend `TenantPatientService` or use `TenantTelehealthService`

12. **Patient SDOH** - `apps/tenant/app/api/patients/[id]/sdoh/route.ts`
    - Direct usage: `prisma.patient.findFirst()`, `prisma.socialDeterminant.upsert()`
    - Action: Extend `TenantPatientService` with SDOH methods

13. **Patient Lifestyle History** - `apps/tenant/app/api/patients/[id]/lifestyle-history/route.ts`
    - Direct usage: `prisma.patient.findFirst()`, `prisma.lifestyleHistory.findMany()`
    - Action: Extend `TenantPatientService` with lifestyle history methods

14. **Patient Lifestyle** - `apps/tenant/app/api/patients/[id]/lifestyle/route.ts`
    - Direct usage: `prisma.patient.findFirst()`, `prisma.patientLifestyle.upsert()`, `prisma.lifestyleHistory.create()`
    - Action: Extend `TenantPatientService` with lifestyle methods

15. **Patient Insurance** - `apps/tenant/app/api/patients/[id]/insurance/route.ts`
    - Direct usage: `prisma.patient.findFirst()`, `prisma.insurancePolicy.create()`, `updateMany()`
    - Action: Extend `TenantPatientService` with insurance methods

16. **Patient Insurance Policy** - `apps/tenant/app/api/patients/[id]/insurance/[policyId]/route.ts`
    - Direct usage: `prisma.insurancePolicy.findFirst()`, `update()`, `delete()`, `updateMany()`
    - Action: Extend `TenantPatientService` with insurance policy methods

#### Category C: Outpatient/Inpatient APIs

17. **Outpatient Prescriptions** - `apps/tenant/app/api/outpatient/prescriptions/route.ts`
    - Direct usage: `prisma.prescriptionOrder.create()`
    - Action: Create `TenantOutpatientService` or extend `TenantPharmacyService`

18. **Outpatient Visits** - `apps/tenant/app/api/outpatient/visits/[visitId]/route.ts`
    - Direct usage: `prisma.outpatientVisit.findUnique()`, `update()`, `prisma.user.findUnique()`
    - Action: Create `TenantOutpatientService` and move all DB operations

19. **Outpatient Labs** - `apps/tenant/app/api/outpatient/labs/route.ts`
    - Direct usage: `prisma.labOrder.create()`
    - Action: Use `TenantLaboratoryService`

20. **Inpatient Admissions** - `apps/tenant/app/api/inpatient/admissions/[id]/route.ts`
    - Direct usage: `prisma` operations
    - Action: Create `TenantInpatientService` and move all DB operations

21. **Inpatient Discharge** - `apps/tenant/app/api/inpatient/admissions/[id]/discharge/route.ts`
    - Direct usage: `prisma` operations
    - Action: Use `TenantInpatientService`

22. **Inpatient Transfer** - `apps/tenant/app/api/inpatient/admissions/[id]/transfer/route.ts`
    - Direct usage: `prisma` operations
    - Action: Use `TenantInpatientService`

#### Category D: Laboratory/Imaging APIs

23. **Laboratory Imaging Upload** - `apps/tenant/app/api/laboratory/imaging/upload/route.ts`
    - Direct usage: `prisma.imagingOrder.findFirst()`
    - Action: Extend `TenantLaboratoryService` with imaging methods

24. **Laboratory Tests** - `apps/tenant/app/api/laboratory/tests/[id]/route.ts`
    - Direct usage: `db` operations
    - Action: Extend `TenantLaboratoryService`

#### Category E: Other Clinical APIs

25. **Vital Signs** - `apps/tenant/app/api/vital-signs/route.ts`
    - Direct usage: `db.vitalSign.findMany()`, `create()`
    - Action: Create `TenantVitalSignService` and move all DB operations

26. **Symptoms** - `apps/tenant/app/api/symptoms/route.ts`
    - Direct usage: `db.symptomLog.create()`, `update()`, `delete()`
    - Action: Create `TenantSymptomService` and move all DB operations

27. **Reminders** - `apps/tenant/app/api/reminders/route.ts`
    - Direct usage: `db.reminder.findMany()`, `create()`, `update()`, `delete()`
    - Action: Create `TenantReminderService` and move all DB operations

28. **Prescriptions** - `apps/tenant/app/api/prescriptions/route.ts`
    - Direct usage: `db.prescriptionOrder.create()`
    - Action: Extend `TenantPharmacyService` with prescription methods

29. **Messages** - `apps/tenant/app/api/messages/route.ts`
    - Direct usage: `db.message.findMany()`, `create()`
    - Action: Create `TenantMessageService` and move all DB operations

#### Category F: Referrals & Commissions

30. **Referral Providers** - `apps/tenant/app/api/referrals/providers/route.ts`
    - Direct usage: `db.referringProvider.findMany()`, `create()`
    - Action: Extend `TenantReferralService` with provider methods

31. **Referral Commissions** - `apps/tenant/app/api/referrals/commissions/route.ts`
    - Direct usage: `db.commissionRule.findMany()`, `create()`
    - Action: Extend `TenantReferralService` with commission methods

#### Category G: Queue & Integrations

32. **Queue Tokens** - `apps/tenant/app/api/queue/tokens/route.ts`
    - Direct usage: `db` passed to `TokenService`
    - Action: Refactor `TokenService` to use `getTenantContext` internally

33. **Integrations** - `apps/tenant/app/api/integrations/route.ts`
    - Direct usage: `prisma` operations
    - Action: Create `TenantIntegrationService` and move all DB operations

34. **Integration Details** - `apps/tenant/app/api/integrations/[id]/route.ts`
    - Direct usage: `prisma` operations
    - Action: Use `TenantIntegrationService`

35. **Integration Test** - `apps/tenant/app/api/integrations/[id]/test/route.ts`
    - Direct usage: `prisma` operations
    - Action: Use `TenantIntegrationService`

#### Category H: Internal/Admin APIs

36. **Internal Admins** - `apps/tenant/app/api/internal/admins/route.ts`
    - Direct usage: `getTenantContext` in API route
    - Action: Create `TenantAdminService` and move DB operations

#### Category I: Test/Debug APIs

37. **Test DB** - `apps/tenant/app/api/test-db/route.ts`
    - Direct usage: `db.department.findMany()`, `db.user.findMany()`, `db.staffMember.findMany()`
    - Action: Keep as-is (test endpoint) OR remove in production

---

## 3. Services Already Compliant

✅ **CORRECT** - These services properly use `getTenantContext`:

1. `apps/tenant/lib/services/tenant-patient-service.ts`
2. `apps/tenant/lib/services/tenant-appointment-service.ts`
3. `apps/tenant/lib/services/tenant-laboratory-service.ts`
4. `apps/tenant/lib/services/tenant-pharmacy-service.ts`
5. `apps/tenant/lib/services/tenant-referral-service.ts`
6. `apps/tenant/lib/services/tenant-treatment-plan-service.ts`
7. `apps/tenant/lib/services/tenant-medical-record-service.ts`

---

## 4. Refactoring Priority

### Phase 1: High Priority (Core Features)

- Users, Triage, Telehealth, Surgeries, Operation Theaters
- **Estimated**: 2-3 days

### Phase 2: Patient-Related

- Patient SDOH, Lifestyle, Insurance
- **Estimated**: 1-2 days

### Phase 3: Clinical Features

- Vital Signs, Symptoms, Reminders, Prescriptions, Messages
- **Estimated**: 2-3 days

### Phase 4: Outpatient/Inpatient

- Outpatient Visits, Prescriptions, Labs
- Inpatient Admissions, Discharge, Transfer
- **Estimated**: 2-3 days

### Phase 5: Other Features

- Referrals, Commissions, Queue, Integrations
- **Estimated**: 1-2 days

**Total Estimated Effort**: 8-13 days

---

## 5. Verification Commands

```bash
# Search for direct db imports
grep -r "import.*db.*from.*@healthai/database" apps/tenant/app/api/

# Search for prisma imports
grep -r "import.*prisma.*from" apps/tenant/app/api/

# Search for prisma usage
grep -r "prisma\." apps/tenant/app/api/

# Search for db usage
grep -r "const db =\|db\." apps/tenant/app/api/

# Search for getTenantContext in API routes (should be NONE)
grep -r "getTenantContext" apps/tenant/app/api/

# Verify all services use getTenantContext (should find MANY)
grep -r "getTenantContext" apps/tenant/lib/services/
```

---

## 6. Next Steps (Task 50.2 & 50.3)

1. **Task 50.2**: Replace direct database access with service layer calls
   - Create missing services
   - Move database operations from API routes to services
   - Update API routes to call services only

2. **Task 50.3**: Verify tenant isolation
   - Ensure all services use `getTenantContext`
   - Ensure all queries filter by `tenantId`
   - Run verification commands to confirm compliance

---

## Conclusion

**Total Violations Found**: 37 API route files with direct database access

**Action Required**: Refactor all API routes to follow the service layer pattern (same as diagnostic portal)

**Architecture Compliance**: Currently **NON-COMPLIANT** - must be fixed to match diagnostic portal pattern
