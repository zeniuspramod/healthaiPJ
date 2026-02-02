# Scaffold Review Checkpoint

**Purpose:** Validate generated code structure before implementation

**When:** After AI generates backend and frontend scaffolds, before implementation

**Time Required:** 15-20 minutes

---

## Review Checklist

### 1. File Structure ✅

- [ ] **Backend files created**
  - Service: `packages/services/src/dental/{domain}/{domain}.service.ts`
  - Types: `packages/services/src/dental/{domain}/{domain}.types.ts`
  - Validation: `packages/services/src/dental/{domain}/{domain}.validation.ts`
  - Tests: `packages/services/src/dental/{domain}/__tests__/{domain}.service.test.ts`
  - Index: `packages/services/src/dental/{domain}/index.ts`

- [ ] **Frontend files created**
  - API Route: `apps/dental/app/api/v1/{resource}/route.ts`
  - Component: `apps/dental/components/{domain}/{component-name}.tsx`
  - Types: `apps/dental/lib/types/{domain}.ts` (if needed)
  - Tests: `apps/dental/components/{domain}/__tests__/{component-name}.test.tsx`

- [ ] **File naming conventions**
  - kebab-case for files
  - PascalCase for components
  - camelCase for functions

**Example Structure:**

```
packages/services/src/dental/patient/
├── dental-patient.service.ts
├── dental-patient.types.ts
├── dental-patient.validation.ts
├── index.ts
└── __tests__/
    └── dental-patient.service.test.ts

apps/dental/
├── app/api/v1/patients/
│   └── route.ts
└── components/patients/
    ├── patient-list.tsx
    ├── patient-form.tsx
    └── __tests__/
        ├── patient-list.test.tsx
        └── patient-form.test.tsx
```

---

### 2. Import Statements ✅

- [ ] **Correct import order**
  1. External dependencies (React, Next.js)
  2. Shared packages (@healthai/\*)
  3. Core services
  4. Dental services
  5. Types
  6. Validation schemas
  7. Utilities
  8. Relative imports

- [ ] **No forbidden imports**
  - ❌ No imports from `hospital/`
  - ❌ No imports from `diagnostic/`
  - ❌ No wrong database context
  - ✅ Only imports from `core/` and `dental/`

- [ ] **Proper package imports**
  - `@healthai/ui` for components
  - `@healthai/database` for database
  - `@healthai/services/dental/*` for services

**Example:**

```typescript
// ✅ Correct imports
import { useState } from "react";
import { Button, Card } from "@healthai/ui";
import { getDentalTenantContext } from "@healthai/database";
import { DentalPatientService } from "@healthai/services/dental/patient";
import type { IDentalPatient } from "./dental-patient.types";

// ❌ Forbidden imports
import { HospitalService } from "@healthai/services/hospital/patient";
import { getTenantContext } from "@healthai/database";
```

---

### 3. Type Definitions ✅

- [ ] **Interfaces defined**
  - PascalCase with 'I' prefix
  - All required fields marked
  - Optional fields marked with `?`
  - Proper TypeScript types (no `any`)

- [ ] **Type exports**
  - All types exported from types file
  - Imported where needed
  - No duplicate type definitions

- [ ] **Zod schemas match types**
  - Schema validation rules comprehensive
  - Type inference from schema
  - Runtime validation enabled

**Example:**

```typescript
// ✅ Good type definition
export interface IDentalPatient {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  phone: string;
  email?: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

// ✅ Matching Zod schema
export const CreatePatientSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  dateOfBirth: z.date().max(new Date()),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),
  email: z.string().email().optional(),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
});

export type ICreatePatientInput = z.infer<typeof CreatePatientSchema>;
```

---

### 4. Service Layer ✅

- [ ] **Service class structure**
  - Extends core service if applicable
  - Static methods for operations
  - Private helper methods
  - Proper error handling

- [ ] **Database context usage**
  - Uses `getDentalTenantContext()` only
  - Tenant isolation enforced
  - Transactions for multi-step operations

- [ ] **Business logic separation**
  - No database access in API routes
  - All logic in service layer
  - Validation before database operations

**Example:**

```typescript
// ✅ Good service structure
export class DentalPatientService {
  static async findMany(
    tenantId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: IDentalPatient[]; pagination: IPagination }> {
    // 1. Get dental context
    const { db } = await getDentalTenantContext(tenantId);

    // 2. Query with tenant isolation
    const [data, total] = await Promise.all([
      db.patient.findMany({
        where: { tenantId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      db.patient.count({ where: { tenantId } }),
    ]);

    // 3. Return with pagination
    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
```

---

### 5. API Routes ✅

- [ ] **Route structure**
  - Proper HTTP method handlers (GET, POST, PUT, DELETE)
  - Authentication check first
  - Validation before service call
  - Proper error handling

- [ ] **Request handling**
  - Query parameters parsed
  - Request body validated
  - User context extracted

- [ ] **Response format**
  - Consistent JSON structure
  - Proper status codes
  - Error responses formatted

**Example:**

```typescript
// ✅ Good API route
export async function GET(req: NextRequest) {
  try {
    // 1. Authentication
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Parse query parameters
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    // 3. Call service
    const result = await DentalPatientService.findMany(
      user.tenantId,
      page,
      limit,
    );

    // 4. Return response
    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] Error fetching patients:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

---

### 6. React Components ✅

- [ ] **Component structure**
  - 'use client' directive if needed
  - Props interface defined
  - State management with SWR (not useEffect)
  - Event handlers defined
  - Proper JSX structure

- [ ] **UI components used**
  - Uses `@healthai/ui` components
  - Consistent styling
  - Responsive design
  - Accessibility attributes

- [ ] **Data fetching with SWR**
  - SWR hook for API calls
  - Loading states handled
  - Error states handled
  - Optimistic updates with mutate()

**Example:**

```typescript
// ✅ Good component structure
'use client';

import { useMemo } from 'react';
import useSWR from 'swr';
import { Card, Table, Pagination } from '@healthai/ui';

interface IPatientListProps {
  tenantId: string;
}

export function PatientList({ tenantId }: IPatientListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetcher function
  const fetcher = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch');
    return response.json();
  };

  // Build API URL (memoized)
  const apiUrl = useMemo(() => {
    const params = new URLSearchParams({
      page: currentPage.toString(),
      limit: pageSize.toString()
    });
    return `/api/v1/patients?${params}`;
  }, [currentPage, pageSize]);

  // SWR hook
  const { data, error, isLoading, mutate } = useSWR(apiUrl, fetcher, {
    revalidateOnFocus: true,
    dedupingInterval: 5000
  });

  const patients = data?.data ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Card>
      <Table>
        {/* Table content */}
      </Table>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        total={total}
        itemName="patients"
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
      />
    </Card>
  );
}
```

---

### 7. Test Structure ✅

- [ ] **Test files created**
  - Service tests
  - Component tests
  - Integration tests (if needed)

- [ ] **Test coverage**
  - Happy path tested
  - Error cases tested
  - Edge cases tested
  - Tenant isolation tested

- [ ] **Test structure**
  - Descriptive test names
  - Arrange-Act-Assert pattern
  - Proper mocking
  - Cleanup after tests

**Example:**

```typescript
// ✅ Good test structure
describe("DentalPatientService", () => {
  describe("findMany", () => {
    it("should return patients for tenant", async () => {
      // Arrange
      const tenantId = "tenant-123";

      // Act
      const result = await DentalPatientService.findMany(tenantId);

      // Assert
      expect(result.data).toBeDefined();
      expect(result.pagination).toBeDefined();
    });

    it("should enforce tenant isolation", async () => {
      // Arrange
      const tenant1 = "tenant-1";
      const tenant2 = "tenant-2";

      // Act
      const result1 = await DentalPatientService.findMany(tenant1);
      const result2 = await DentalPatientService.findMany(tenant2);

      // Assert
      expect(result1.data).not.toEqual(result2.data);
    });
  });
});
```

---

## Common Issues to Check

### Issue 1: Missing Tenant Isolation

```typescript
// ❌ Bad: No tenant filtering
const patients = await db.patient.findMany();

// ✅ Good: Tenant filtered
const patients = await db.patient.findMany({
  where: { tenantId },
});
```

### Issue 2: Wrong Database Context

```typescript
// ❌ Bad: Wrong context
const { db } = await getTenantContext(tenantId);

// ✅ Good: Dental context
const { db } = await getDentalTenantContext(tenantId);
```

### Issue 3: Direct Database Access in API Route

```typescript
// ❌ Bad: Database in API route
export async function GET(req: NextRequest) {
  const { db } = await getDentalTenantContext(tenantId);
  const patients = await db.patient.findMany();
  return NextResponse.json(patients);
}

// ✅ Good: Service layer
export async function GET(req: NextRequest) {
  const patients = await DentalPatientService.findMany(tenantId);
  return NextResponse.json(patients);
}
```

### Issue 4: Using useEffect Instead of SWR

```typescript
// ❌ Bad: useEffect for data fetching
useEffect(() => {
  loadData();
}, [dependencies]);

// ✅ Good: SWR
const { data, error, isLoading } = useSWR(apiUrl, fetcher);
```

---

## Approval Criteria

**Scaffold is approved when:**

1. ✅ All files created in correct locations
2. ✅ No forbidden imports
3. ✅ Types properly defined
4. ✅ Service layer follows patterns
5. ✅ API routes structured correctly
6. ✅ Components use SWR for data fetching
7. ✅ Tests structured properly
8. ✅ Tenant isolation enforced
9. ✅ No cross-domain contamination

**If issues found:**

- Document issues clearly
- Request scaffold regeneration
- Re-review after changes

---

## Feedback Template

```markdown
## Scaffold Review Feedback

**Feature:** [Feature Name]
**Reviewer:** [Your Name]
**Date:** [Date]

### Approved ✅ / Needs Revision ❌

### Issues Found:

#### File Structure

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

#### Imports

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

#### Types

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

#### Service Layer

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

#### API Routes

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

#### Components

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

#### Tests

- [ ] Issue: [Description]
  - File: [Path]
  - Fix: [Suggestion]

### Approval:

- [ ] Approved - proceed with implementation
- [ ] Approved with minor changes
- [ ] Needs revision
```

---

## Next Steps

**If Approved:**

1. AI implements business logic
2. AI implements UI
3. AI runs automated tests
4. Proceed to Functional Testing Checkpoint

**If Needs Revision:**

1. AI regenerates scaffold
2. Re-submit for review
3. Repeat until approved

---

## Tips for Effective Review

1. **Check file locations first**
   - Correct folder structure
   - Proper naming conventions

2. **Verify imports carefully**
   - No cross-domain imports
   - Correct database context
   - Proper package usage

3. **Review type definitions**
   - No `any` types
   - Proper interfaces
   - Zod schemas match

4. **Validate service layer**
   - Tenant isolation enforced
   - Business logic separated
   - Error handling present

5. **Check component patterns**
   - SWR for data fetching
   - Shared UI components used
   - Pagination standards followed

---

## Resources

- Conventions: `.kiro/steering/conventions.md`
- Dental Isolation: `.kiro/steering/dental-isolation.md`
- UI Patterns: `.kiro/steering/dental-ui-patterns.md`

---

**Remember:** This checkpoint prevents architectural issues. Review structure carefully!
