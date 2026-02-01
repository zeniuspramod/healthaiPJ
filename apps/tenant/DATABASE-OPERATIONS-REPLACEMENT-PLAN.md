# Database Operations Replacement Plan - Task 50.2

**Date**: 2026-02-01
**Task**: Replace direct database access with getTenantContext pattern

## Overview

This document outlines the replacement strategy for converting direct database access in API routes to the proper service layer pattern using `getTenantContext`.

## Current State Analysis

### ✅ Compliant Pattern (Services)

Services correctly use `getTenantContext`:

```typescript
// ✅ CORRECT - Service using getTenantContext
import { getTenantContext } from "@healthai/database"

export class TenantPatientService {
  static async findMany(tenantId: string, filters: PatientFilters = {}) {
    const { db } = await getTenantContext(tenantId) // ✅ Correct

    const where: any = { tenantId } // ✅ Tenant isolation
    if (filters.search) {
      where.OR = [
        { firstName: { contains: filters.search, mode: "insensitive" } },
        { lastName: { contains: filters.search, mode: "insensitive" } },
      ]
    }

    return db.patient.findMany({ where })
  }
}
```

### ❌ Non-Compliant Pattern (API Routes)

API routes currently have direct database access:

```typescript
// ❌ WRONG - API route with direct database access
import prisma from "@/lib/db"
import { getDbClient } from "@/lib/db-client"

export async function GET(request: NextRequest) {
  const session = await auth()
  const prisma = await getDbClient() // ❌ Direct DB access in API route

  const data = await prisma.model.findMany({
    // ❌ DB query in API route
    where: { tenantId: session.user.tenantId },
  })

  return Response.json(data)
}
```

### ✅ Required Pattern (API Routes)

API routes should ONLY call services:

```typescript
// ✅ CORRECT - API route calling service
import { TenantModelService } from "@/lib/services/tenant-model-service"

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const tenantId = session.user.tenantId
  const data = await TenantModelService.findMany(tenantId) // ✅ Service call only

  return Response.json(data)
}
```

## Replacement Strategy

### Step 1: Identify Database Access Patterns

From the audit, we found these patterns in API routes:

1. **Direct prisma import**: `import prisma from "@/lib/db"`
2. **getDbClient usage**: `const prisma = await getDbClient()`
3. **Direct db usage**: `const db = await getDbClient()`
4. **getTenantContext in API route**: `const { db } = await getTenantContext(tenantId)`

All of these are **VIOLATIONS** when used in API routes.

### Step 2: Create Missing Services

Based on the audit, we need to create these services:

#### High Priority Services

1. **TenantUserService** - For user management
   - Location: `apps/tenant/lib/services/tenant-user-service.ts`
   - Methods: `findMany`, `findById`, `create`, `update`, `delete`

2. **TenantTriageService** - For triage assessments
   - Location: `apps/tenant/lib/services/tenant-triage-service.ts`
   - Methods: `findMany`, `findById`, `create`, `update`, `delete`, `getQueue`

3. **TenantTelehealthService** - For telehealth sessions
   - Location: `apps/tenant/lib/services/tenant-telehealth-service.ts`
   - Methods: `startSession`, `endSession`, `findSession`, `getRecordings`

4. **TenantSurgeryService** - For surgery management
   - Location: `apps/tenant/lib/services/tenant-surgery-service.ts`
   - Methods: `findMany`, `findById`, `create`, `update`, `delete`

5. **TenantOperationTheaterService** - For operation theater management
   - Location: `apps/tenant/lib/services/tenant-operation-theater-service.ts`
   - Methods: `findMany`, `findById`, `create`, `update`, `delete`

#### Medium Priority Services

6. **TenantOutpatientService** - For outpatient visits
   - Location: `apps/tenant/lib/services/tenant-outpatient-service.ts`
   - Methods: `findVisit`, `updateVisit`, `createPrescription`, `createLabOrder`

7. **TenantInpatientService** - For inpatient admissions
   - Location: `apps/tenant/lib/services/tenant-inpatient-service.ts`
   - Methods: `findAdmission`, `updateAdmission`, `discharge`, `transfer`

8. **TenantVitalSignService** - For vital signs
   - Location: `apps/tenant/lib/services/tenant-vital-sign-service.ts`
   - Methods: `findMany`, `create`

9. **TenantSymptomService** - For symptom logs
   - Location: `apps/tenant/lib/services/tenant-symptom-service.ts`
   - Methods: `create`, `update`, `delete`

10. **TenantReminderService** - For reminders
    - Location: `apps/tenant/lib/services/tenant-reminder-service.ts`
    - Methods: `findMany`, `create`, `update`, `delete`

11. **TenantMessageService** - For messages
    - Location: `apps/tenant/lib/services/tenant-message-service.ts`
    - Methods: `findMany`, `create`

12. **TenantIntegrationService** - For integrations
    - Location: `apps/tenant/lib/services/tenant-integration-service.ts`
    - Methods: `findMany`, `findById`, `create`, `update`, `delete`, `test`

### Step 3: Extend Existing Services

Some functionality can be added to existing services:

1. **TenantPatientService** - Extend with:
   - `getSDOH`, `upsertSDOH`
   - `getLifestyle`, `upsertLifestyle`, `getLifestyleHistory`
   - `getInsurance`, `createInsurance`, `updateInsurance`, `deleteInsurance`
   - `getTelehealthRecordings`

2. **TenantPharmacyService** - Extend with:
   - `createPrescription` (if not already present)

3. **TenantLaboratoryService** - Extend with:
   - `uploadImagingResult`
   - `createLabOrder` (if not already present)

4. **TenantReferralService** - Extend with:
   - `findProviders`, `createProvider`
   - `findCommissionRules`, `createCommissionRule`

### Step 4: Refactor API Routes

For each API route with direct database access:

1. **Import the appropriate service**
2. **Remove database imports** (`prisma`, `getDbClient`, `getTenantContext`)
3. **Replace database calls with service calls**
4. **Keep only**: authentication, validation, request/response formatting

#### Example Refactoring

**BEFORE** (apps/tenant/app/api/users/route.ts):

```typescript
import { getDbClient } from "@/lib/db-client"

export async function GET(request: NextRequest) {
  const session = await auth()
  const prisma = await getDbClient()

  const users = await prisma.user.findMany({
    where: { tenantId: session.user.tenantId },
    take: 10,
  })

  return Response.json(users)
}
```

**AFTER**:

```typescript
import { TenantUserService } from "@/lib/services/tenant-user-service"

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const users = await TenantUserService.findMany(session.user.tenantId, { limit: 10 })

  return Response.json(users)
}
```

## Implementation Checklist

### Phase 1: Create Core Services (High Priority)

- [ ] Create `TenantUserService`
- [ ] Create `TenantTriageService`
- [ ] Create `TenantTelehealthService`
- [ ] Create `TenantSurgeryService`
- [ ] Create `TenantOperationTheaterService`

### Phase 2: Create Clinical Services (Medium Priority)

- [ ] Create `TenantOutpatientService`
- [ ] Create `TenantInpatientService`
- [ ] Create `TenantVitalSignService`
- [ ] Create `TenantSymptomService`
- [ ] Create `TenantReminderService`
- [ ] Create `TenantMessageService`

### Phase 3: Create Integration Services

- [ ] Create `TenantIntegrationService`

### Phase 4: Extend Existing Services

- [ ] Extend `TenantPatientService` with SDOH, Lifestyle, Insurance methods
- [ ] Extend `TenantPharmacyService` with Prescription methods
- [ ] Extend `TenantLaboratoryService` with Imaging methods
- [ ] Extend `TenantReferralService` with Provider and Commission methods

### Phase 5: Refactor API Routes

#### Users

- [ ] Refactor `apps/tenant/app/api/users/route.ts`

#### Triage

- [ ] Refactor `apps/tenant/app/api/triage/route.ts`
- [ ] Refactor `apps/tenant/app/api/triage/[id]/route.ts`

#### Telehealth

- [ ] Refactor `apps/tenant/app/api/telehealth/[appointmentId]/start/route.ts`
- [ ] Refactor `apps/tenant/app/api/telehealth/[appointmentId]/end/route.ts`
- [ ] Refactor `apps/tenant/app/api/telehealth/sessions/route.ts`

#### Surgeries

- [ ] Refactor `apps/tenant/app/api/surgeries/route.ts`
- [ ] Refactor `apps/tenant/app/api/surgeries/[id]/route.ts`

#### Operation Theaters

- [ ] Refactor `apps/tenant/app/api/operation-theaters/route.ts`
- [ ] Refactor `apps/tenant/app/api/operation-theaters/[id]/route.ts`

#### Patient-Related

- [ ] Refactor `apps/tenant/app/api/patients/[id]/telehealth-recordings/route.ts`
- [ ] Refactor `apps/tenant/app/api/patients/[id]/sdoh/route.ts`
- [ ] Refactor `apps/tenant/app/api/patients/[id]/lifestyle-history/route.ts`
- [ ] Refactor `apps/tenant/app/api/patients/[id]/lifestyle/route.ts`
- [ ] Refactor `apps/tenant/app/api/patients/[id]/insurance/route.ts`
- [ ] Refactor `apps/tenant/app/api/patients/[id]/insurance/[policyId]/route.ts`

#### Outpatient/Inpatient

- [ ] Refactor `apps/tenant/app/api/outpatient/prescriptions/route.ts`
- [ ] Refactor `apps/tenant/app/api/outpatient/visits/[visitId]/route.ts`
- [ ] Refactor `apps/tenant/app/api/outpatient/labs/route.ts`
- [ ] Refactor `apps/tenant/app/api/inpatient/admissions/[id]/route.ts`
- [ ] Refactor `apps/tenant/app/api/inpatient/admissions/[id]/discharge/route.ts`
- [ ] Refactor `apps/tenant/app/api/inpatient/admissions/[id]/transfer/route.ts`

#### Laboratory

- [ ] Refactor `apps/tenant/app/api/laboratory/imaging/upload/route.ts`
- [ ] Refactor `apps/tenant/app/api/laboratory/tests/[id]/route.ts`

#### Clinical

- [ ] Refactor `apps/tenant/app/api/vital-signs/route.ts`
- [ ] Refactor `apps/tenant/app/api/symptoms/route.ts`
- [ ] Refactor `apps/tenant/app/api/reminders/route.ts`
- [ ] Refactor `apps/tenant/app/api/prescriptions/route.ts`
- [ ] Refactor `apps/tenant/app/api/messages/route.ts`

#### Referrals

- [ ] Refactor `apps/tenant/app/api/referrals/providers/route.ts`
- [ ] Refactor `apps/tenant/app/api/referrals/commissions/route.ts`

#### Integrations

- [ ] Refactor `apps/tenant/app/api/integrations/route.ts`
- [ ] Refactor `apps/tenant/app/api/integrations/[id]/route.ts`
- [ ] Refactor `apps/tenant/app/api/integrations/[id]/test/route.ts`

#### Queue

- [ ] Refactor `apps/tenant/app/api/queue/tokens/route.ts`

#### Internal

- [ ] Refactor `apps/tenant/app/api/internal/admins/route.ts`

## Verification After Refactoring

After completing the refactoring, run these verification commands:

```bash
# Should return NO results (no direct db imports in API routes)
grep -r "import.*prisma.*from" apps/tenant/app/api/
grep -r "import.*db.*from.*@healthai/database" apps/tenant/app/api/

# Should return NO results (no direct db usage in API routes)
grep -r "prisma\." apps/tenant/app/api/
grep -r "const db =\|db\." apps/tenant/app/api/
grep -r "getDbClient" apps/tenant/app/api/

# Should return NO results (no getTenantContext in API routes)
grep -r "getTenantContext" apps/tenant/app/api/

# Should return MANY results (all services use getTenantContext)
grep -r "getTenantContext" apps/tenant/lib/services/
```

## Success Criteria

✅ **Complete when**:

1. All API routes have NO direct database imports
2. All API routes have NO direct database operations
3. All database operations are in service layer
4. All services use `getTenantContext` for database access
5. All verification commands pass

## Estimated Effort

- **Service Creation**: 5-7 days (12 new services + extending 4 existing)
- **API Route Refactoring**: 3-5 days (37 API routes)
- **Testing & Verification**: 2-3 days
- **Total**: 10-15 days

## Notes

This is a **CRITICAL** refactoring that aligns the tenant portal with the diagnostic portal architecture. It ensures:

- Proper separation of concerns
- Tenant isolation at the service layer
- Consistent patterns across the codebase
- Easier testing and maintenance
- Better code organization

## Status

**Current Status**: Planning phase (Task 50.2)
**Next Step**: Begin creating missing services (Phase 1)
