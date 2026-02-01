# Service Architecture Clarification

## Overview

This document clarifies the two different service patterns used in this codebase and explains why both exist.

## Two Service Patterns

### 1. Shared Services (`packages/services/src/`)

**Location**: `packages/services/src/`

**Pattern**: Instance-based (constructor with db and tenantId)

**Purpose**: Reusable services across multiple portals (diagnostic center, tenant portal, super-admin, etc.)

**Example**:

```typescript
// packages/services/src/patient-service.ts
export class PatientService {
  private db: ApplicationClient;
  private tenantId: string;

  constructor(db: ApplicationClient, tenantId: string) {
    this.db = db;
    this.tenantId = tenantId;
  }

  async createPatient(data: any, tenantName: string) {
    // Implementation
  }

  async getPatients(params: any) {
    // Implementation
  }
}

// Usage
const patientService = new PatientService(db, tenantId);
const patients = await patientService.getPatients({ search: "John" });
```

**Characteristics**:

- Instance-based (requires `new` keyword)
- Takes database client and tenantId in constructor
- Methods are instance methods
- Shared across multiple portals
- Located in `packages/services/src/`

**Services in this category**:

- `PatientService`
- `AppointmentService`
- `BookingService`
- `ScheduleService`
- `TokenService`
- `RateListService`
- And many more...

---

### 2. Tenant Portal-Specific Services (`apps/tenant/lib/services/`)

**Location**: `apps/tenant/lib/services/`

**Pattern**: Static methods with `getTenantContext`

**Purpose**: Tenant portal-specific services optimized for the tenant portal's architecture

**Naming Convention**: Prefixed with `Tenant` to avoid naming conflicts (e.g., `TenantPatientService`, `TenantStaffService`)

**Example**:

```typescript
// apps/tenant/lib/services/tenant-patient-service.ts
import { getTenantContext } from "@healthai/database";

export class TenantPatientService {
  static async create(
    tenantId: string,
    data: CreatePatientInput,
    tenantName: string,
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId);

    // Implementation
  }

  static async findMany(
    tenantId: string,
    filters: PatientFilters = {},
  ): Promise<PatientListResult> {
    const { db } = await getTenantContext(tenantId);

    // Implementation
  }
}

// Usage
const patients = await TenantPatientService.findMany(tenantId, {
  search: "John",
});
```

**Characteristics**:

- Static methods (no `new` keyword needed)
- Takes tenantId as first parameter
- Uses `getTenantContext` internally
- Specific to tenant portal
- Located in `apps/tenant/lib/services/`
- **Prefixed with `Tenant` to avoid naming conflicts**

**Services in this category**:

- `TenantPatientService` (apps/tenant/lib/services/tenant-patient-service.ts)
- `TenantStaffService` (apps/tenant/lib/services/tenant-staff-service.ts)
- Future services for tenant portal

---

## Why Two Patterns?

### Shared Services (packages/services)

- **Reusability**: Can be used across diagnostic center, tenant portal, super-admin
- **Flexibility**: Instance-based allows for different configurations
- **Legacy**: Many existing services follow this pattern
- **Shared Logic**: Common business logic that applies to all portals

### Tenant Portal Services (apps/tenant/lib/services)

- **Optimization**: Optimized for tenant portal's specific needs
- **Simplicity**: Static methods are simpler to use in API routes
- **Consistency**: Follows the pattern established in the design system alignment spec
- **Tenant Isolation**: Built-in tenant isolation with `getTenantContext`
- **Type Safety**: Better TypeScript support with specific input/output types
- **No Naming Conflicts**: Prefixed with `Tenant` to avoid conflicts with shared services

---

## When to Use Which?

### Use Shared Services (`packages/services`) when:

- The service needs to be used across multiple portals
- The service contains complex shared business logic
- The service already exists and works well
- You're working on diagnostic center or super-admin portal

### Use Tenant Portal Services (`apps/tenant/lib/services`) when:

- You're implementing the tenant portal design system alignment spec
- You need tenant portal-specific functionality
- You want to follow the static method pattern
- You're creating new services for the tenant portal

---

## Current Implementation Status

### Phase 5 of Design System Alignment Spec

**Goal**: Create tenant portal-specific services in `apps/tenant/lib/services/`

**Completed**:

- ✅ `TenantPatientService` (apps/tenant/lib/services/tenant-patient-service.ts)
- ✅ `TenantStaffService` (apps/tenant/lib/services/tenant-staff-service.ts)
- ✅ `TenantAppointmentService` (apps/tenant/lib/services/tenant-appointment-service.ts)
- ✅ `TenantLaboratoryService` (apps/tenant/lib/services/tenant-laboratory-service.ts)
- ✅ `TenantPharmacyService` (apps/tenant/lib/services/tenant-pharmacy-service.ts)

**Pending**:

- ⏳ Other services as needed

---

## Important Notes

1. **Naming Convention**: All tenant portal services are prefixed with `Tenant` to avoid naming conflicts with shared services.

2. **No Duplication Concern**: Having both `packages/services/src/patient-service.ts` (PatientService) and `apps/tenant/lib/services/tenant-patient-service.ts` (TenantPatientService) is intentional and correct. They serve different purposes and have different names.

3. **Different Patterns**: The two services use different patterns (instance-based vs static methods) and are not duplicates.

4. **Portal-Specific**: The tenant portal services are specifically designed for the tenant portal and should not be used in other portals.

5. **Shared Services Still Valid**: The shared services in `packages/services` are still valid and can be used where appropriate.

6. **API Routes**: In the tenant portal, API routes should use the tenant portal-specific services from `apps/tenant/lib/services/`.

---

## Migration Path

If you're refactoring an API route in the tenant portal:

1. Check if a tenant portal-specific service exists in `apps/tenant/lib/services/`
2. If yes, use that service (e.g., `TenantPatientService`)
3. If no, create a new tenant portal-specific service following the pattern (prefix with `Tenant`)
4. Do NOT use the shared services from `packages/services` in new tenant portal code (unless necessary for specific functionality)

---

## Examples

### ❌ WRONG - Using shared service in tenant portal API route

```typescript
// apps/tenant/app/api/patients/route.ts
import { PatientService } from "@healthai/services"; // ❌ Shared service

export async function GET(request: NextRequest) {
  const db = await getDbClient();
  const patientService = new PatientService(db, tenantId); // ❌ Instance-based
  const patients = await patientService.getPatients({ search });
  return successResponse(patients);
}
```

### ✅ CORRECT - Using tenant portal service

```typescript
// apps/tenant/app/api/patients/route.ts
import { TenantPatientService } from "@/lib/services/tenant-patient-service"; // ✅ Tenant portal service

export async function GET(request: NextRequest) {
  const patients = await TenantPatientService.findMany(tenantId, { search }); // ✅ Static method
  return successResponse(patients);
}
```

---

## Conclusion

Both service patterns are valid and serve different purposes. The tenant portal design system alignment spec specifically calls for creating tenant portal-specific services in `apps/tenant/lib/services/` using the static method pattern with `getTenantContext`. These services are prefixed with `Tenant` to avoid naming conflicts with shared services in `packages/services`. This is not duplication but rather a deliberate architectural decision to optimize the tenant portal's codebase while maintaining clear separation from shared services.
