# API Routes Refactoring Plan

**Date**: January 31, 2026  
**Purpose**: Detailed step-by-step refactoring plan for each API route  
**Status**: PLANNING

## Overview

This document provides a detailed refactoring plan for moving database operations from API routes to service layer.

## Refactoring Phases

### Phase 1: Core Services (Week 1-2)

- Patient Management
- Staff Management
- Appointments

### Phase 2: Medical Services (Week 3-4)

- Laboratory
- Pharmacy
- Prescriptions

### Phase 3: Clinical Services (Week 5-6)

- Outpatient
- Inpatient
- Telehealth

### Phase 4: Supporting Services (Week 7-8)

- Referrals
- Treatment Plans
- Triage
- Surgeries

### Phase 5: Remaining Services (Week 9-10)

- All other services

---

## Detailed Refactoring Steps

### Template for Each Route

For each API route, follow these steps:

1. **Analyze Current Implementation**
   - Read the API route file
   - Identify all database operations
   - Document business logic
   - Note validation requirements

2. **Create/Update Service Class**
   - Create service file if not exists
   - Follow service-template.ts structure
   - Implement methods for each operation
   - Use getTenantContext for all DB operations
   - Add proper error handling

3. **Update API Route**
   - Remove database imports
   - Import service class
   - Replace DB operations with service calls
   - Keep only: auth, validation, response formatting
   - Test the endpoint

4. **Verify Compliance**
   - No db. or prisma. calls in API route
   - Service uses getTenantContext
   - All operations filter by tenantId
   - Error handling is proper

---

## Phase 1: Core Services

### 1. Patient Management Service

#### Files to Refactor:

1. `apps/tenant/app/api/patients/route.ts`
2. `apps/tenant/app/api/patients/[id]/route.ts`
3. `apps/tenant/app/api/patients/[id]/insurance/route.ts`
4. `apps/tenant/app/api/patients/[id]/insurance/[policyId]/route.ts`
5. `apps/tenant/app/api/patients/[id]/lifestyle/route.ts`
6. `apps/tenant/app/api/patients/[id]/lifestyle-history/route.ts`
7. `apps/tenant/app/api/patients/[id]/sdoh/route.ts`
8. `apps/tenant/app/api/patients/[id]/telehealth-recordings/route.ts`
9. `apps/tenant/app/api/clinical/patients/route.ts`

#### Service Classes to Create:

- `apps/tenant/lib/services/patient-service.ts` (Main CRUD)
- `apps/tenant/lib/services/insurance-policy-service.ts` (Insurance)
- `apps/tenant/lib/services/patient-lifestyle-service.ts` (Lifestyle)
- `apps/tenant/lib/services/social-determinant-service.ts` (SDOH)

#### Refactoring Steps:

**Step 1.1: Create PatientService**

```typescript
// apps/tenant/lib/services/patient-service.ts
import { getTenantContext } from "@healthai/database";
import type { Patient, Prisma } from "@prisma/client";

export interface PatientFilters {
  search?: string;
  page?: number;
  pageSize?: number;
}

export class PatientService {
  static async findMany(tenantId: string, filters: PatientFilters = {}) {
    const { db } = await getTenantContext(tenantId);
    const { search, page = 1, pageSize = 10 } = filters;

    const where: Prisma.PatientWhereInput = { tenantId };
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
      ];
    }

    const [patients, total] = await Promise.all([
      db.patient.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      db.patient.count({ where }),
    ]);

    return { patients, total, page, pageSize };
  }

  static async findById(tenantId: string, id: string) {
    const { db } = await getTenantContext(tenantId);
    return db.patient.findFirst({
      where: { id, tenantId },
    });
  }

  static async create(tenantId: string, data: Prisma.PatientCreateInput) {
    const { db } = await getTenantContext(tenantId);
    return db.patient.create({
      data: { ...data, tenantId },
    });
  }

  static async update(
    tenantId: string,
    id: string,
    data: Prisma.PatientUpdateInput,
  ) {
    const { db } = await getTenantContext(tenantId);
    await db.patient.updateMany({
      where: { id, tenantId },
      data,
    });
    return db.patient.findUnique({ where: { id } });
  }

  static async delete(tenantId: string, id: string) {
    const { db } = await getTenantContext(tenantId);
    await db.patient.deleteMany({
      where: { id, tenantId },
    });
  }
}
```

**Step 1.2: Update patients/route.ts**

```typescript
// apps/tenant/app/api/patients/route.ts
import { PatientService } from "@/lib/services/patient-service";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return errorResponse("Unauthorized", 401);

  const { searchParams } = new URL(request.url);
  const filters = {
    search: searchParams.get("search") || undefined,
    page: parseInt(searchParams.get("page") || "1"),
    pageSize: parseInt(searchParams.get("pageSize") || "10"),
  };

  const result = await PatientService.findMany(session.user.tenantId, filters);
  return successResponse(result);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return errorResponse("Unauthorized", 401);

  const body = await request.json();
  // Validate body with Zod schema

  const patient = await PatientService.create(session.user.tenantId, body);
  return successResponse(patient, 201);
}
```

**Step 1.3: Update patients/[id]/route.ts**

```typescript
// apps/tenant/app/api/patients/[id]/route.ts
import { PatientService } from "@/lib/services/patient-service";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session?.user) return errorResponse("Unauthorized", 401);

  const patient = await PatientService.findById(
    session.user.tenantId,
    params.id,
  );
  if (!patient) return errorResponse("Patient not found", 404);

  return successResponse(patient);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session?.user) return errorResponse("Unauthorized", 401);

  const body = await request.json();
  // Validate body

  const patient = await PatientService.update(
    session.user.tenantId,
    params.id,
    body,
  );
  return successResponse(patient);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session?.user) return errorResponse("Unauthorized", 401);

  await PatientService.delete(session.user.tenantId, params.id);
  return successResponse({ message: "Patient deleted" });
}
```

---

### 2. Staff Management Service

#### Files to Refactor:

1. `apps/tenant/app/api/staff/route.ts`
2. `apps/tenant/app/api/staff/[id]/route.ts`

#### Service Class to Create:

- `apps/tenant/lib/services/staff-service.ts`

#### Refactoring Steps:

**Step 2.1: Create StaffService**

```typescript
// apps/tenant/lib/services/staff-service.ts
import { getTenantContext } from "@healthai/database";

export class StaffService {
  static async findMany(tenantId: string, filters = {}) {
    const { db } = await getTenantContext(tenantId);
    // Move all query logic from API route here
  }

  static async findById(tenantId: string, id: string) {
    const { db } = await getTenantContext(tenantId);
    const staffMember = await db.staffMember.findUnique({
      where: { id },
    });

    if (!staffMember || staffMember.tenantId !== tenantId) {
      return null;
    }

    let user = null;
    if (staffMember.userId) {
      user = await db.user.findUnique({
        where: { id: staffMember.userId },
      });
    }

    return { ...staffMember, user };
  }

  static async create(tenantId: string, data: any) {
    const { db } = await getTenantContext(tenantId);
    // Move creation logic here
  }

  static async update(tenantId: string, id: string, data: any) {
    const { db } = await getTenantContext(tenantId);
    // Move update logic with transaction here
  }

  static async delete(tenantId: string, id: string) {
    const { db } = await getTenantContext(tenantId);
    // Move soft delete logic here
  }

  private static async generateEmployeeId(tenantId: string): Promise<string> {
    const { db } = await getTenantContext(tenantId);
    const lastStaff = await db.staffMember.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    // Generate ID logic
  }
}
```

---

### 3. Appointment Service

#### Files to Refactor:

1. `apps/tenant/app/api/appointments/route.ts`
2. `apps/tenant/app/api/appointments/[id]/route.ts`
3. `apps/tenant/app/api/appointments/book/route.ts`

#### Service Class to Create:

- `apps/tenant/lib/services/appointment-service.ts`

---

## Phase 2: Medical Services

### 4. Laboratory Services

#### Files to Refactor:

1. `apps/tenant/app/api/laboratory/orders/route.ts`
2. `apps/tenant/app/api/laboratory/orders/[id]/route.ts`
3. `apps/tenant/app/api/laboratory/results/route.ts`
4. `apps/tenant/app/api/laboratory/tests/route.ts`
5. `apps/tenant/app/api/laboratory/packages/route.ts`
6. `apps/tenant/app/api/laboratory/samples/route.ts`
7. `apps/tenant/app/api/laboratory/imaging/route.ts`

#### Service Classes to Create:

- `apps/tenant/lib/services/laboratory-order-service.ts`
- `apps/tenant/lib/services/laboratory-result-service.ts`
- `apps/tenant/lib/services/laboratory-test-service.ts`
- `apps/tenant/lib/services/laboratory-package-service.ts`
- `apps/tenant/lib/services/laboratory-sample-service.ts`
- `apps/tenant/lib/services/imaging-service.ts`

---

### 5. Pharmacy Services

#### Files to Refactor:

1. `apps/tenant/app/api/pharmacy/sales/route.ts`
2. `apps/tenant/app/api/pharmacy/prescriptions/route.ts`
3. `apps/tenant/app/api/pharmacy/inventory/route.ts`
4. `apps/tenant/app/api/pharmacy/medications/route.ts`
5. `apps/tenant/app/api/pharmacy/transactions/route.ts`
6. `apps/tenant/app/api/pharmacy/dispense/route.ts`
7. `apps/tenant/app/api/pharmacy/discounts/route.ts`

#### Service Classes to Create:

- `apps/tenant/lib/services/pharmacy-sales-service.ts`
- `apps/tenant/lib/services/pharmacy-prescription-service.ts`
- `apps/tenant/lib/services/pharmacy-inventory-service.ts`
- `apps/tenant/lib/services/medication-service.ts`
- `apps/tenant/lib/services/pharmacy-transaction-service.ts`
- `apps/tenant/lib/services/pharmacy-dispense-service.ts`
- `apps/tenant/lib/services/discount-service.ts`

---

## Verification Checklist

After refactoring each route, verify:

- [ ] No `db.` calls in API route
- [ ] No `prisma.` calls in API route
- [ ] No `getTenantContext` calls in API route
- [ ] Service class uses `getTenantContext`
- [ ] All queries filter by `tenantId`
- [ ] Error handling is proper
- [ ] API route only handles: auth, validation, response
- [ ] Service handles: business logic, DB operations
- [ ] Tests pass
- [ ] Endpoint works as before

---

## Testing Strategy

For each refactored route:

1. **Unit Tests**: Test service methods
2. **Integration Tests**: Test API endpoints
3. **Manual Testing**: Test in UI
4. **Regression Testing**: Ensure no breaking changes

---

## Rollout Strategy

1. **Refactor one route at a time**
2. **Test thoroughly before moving to next**
3. **Deploy to staging after each phase**
4. **Get approval before production**
5. **Monitor for errors after deployment**

---

## Success Metrics

- **0** database operations in API routes
- **100%** service layer coverage
- **All** tests passing
- **No** regressions in functionality
- **Improved** code maintainability
- **Consistent** patterns across codebase
