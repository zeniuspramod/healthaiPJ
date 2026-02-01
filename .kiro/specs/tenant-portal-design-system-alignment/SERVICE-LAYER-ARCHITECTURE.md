# Tenant Portal Service Layer Architecture

**Last Updated**: January 31, 2026  
**Status**: Active  
**Compliance**: Mandatory for all new code

---

## Table of Contents

1. [Overview](#1-overview)
2. [Architecture Principles](#2-architecture-principles)
3. [Service Layer Pattern](#3-service-layer-pattern)
4. [API Route Pattern](#4-api-route-pattern)
5. [Tenant Isolation](#5-tenant-isolation)
6. [Service Implementation Guide](#6-service-implementation-guide)
7. [API Route Implementation Guide](#7-api-route-implementation-guide)
8. [Examples](#8-examples)
9. [Enforcement](#9-enforcement)
10. [Migration Guide](#10-migration-guide)

---

## 1. Overview

### 1.1 Purpose

The service layer architecture separates business logic and database operations from API routes, ensuring:

- **Separation of Concerns**: API routes handle HTTP, services handle business logic
- **Tenant Isolation**: All database operations enforce tenant boundaries
- **Reusability**: Services can be used across multiple API routes
- **Testability**: Services can be tested independently of HTTP layer
- **Maintainability**: Changes to business logic don't affect API contracts

### 1.2 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Request                          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      API Routes Layer                        │
│  Responsibilities:                                           │
│  • Authentication & Authorization                            │
│  • Request Validation (Zod schemas)                          │
│  • Parameter Extraction                                      │
│  • Response Formatting                                       │
│  • Error Handling                                            │
│                                                              │
│  ❌ NO DATABASE OPERATIONS HERE                              │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    Calls Service Layer
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      Service Layer                           │
│  Responsibilities:                                           │
│  • Business Logic                                            │
│  • Database Operations (using getTenantContext)              │
│  • Transactions                                              │
│  • Data Transformation                                       │
│  • Complex Queries                                           │
│                                                              │
│  ✅ ALL DATABASE OPERATIONS HERE                             │
└─────────────────────────────────────────────────────────────┘
                            ↓
                Uses getTenantContext
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      Database Layer                          │
│  • Prisma Client                                             │
│  • Tenant Isolation                                          │
│  • Query Execution                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Architecture Principles

### 2.1 Core Principles

1. **Single Responsibility**: Each layer has one clear responsibility
2. **Dependency Direction**: API routes depend on services, not vice versa
3. **Tenant Isolation**: All database operations filter by tenantId
4. **No Database in Routes**: API routes NEVER access database directly
5. **Service Reusability**: Services can be used by multiple routes

### 2.2 Layer Responsibilities

#### API Routes Layer

**DO**:

- ✅ Authenticate requests using `auth()`
- ✅ Validate input using Zod schemas
- ✅ Extract parameters from request
- ✅ Call service methods
- ✅ Format responses (success/error)
- ✅ Handle HTTP status codes

**DON'T**:

- ❌ Access database directly
- ❌ Import Prisma client
- ❌ Use `getTenantContext`
- ❌ Implement business logic
- ❌ Perform data transformations

#### Service Layer

**DO**:

- ✅ Use `getTenantContext` for database access
- ✅ Filter all queries by tenantId
- ✅ Implement business logic
- ✅ Use transactions for multi-step operations
- ✅ Transform data as needed
- ✅ Throw descriptive errors

**DON'T**:

- ❌ Handle HTTP requests/responses
- ❌ Access request/response objects
- ❌ Perform authentication
- ❌ Format HTTP responses

---

## 3. Service Layer Pattern

### 3.1 Service Structure

All services follow this structure:

```typescript
import { getTenantContext } from "@healthai/database";
import type { Prisma } from "@prisma/client";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

export interface CreateEntityInput {
  // Input fields
}

export interface UpdateEntityInput {
  // Update fields
}

export interface EntityFilters {
  search?: string;
  page?: number;
  pageSize?: number;
  // Other filters
}

export interface EntityWithRelations {
  // Entity with relations
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

export class TenantEntityService {
  // ==========================================================================
  // CRUD OPERATIONS
  // ==========================================================================

  /**
   * Create a new entity
   */
  static async create(
    tenantId: string,
    data: CreateEntityInput,
  ): Promise<EntityWithRelations> {
    const { db } = await getTenantContext(tenantId);

    return db.entity.create({
      data: {
        tenantId,
        ...data,
      },
    });
  }

  /**
   * Find entity by ID
   */
  static async findById(
    tenantId: string,
    id: string,
  ): Promise<EntityWithRelations | null> {
    const { db } = await getTenantContext(tenantId);

    return db.entity.findFirst({
      where: { id, tenantId },
    });
  }

  /**
   * Find many entities with filters
   */
  static async findMany(
    tenantId: string,
    filters: EntityFilters = {},
  ): Promise<{ entities: EntityWithRelations[]; total: number }> {
    const { db } = await getTenantContext(tenantId);

    const where: any = { tenantId };

    // Apply filters
    if (filters.search) {
      where.OR = [{ name: { contains: filters.search, mode: "insensitive" } }];
    }

    const [entities, total] = await Promise.all([
      db.entity.findMany({ where }),
      db.entity.count({ where }),
    ]);

    return { entities, total };
  }

  /**
   * Update entity
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateEntityInput,
  ): Promise<EntityWithRelations | null> {
    const { db } = await getTenantContext(tenantId);

    // Verify entity exists and belongs to tenant
    const existing = await db.entity.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      return null;
    }

    return db.entity.update({
      where: { id },
      data,
    });
  }

  /**
   * Delete entity
   */
  static async delete(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getTenantContext(tenantId);

    // Verify entity exists and belongs to tenant
    const existing = await db.entity.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      return false;
    }

    await db.entity.delete({
      where: { id },
    });

    return true;
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Custom business logic methods
   */
  static async customMethod(tenantId: string, params: any): Promise<any> {
    const { db } = await getTenantContext(tenantId);

    // Implement business logic
  }
}
```

### 3.2 Service Naming Convention

- **Pattern**: `Tenant{Entity}Service`
- **Location**: `apps/tenant/lib/services/tenant-{entity}-service.ts`
- **Examples**:
  - `TenantPatientService` → `tenant-patient-service.ts`
  - `TenantAppointmentService` → `tenant-appointment-service.ts`
  - `TenantLaboratoryService` → `tenant-laboratory-service.ts`

### 3.3 Service Method Naming

- **CRUD Operations**: `create`, `findById`, `findMany`, `update`, `delete`
- **Business Logic**: Descriptive names (e.g., `scheduleAppointment`, `dispensemedication`)
- **Queries**: Start with `find` or `get` (e.g., `findByMRN`, `getStatistics`)

---

## 4. API Route Pattern

### 4.1 API Route Structure

All API routes follow this structure:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { TenantEntityService } from "@/lib/services/tenant-entity-service";
import {
  createEntitySchema,
  updateEntitySchema,
} from "@/lib/validations/entity";

// ============================================================================
// GET - List entities
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    // 1. Authentication
    const session = await auth();
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Extract parameters
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "10");

    // 3. Call service (NO database operations here!)
    const result = await TenantEntityService.findMany(session.user.tenantId, {
      search,
      page,
      pageSize,
    });

    // 4. Format response
    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// POST - Create entity
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    // 1. Authentication
    const session = await auth();
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Parse and validate body
    const body = await request.json();
    const validatedData = createEntitySchema.parse(body);

    // 3. Call service
    const entity = await TenantEntityService.create(
      session.user.tenantId,
      validatedData,
    );

    // 4. Format response
    return NextResponse.json(entity, { status: 201 });
  } catch (error) {
    console.error("[API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

### 4.2 API Route Checklist

Before merging any API route, verify:

- [ ] ✅ Uses `auth()` for authentication
- [ ] ✅ Validates input with Zod schemas
- [ ] ✅ Calls service methods only
- [ ] ✅ Formats responses consistently
- [ ] ✅ Handles errors properly
- [ ] ❌ NO `db.` or `prisma.` calls
- [ ] ❌ NO `getTenantContext` usage
- [ ] ❌ NO business logic implementation

---

## 5. Tenant Isolation

### 5.1 getTenantContext Pattern

**CRITICAL**: All database operations MUST use `getTenantContext`:

```typescript
// ✅ CORRECT
const { db } = await getTenantContext(tenantId);
const patients = await db.patient.findMany({
  where: { tenantId },
});

// ❌ WRONG - No tenant context
import { db } from "@healthai/database";
const patients = await db.patient.findMany();

// ❌ WRONG - Missing tenantId filter
const { db } = await getTenantContext(tenantId);
const patients = await db.patient.findMany();
```

### 5.2 Tenant Filtering Rules

1. **Always filter by tenantId** in where clauses
2. **Always include tenantId** when creating records
3. **Always verify tenantId** before updates/deletes
4. **Never trust client-provided tenantId** - use session

```typescript
// ✅ CORRECT - Filter by tenantId
const patient = await db.patient.findFirst({
  where: { id, tenantId },
});

// ❌ WRONG - No tenantId filter
const patient = await db.patient.findFirst({
  where: { id },
});

// ✅ CORRECT - Include tenantId on create
const patient = await db.patient.create({
  data: {
    tenantId,
    ...data,
  },
});

// ❌ WRONG - Missing tenantId
const patient = await db.patient.create({
  data: { ...data },
});
```

### 5.3 Tenant Isolation Verification

Run these commands to verify tenant isolation:

```bash
# Check for database operations in API routes (should be empty)
grep -r "db\." apps/tenant/app/api/
grep -r "prisma\." apps/tenant/app/api/
grep -r "getTenantContext" apps/tenant/app/api/

# Check for getTenantContext in services (should have results)
grep -r "getTenantContext" apps/tenant/lib/services/

# Check for tenantId filtering in services (should have results)
grep -r "where.*tenantId" apps/tenant/lib/services/
```

---

## 6. Service Implementation Guide

### 6.1 Creating a New Service

**Step 1**: Create service file

```bash
# Create file
touch apps/tenant/lib/services/tenant-{entity}-service.ts
```

**Step 2**: Define types

```typescript
export interface Create{Entity}Input {
  // Required fields for creation
}

export interface Update{Entity}Input {
  // Optional fields for update
}

export interface {Entity}Filters {
  search?: string
  page?: number
  pageSize?: number
  // Entity-specific filters
}
```

**Step 3**: Implement CRUD operations

```typescript
export class Tenant{Entity}Service {
  static async create(tenantId: string, data: Create{Entity}Input) {
    const { db } = await getTenantContext(tenantId)
    return db.{entity}.create({ data: { tenantId, ...data } })
  }

  static async findById(tenantId: string, id: string) {
    const { db } = await getTenantContext(tenantId)
    return db.{entity}.findFirst({ where: { id, tenantId } })
  }

  static async findMany(tenantId: string, filters: {Entity}Filters = {}) {
    const { db } = await getTenantContext(tenantId)
    const where: any = { tenantId }
    // Apply filters
    return db.{entity}.findMany({ where })
  }

  static async update(tenantId: string, id: string, data: Update{Entity}Input) {
    const { db } = await getTenantContext(tenantId)
    const existing = await db.{entity}.findFirst({ where: { id, tenantId } })
    if (!existing) return null
    return db.{entity}.update({ where: { id }, data })
  }

  static async delete(tenantId: string, id: string) {
    const { db } = await getTenantContext(tenantId)
    const existing = await db.{entity}.findFirst({ where: { id, tenantId } })
    if (!existing) return false
    await db.{entity}.delete({ where: { id } })
    return true
  }
}
```

**Step 4**: Add business logic methods

```typescript
static async customBusinessLogic(tenantId: string, params: any) {
  const { db } = await getTenantContext(tenantId)
  // Implement business logic
}
```

### 6.2 Service Testing

Create tests for all service methods:

```typescript
// apps/tenant/lib/services/__tests__/tenant-{entity}-service.test.ts

describe('Tenant{Entity}Service', () => {
  it('should create entity with tenantId', async () => {
    const entity = await Tenant{Entity}Service.create(tenantId, data)
    expect(entity.tenantId).toBe(tenantId)
  })

  it('should filter by tenantId when finding', async () => {
    const entities = await Tenant{Entity}Service.findMany(tenantId)
    entities.forEach(e => expect(e.tenantId).toBe(tenantId))
  })

  it('should not find entity from different tenant', async () => {
    const entity = await Tenant{Entity}Service.findById(otherTenantId, id)
    expect(entity).toBeNull()
  })
})
```

---

## 7. API Route Implementation Guide

### 7.1 Refactoring Existing API Route

**Step 1**: Identify database operations

```bash
# Find database operations in route
grep -n "db\." apps/tenant/app/api/{route}/route.ts
grep -n "prisma\." apps/tenant/app/api/{route}/route.ts
```

**Step 2**: Create or identify service

- Check if service exists: `apps/tenant/lib/services/tenant-{entity}-service.ts`
- If not, create service following Section 6.1

**Step 3**: Replace database operations with service calls

```typescript
// BEFORE
const { db } = await getTenantContext(tenantId);
const patients = await db.patient.findMany({
  where: { tenantId },
});

// AFTER
const { patients } = await TenantPatientService.findMany(tenantId);
```

**Step 4**: Remove database imports

```typescript
// BEFORE
import { getTenantContext } from "@healthai/database";
import { getDbClient } from "@/lib/db-client";

// AFTER
import { TenantPatientService } from "@/lib/services/tenant-patient-service";
```

**Step 5**: Verify no database operations remain

```bash
# Should return no results
grep "db\." apps/tenant/app/api/{route}/route.ts
grep "prisma\." apps/tenant/app/api/{route}/route.ts
grep "getTenantContext" apps/tenant/app/api/{route}/route.ts
```

---

## 8. Examples

### 8.1 Complete Example: Patient Management

#### Service Implementation

```typescript
// apps/tenant/lib/services/tenant-patient-service.ts

import { getTenantContext } from "@healthai/database";

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  dateOfBirth: Date;
  gender: string;
}

export interface PatientFilters {
  search?: string;
  page?: number;
  pageSize?: number;
}

export class TenantPatientService {
  static async create(tenantId: string, data: CreatePatientInput) {
    const { db } = await getTenantContext(tenantId);

    // Generate MRN
    const count = await db.patient.count({ where: { tenantId } });
    const mrn = `MRN-${new Date().getFullYear()}-${String(count + 1).padStart(6, "0")}`;

    return db.patient.create({
      data: {
        tenantId,
        mrn,
        ...data,
      },
    });
  }

  static async findMany(tenantId: string, filters: PatientFilters = {}) {
    const { db } = await getTenantContext(tenantId);

    const where: any = { tenantId };

    if (filters.search) {
      where.OR = [
        { firstName: { contains: filters.search, mode: "insensitive" } },
        { lastName: { contains: filters.search, mode: "insensitive" } },
        { mrn: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    const [patients, total] = await Promise.all([
      db.patient.findMany({ where }),
      db.patient.count({ where }),
    ]);

    return { patients, total };
  }
}
```

#### API Route Implementation

```typescript
// apps/tenant/app/api/patients/route.ts

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { TenantPatientService } from "@/lib/services/tenant-patient-service";
import { createPatientSchema } from "@/lib/validations/patient";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;

    const result = await TenantPatientService.findMany(session.user.tenantId, {
      search,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createPatientSchema.parse(body);

    const patient = await TenantPatientService.create(
      session.user.tenantId,
      validatedData,
    );

    return NextResponse.json(patient, { status: 201 });
  } catch (error) {
    console.error("[API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

---

## 9. Enforcement

### 9.1 Pre-Commit Hooks

Add to `.husky/pre-commit`:

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Check for database operations in API routes
if grep -r "db\." apps/tenant/app/api/ 2>/dev/null; then
  echo "❌ ERROR: Direct database operations found in API routes"
  echo "Please move database operations to service layer"
  exit 1
fi

if grep -r "prisma\." apps/tenant/app/api/ 2>/dev/null; then
  echo "❌ ERROR: Direct Prisma operations found in API routes"
  echo "Please move database operations to service layer"
  exit 1
fi

if grep -r "getTenantContext" apps/tenant/app/api/ 2>/dev/null; then
  echo "❌ ERROR: getTenantContext found in API routes"
  echo "Please use service layer instead"
  exit 1
fi

echo "✅ Service layer compliance verified"
```

### 9.2 CI/CD Pipeline

Add to `.github/workflows/tenant-portal-checks.yml`:

```yaml
name: Tenant Portal Checks

on:
  pull_request:
    paths:
      - "apps/tenant/**"

jobs:
  service-layer-compliance:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Check for database operations in API routes
        run: |
          if grep -r "db\." apps/tenant/app/api/; then
            echo "❌ Direct database operations found in API routes"
            exit 1
          fi

          if grep -r "prisma\." apps/tenant/app/api/; then
            echo "❌ Direct Prisma operations found in API routes"
            exit 1
          fi

          if grep -r "getTenantContext" apps/tenant/app/api/; then
            echo "❌ getTenantContext found in API routes"
            exit 1
          fi

          echo "✅ Service layer compliance verified"
```

### 9.3 Code Review Checklist

Add to `.github/PULL_REQUEST_TEMPLATE.md`:

```markdown
## Service Layer Compliance

- [ ] No database operations in API routes (`db.`, `prisma.`)
- [ ] No `getTenantContext` in API routes
- [ ] All database operations in service layer
- [ ] All services use `getTenantContext`
- [ ] All services filter by `tenantId`
- [ ] Service methods are tested
```

---

## 10. Migration Guide

### 10.1 Migration Checklist

For each API route with database operations:

1. [ ] Identify all database operations in the route
2. [ ] Check if service exists for this entity
3. [ ] If no service, create service following Section 6.1
4. [ ] If service exists, add missing methods
5. [ ] Replace database operations with service calls
6. [ ] Remove database imports
7. [ ] Test the refactored route
8. [ ] Verify no database operations remain

### 10.2 Priority Order

Migrate routes in this order:

1. **Critical**: Core features (patients, appointments, staff)
2. **High**: Clinical features (laboratory, pharmacy, medical records)
3. **Medium**: Supporting features (referrals, messages, reminders)
4. **Low**: Specialized features (telehealth, SDOH, insurance)

### 10.3 Migration Script

Use this script to identify routes needing migration:

```bash
#!/bin/bash

echo "=== API Routes with Database Operations ==="
echo ""

for file in $(find apps/tenant/app/api -name "*.ts"); do
  if grep -q "db\." "$file" || grep -q "prisma\." "$file" || grep -q "getTenantContext" "$file"; then
    echo "❌ $file"
  fi
done

echo ""
echo "=== API Routes Using Services ==="
echo ""

for file in $(find apps/tenant/app/api -name "*.ts"); do
  if grep -q "from.*services.*tenant-" "$file"; then
    echo "✅ $file"
  fi
done
```

---

## 11. FAQ

### Q: Why can't API routes access the database directly?

**A**: Separation of concerns. API routes should handle HTTP, services should handle business logic. This makes code more testable, reusable, and maintainable.

### Q: What if I need to do a simple database query?

**A**: Even simple queries should go through services. This ensures tenant isolation and makes the code consistent.

### Q: Can I use `getTenantContext` in API routes?

**A**: No. `getTenantContext` should only be used in services. API routes should call service methods.

### Q: What about debug/test routes?

**A**: Debug routes can be excluded from enforcement, but production routes must follow the pattern.

### Q: How do I handle transactions?

**A**: Transactions should be implemented in services, not API routes.

```typescript
// Service method with transaction
static async complexOperation(tenantId: string, data: any) {
  const { db } = await getTenantContext(tenantId)

  return db.$transaction(async (tx) => {
    const step1 = await tx.entity1.create({ data: { tenantId, ...data } })
    const step2 = await tx.entity2.create({ data: { tenantId, entity1Id: step1.id } })
    return { step1, step2 }
  })
}
```

### Q: What if a service method doesn't exist?

**A**: Add it to the service. Services should provide all methods needed by API routes.

### Q: Can services call other services?

**A**: Yes, services can call other services. This is encouraged for code reuse.

```typescript
static async createAppointmentWithNotification(tenantId: string, data: any) {
  // Create appointment
  const appointment = await TenantAppointmentService.create(tenantId, data)

  // Send notification
  await TenantNotificationService.sendAppointmentConfirmation(tenantId, appointment.id)

  return appointment
}
```

---

## 12. Resources

### 12.1 Documentation

- [Service Template](../../documentation/templates/service-template.ts)
- [API Template](../../documentation/templates/api-template.ts)
- [Database Template](../../documentation/templates/database-template.ts)

### 12.2 Examples

- [TenantPatientService](../../apps/tenant/lib/services/tenant-patient-service.ts)
- [TenantAppointmentService](../../apps/tenant/lib/services/tenant-appointment-service.ts)
- [TenantLaboratoryService](../../apps/tenant/lib/services/tenant-laboratory-service.ts)

### 12.3 Verification

- [Service Layer Compliance Verification](./SERVICE-LAYER-COMPLIANCE-VERIFICATION.md)
- [API Routes Audit](./api-routes-audit.md)
- [Service Audit](./service-audit.md)

---

## 13. Conclusion

The service layer architecture is **mandatory** for all tenant portal code. It ensures:

- ✅ Proper separation of concerns
- ✅ Tenant isolation and security
- ✅ Code reusability and testability
- ✅ Consistent patterns across the codebase
- ✅ Easier maintenance and debugging

**Remember**:

- API routes handle HTTP
- Services handle business logic and database operations
- Always use `getTenantContext` in services
- Always filter by `tenantId`

---

**Last Updated**: January 31, 2026  
**Maintained By**: Tenant Portal Team  
**Questions**: Contact tech lead or refer to this document
