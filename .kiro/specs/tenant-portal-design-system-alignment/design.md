# Tenant Portal Design System Alignment - Design Document

## 1. Design Overview

### 1.1 Purpose

This design document outlines the technical approach for aligning the tenant portal's design system and code structure with the diagnostic center portal, ensuring visual consistency, code maintainability, and adherence to established templates.

### 1.2 Design Principles

1. **Consistency First**: All changes must match diagnostic center patterns exactly
2. **Template Compliance**: All code must follow established templates from `documentation/templates/`
3. **Shared Components**: Use `@healthai/ui` package for all UI components
4. **No Duplication**: Remove duplicate code and consolidate patterns
5. **Clean Code**: Remove unused imports, console.logs, and any types
6. **Tenant Isolation**: Always use `getTenantContext` for database operations

### 1.3 Scope

- **In Scope**:
  - Visual design alignment (colors, typography, spacing)
  - Shared pagination component implementation
  - Page layout standardization
  - Code template compliance
  - Code cleanup and quality improvements
  - Package usage standardization
- **Out of Scope**:
  - Business logic changes
  - API contract modifications
  - Database schema changes
  - New feature development
  - Diagnostic center or super-admin portal modifications

## 2. Architecture Design

### 2.1 Design System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Shared Design System                      │
│                    (@healthai/ui package)                    │
├─────────────────────────────────────────────────────────────┤
│  • Color Variables (CSS Custom Properties)                   │
│  • Typography (Inter font, consistent sizes)                 │
│  • Spacing (Tailwind utilities)                              │
│  • Components (Button, Card, Input, Table, Pagination)       │
│  • Icons (lucide-react)                                      │
└─────────────────────────────────────────────────────────────┘
                            ↓
        ┌───────────────────┴───────────────────┐
        ↓                                       ↓
┌──────────────────┐                  ┌──────────────────┐
│ Diagnostic Center│                  │  Tenant Portal   │
│     Portal       │                  │                  │
├──────────────────┤                  ├──────────────────┤
│ • globals.css    │ ←─ ALIGNED ─→    │ • globals.css    │
│ • layout.tsx     │                  │ • layout.tsx     │
│ • pages/*.tsx    │                  │ • pages/*.tsx    │
│ • components/*   │                  │ • components/*   │
└──────────────────┘                  └──────────────────┘
```

### 2.2 Service Layer Architecture (CRITICAL - Same Pattern)

**Both portals MUST follow this exact pattern**:

```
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
│  • Database Operations (using getTenantContext)    │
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

**Example Flow**:

```
User Request
    ↓
API Route (apps/tenant/app/api/patients/route.ts)
    • Authenticate user
    • Validate request
    • Extract tenantId
    ↓
Service (apps/tenant/lib/services/patient-service.ts)
    • Get database context with tenantId
    • Execute database queries
    • Apply business logic
    ↓
Database (Prisma with tenant isolation)
    • Execute query with tenantId filter
    • Return results
    ↓
Service
    • Transform data if needed
    • Return to API route
    ↓
API Route
    • Format response
    • Return to user
```

### 2.3 Code Template Architecture

```
documentation/templates/
├── component-template.tsx      → All React components
├── database-template.ts        → All database operations
├── service-template.ts         → All service classes
├── types-template.ts           → All TypeScript types
├── validation-template.ts      → All Zod schemas
└── integration-template.ts     → All third-party integrations
                ↓
        Applied to all files in:
                ↓
apps/tenant/
├── app/                        → Page components
├── components/                 → React components
├── lib/
│   ├── services/              → Service classes
│   ├── types/                 → Type definitions
│   ├── validations/           → Zod schemas
│   └── integrations/          → Third-party integrations
└── api/                       → API routes (use services)
```

## 3. Component Design

### 3.1 Global Styles (globals.css)

**Current State**: Tenant portal has identical CSS variables but different z-index for popper
**Target State**: Exact match with diagnostic center

**Changes Required**:

```css
/* Change from: */
[data-radix-popper-content-wrapper] {
  z-index: 100000 !important;
}

/* To: */
[data-radix-popper-content-wrapper] {
  z-index: 9999 !important;
}
```

**Rationale**: Maintain consistent z-index layering across portals

### 3.2 Root Layout (layout.tsx)

**Current State**: Tenant portal uses different Toaster position and missing ErrorBoundary
**Target State**: Match diagnostic center structure

**Changes Required**:

```tsx
// Add ErrorBoundary wrapper
import { ErrorBoundary } from "@/components/error-boundary"

// Change Toaster position from "top-right" to "bottom-right"
<Toaster position="bottom-right" richColors />

// Add both Toaster components
<Toaster />
<SonnerToaster position="bottom-right" richColors />
```

**Rationale**: Consistent error handling and notification positioning

### 3.3 Pagination Component Integration

**Current State**: Tenant portal uses custom pagination or no pagination
**Target State**: Use shared Pagination component from `@healthai/ui`

**Implementation Pattern**:

```tsx
import { Pagination } from "@healthai/ui"

// State management
const [currentPage, setCurrentPage] = useState(1)
const [pageSize, setPageSize] = useState(10)
const [total, setTotal] = useState(0)

// Calculate total pages
const totalPages = Math.ceil(total / pageSize)

// Render pagination
<Pagination
  currentPage={currentPage}
  totalPages={Math.max(1, totalPages)}
  pageSize={pageSize}
  pageSizeOptions={[10, 25, 50, 100]}
  total={total}
  itemName="items"
  onPageChange={(page) => setCurrentPage(page)}
  onPageSizeChange={(newPageSize) => {
    setPageSize(newPageSize)
    setCurrentPage(1) // Reset to first page
  }}
  isLoading={loading}
/>
```

**Pages Requiring Pagination**:

1. `/dashboard/patients` - Patient list
2. `/dashboard/staff` - Staff list
3. `/dashboard/appointments` - Appointment list
4. `/dashboard/laboratory` - Lab orders list
5. `/dashboard/pharmacy` - Pharmacy orders list
6. `/dashboard/inpatient` - Inpatient admissions list
7. `/dashboard/outpatient` - Outpatient visits list
8. `/dashboard/billing` - Billing records list
9. `/dashboard/referrals` - Referrals list
10. `/dashboard/communications` - Messages list
11. `/dashboard/records` - Medical records list
12. `/dashboard/treatment-plans` - Treatment plans list

### 3.4 Page Layout Standardization

**Standard Page Structure**:

```tsx
export default function [Feature]Page() {
  // State management
  const [search, setSearch] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState([])

  // Fetch data with debounce
  useEffect(() => {
    const timeout = setTimeout(fetchData, 500)
    return () => clearTimeout(timeout)
  }, [search, currentPage, pageSize])

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">[Feature Title]</h1>
          <p className="text-muted-foreground">[Feature Description]</p>
        </div>
        <Button>
          <[Icon] className="mr-2 h-4 w-4" />
          [Action Label]
        </Button>
      </div>

      {/* Content Card */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-4 space-y-0">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-8 max-w-sm"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
            />
          </div>
        </CardHeader>
        <CardContent>
          {/* Table */}
          <div className="rounded-md border">
            <table className="w-full caption-bottom text-sm">
              {/* Table content */}
            </table>
          </div>

          {/* Pagination */}
          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            pageSize={pageSize}
            pageSizeOptions={[10, 25, 50, 100]}
            total={total}
            itemName="items"
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            isLoading={loading}
          />
        </CardContent>
      </Card>
    </div>
  )
}
```

## 4. Code Template Compliance Design

### 4.1 Component Template Compliance

**8-Section Structure**:

1. **Type Definitions** - All interfaces and types at the top
2. **Component Definition** - Component function with props
3. **State Management** - useState hooks
4. **Side Effects** - useEffect hooks
5. **Event Handlers** - Handler functions
6. **Helper Functions** - Private utility functions
7. **Render Logic** - JSX return statement
8. **Export** - Default export

**Example Refactoring**:

```tsx
// BEFORE (Non-compliant)
export default function PatientList() {
  const [data, setData] = useState([]);
  const handleClick = () => {
    /* ... */
  };
  return <div>...</div>;
}

// AFTER (Template-compliant)
("use client");

import { useState, useEffect } from "react";
import { Button, Card, Input } from "@healthai/ui";
import { Search, UserPlus } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface PatientListProps {
  // Props if needed
}

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  // ... other fields
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

export function PatientList({}: PatientListProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  useEffect(() => {
    fetchPatients();
  }, []);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  const handleSearch = (query: string) => {
    // Implementation
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  const fetchPatients = async () => {
    // Implementation
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return <Card>{/* Component JSX */}</Card>;
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default PatientList;
```

### 4.2 Database Template Compliance

**Key Requirements**:

- Always use `getTenantContext(tenantId)`
- Always filter by `tenantId` in where clauses
- Use transactions for multi-step operations
- Use ONLY schema fields (no invented fields)

**Example Refactoring**:

```ts
// BEFORE (Non-compliant)
import { db } from "@healthai/database";

async function getPatients() {
  return db.patient.findMany(); // ❌ No tenant isolation
}

// AFTER (Template-compliant)
import { getTenantContext } from "@healthai/database";
import type { PatientFromSchema } from "./schema-types";

async function getPatients(
  tenantId: string,
  filters: PatientFilters = {},
): Promise<PatientFromSchema[]> {
  const { db } = await getTenantContext(tenantId);

  const where: any = {
    tenantId, // ✅ Always filter by tenantId
  };

  if (filters.search) {
    where.OR = [
      { firstName: { contains: filters.search, mode: "insensitive" } },
      { lastName: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  return db.patient.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
}
```

### 4.3 Service Template Compliance

**Key Requirements**:

- Static class methods
- CRUD operations (create, findById, findMany, update, delete)
- Business logic methods
- Use types from schema-types.ts
- No database operations in API routes

**Example Structure**:

```ts
import { getTenantContext } from "@healthai/database";
import type { PatientFromSchema } from "./schema-types";

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  dateOfBirth: Date;
  gender: string;
}

export class PatientService {
  static async create(
    tenantId: string,
    data: CreatePatientInput,
  ): Promise<PatientFromSchema> {
    const { db } = await getTenantContext(tenantId);

    return db.patient.create({
      data: {
        tenantId,
        ...data,
      },
    });
  }

  static async findMany(
    tenantId: string,
    filters: PatientFilters = {},
  ): Promise<PatientFromSchema[]> {
    // Implementation
  }

  // ... other CRUD methods
}
```

### 4.4 Validation Template Compliance

**Key Requirements**:

- Use Zod for all validation
- Define field-level schemas (reusable)
- Create, Update, and Filter schemas
- Clear error messages
- Match Prisma schema types

**Example Structure**:

```ts
import { z } from "zod";

// Field-level schemas
export const PhoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number");

export const EmailSchema = z
  .string()
  .email("Invalid email address")
  .toLowerCase();

// Create schema
export const CreatePatientSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: PhoneSchema,
  email: EmailSchema.optional(),
  dateOfBirth: z.string().datetime(),
  gender: z.enum(["male", "female", "other"]),
});

export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;

// Update schema (all fields optional)
export const UpdatePatientSchema = CreatePatientSchema.partial();

// Filter schema
export const PatientFiltersSchema = z.object({
  search: z.string().optional(),
  page: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional(),
  pageSize: z
    .string()
    .transform((val) => parseInt(val, 10))
    .optional(),
});
```

## 5. Package Usage Standardization

### 5.1 UI Components

**Rule**: Import ALL UI components from `@healthai/ui`

**Audit and Fix**:

```tsx
// ❌ WRONG - Custom imports
import { Button } from "./components/ui/button";
import Button from "./Button";

// ✅ CORRECT - Shared package
import { Button, Card, Input, Badge, Table } from "@healthai/ui";
```

**Components to Import from @healthai/ui**:

- Button, Card, Input, Label, Badge
- Table, TableHeader, TableBody, TableRow, TableCell, TableHead
- Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
- Select, SelectTrigger, SelectValue, SelectContent, SelectItem
- Tabs, TabsList, TabsTrigger, TabsContent
- Alert, AlertDescription
- Avatar, AvatarFallback
- Pagination (NEW - must be added to all list pages)

### 5.2 Icons

**Rule**: Import ALL icons from `lucide-react`

**Standard Icons**:

- Search - Search functionality
- Filter - Filter buttons
- UserPlus - Add user/patient/staff
- Edit - Edit actions
- Trash - Delete actions
- MoreVertical - Dropdown menus
- Phone, MapPin, Calendar - Contact info
- Loader2 - Loading spinners
- CheckCircle, XCircle - Success/error states

### 5.3 Third-Party Integrations

**Rule**: Import integrations from `@healthai/integrations` ONLY

**Example**:

```ts
// ❌ WRONG - Direct import
import twilio from "twilio";

// ✅ CORRECT - Shared package
import { TwilioProvider } from "@healthai/integrations";
```

## 6. Code Cleanup Strategy

### 6.1 Unused Code Removal

**Audit Process**:

1. Search for unused imports using ESLint
2. Search for unused components
3. Search for unused functions
4. Search for commented-out code blocks
5. Remove or document as TODO

**Example Cleanup**:

```tsx
// BEFORE
import { Button } from "@healthai/ui";
import { Card } from "@healthai/ui"; // ❌ Unused
import { useState, useEffect } from "react"; // ❌ useEffect unused
// import { OldComponent } from './old'  // ❌ Commented code

export function MyComponent() {
  const [data, setData] = useState([]);
  // const oldFunction = () => {}  // ❌ Commented code
  console.log("Debug"); // ❌ Console.log

  return <Button>Click</Button>;
}

// AFTER
import { Button } from "@healthai/ui";
import { useState } from "react";

export function MyComponent() {
  const [data, setData] = useState([]);

  return <Button>Click</Button>;
}
```

### 6.2 Type Safety Improvements

**Remove `any` Types**:

```tsx
// BEFORE
const handleData = (data: any) => {
  // ❌ any type
  // @ts-ignore  // ❌ TypeScript ignore
  data.someField = "value";
};

// AFTER
interface DataType {
  someField: string;
}

const handleData = (data: DataType) => {
  // ✅ Proper type
  data.someField = "value";
};
```

### 6.3 Error Handling Improvements

**Add Proper Error Handling**:

```tsx
// BEFORE
const fetchData = async () => {
  const res = await fetch("/api/data");
  const data = await res.json();
  setData(data);
};

// AFTER
const fetchData = async () => {
  try {
    setLoading(true);
    setError(null);

    const res = await fetch("/api/data");
    if (!res.ok) {
      throw new Error("Failed to fetch data");
    }

    const data = await res.json();
    setData(data);
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "An error occurred";
    setError(errorMessage);
    console.error("Fetch error:", err);
  } finally {
    setLoading(false);
  }
};
```

### 6.4 TypeScript Error Resolution

**Process**:

1. Run `tsc --noEmit` to identify all type errors
2. Fix each error systematically
3. Verify no new errors introduced

**Common TypeScript Errors to Fix**:

**1. Implicit Any Types**:

```tsx
// BEFORE - Error: Parameter 'data' implicitly has an 'any' type
const handleData = (data) => {
  return data.value;
};

// AFTER
interface DataType {
  value: string;
}

const handleData = (data: DataType): string => {
  return data.value;
};
```

**2. Missing Return Types**:

```tsx
// BEFORE - Warning: Missing return type
async function fetchPatients() {
  const res = await fetch("/api/patients");
  return res.json();
}

// AFTER
interface Patient {
  id: string;
  name: string;
}

async function fetchPatients(): Promise<Patient[]> {
  const res = await fetch("/api/patients");
  return res.json();
}
```

**3. Null/Undefined Handling**:

```tsx
// BEFORE - Error: Object is possibly 'null'
const name = patient.firstName;

// AFTER
const name = patient?.firstName ?? "Unknown";
```

**4. Type Assertions**:

```tsx
// BEFORE - Using 'as any'
const value = (data as any).field;

// AFTER - Proper typing
interface DataWithField {
  field: string;
}

const value = (data as DataWithField).field;
```

**5. Missing Type Imports**:

```tsx
// BEFORE - Error: Cannot find name 'Patient'
const patients: Patient[] = [];

// AFTER
import type { Patient } from "@/lib/types/patient-types";

const patients: Patient[] = [];
```

### 6.5 ESLint Error Resolution

**Process**:

1. Run `npm run lint` to identify all issues
2. Fix errors (blocking) first
3. Fix warnings (code quality) second
4. Remove eslint-disable comments

**Common ESLint Errors to Fix**:

**1. Unused Variables**:

```tsx
// BEFORE - Error: 'unused' is defined but never used
const [data, setData] = useState([]);
const [unused, setUnused] = useState(null);

// AFTER
const [data, setData] = useState([]);
// Remove unused state
```

**2. Missing Dependencies in useEffect**:

```tsx
// BEFORE - Warning: React Hook useEffect has missing dependencies
useEffect(() => {
  fetchData(id);
}, []);

// AFTER
useEffect(() => {
  fetchData(id);
}, [id, fetchData]);
```

**3. Prefer Const**:

```tsx
// BEFORE - Warning: 'value' is never reassigned. Use 'const' instead
let value = "test";

// AFTER
const value = "test";
```

**4. No Console**:

```tsx
// BEFORE - Warning: Unexpected console statement
console.log("Debug:", data);

// AFTER - Use proper logging or remove
// For development debugging, use conditional logging
if (process.env.NODE_ENV === "development") {
  console.debug("Debug:", data);
}
```

**5. React Hooks Rules**:

```tsx
// BEFORE - Error: React Hook "useState" is called conditionally
if (condition) {
  const [state, setState] = useState(null);
}

// AFTER - Hooks must be at top level
const [state, setState] = useState(null);

if (condition) {
  // Use state here
}
```

### 6.6 Code Review Process

**Pre-Review Checklist**:

```bash
# 1. Run TypeScript compiler
npm run type-check
# or
tsc --noEmit

# 2. Run ESLint
npm run lint

# 3. Run tests
npm run test

# 4. Check for console.log
grep -r "console.log" apps/tenant/

# 5. Check for any types
grep -r ": any" apps/tenant/

# 6. Check for eslint-disable
grep -r "eslint-disable" apps/tenant/

# 7. Check for duplicate functions (manual review)
# Look for similar function names across files
```

**Code Review Checklist**:

- [ ] TypeScript compilation passes with no errors
- [ ] ESLint passes with no errors or warnings
- [ ] All tests pass
- [ ] No console.log statements
- [ ] No any types
- [ ] No eslint-disable comments
- [ ] Template compliance verified
- [ ] Package usage correct
- [ ] Error handling implemented
- [ ] Loading states implemented
- [ ] Accessibility attributes added
- [ ] JSDoc comments for complex functions
- [ ] **No duplicate code** - DRY principle followed
- [ ] Shared utilities used instead of duplication

### 6.7 Code Deduplication Strategy

**Identify Duplicates**:

1. Search for similar function names
2. Compare function implementations
3. Look for copy-pasted code blocks
4. Identify repeated patterns

**Common Duplication Patterns to Fix**:

**1. Duplicate Utility Functions**:

```tsx
// ❌ WRONG - Duplicate in multiple files
// File 1: apps/tenant/components/patients/utils.ts
export function formatDate(date: Date): string {
  return date.toLocaleDateString();
}

// File 2: apps/tenant/components/appointments/utils.ts
export function formatDate(date: Date): string {
  return date.toLocaleDateString();
}

// ✅ CORRECT - Single shared utility
// apps/tenant/lib/utils/date-utils.ts
export function formatDate(date: Date): string {
  return date.toLocaleDateString();
}

// Import in both files
import { formatDate } from "@/lib/utils/date-utils";
```

**2. Duplicate API Response Formatters**:

```tsx
// ❌ WRONG - Duplicate in multiple API routes
// File 1: apps/tenant/app/api/patients/route.ts
function successResponse(data: any) {
  return Response.json({ success: true, data });
}

// File 2: apps/tenant/app/api/staff/route.ts
function successResponse(data: any) {
  return Response.json({ success: true, data });
}

// ✅ CORRECT - Single shared utility
// apps/tenant/lib/utils/api-utils.ts
export function successResponse<T>(data: T) {
  return Response.json({ success: true, data });
}

// Import in all API routes
import { successResponse } from "@/lib/utils/api-utils";
```

**3. Duplicate Validation Schemas**:

```tsx
// ❌ WRONG - Duplicate field validators
// File 1: apps/tenant/lib/validations/patient.ts
const phoneSchema = z.string().regex(/^\+?[1-9]\d{1,14}$/);

// File 2: apps/tenant/lib/validations/staff.ts
const phoneSchema = z.string().regex(/^\+?[1-9]\d{1,14}$/);

// ✅ CORRECT - Shared field validators
// apps/tenant/lib/validations/common.ts
export const phoneSchema = z.string().regex(/^\+?[1-9]\d{1,14}$/);

// Import in both files
import { phoneSchema } from "./common";
```

**4. Duplicate Components**:

```tsx
// ❌ WRONG - Similar components in different folders
// apps/tenant/components/patients/loading-spinner.tsx
export function LoadingSpinner() {
  return <Loader2 className="animate-spin" />;
}

// apps/tenant/components/staff/loading-spinner.tsx
export function LoadingSpinner() {
  return <Loader2 className="animate-spin" />;
}

// ✅ CORRECT - Single shared component
// apps/tenant/components/ui/loading-spinner.tsx
export function LoadingSpinner() {
  return <Loader2 className="animate-spin" />;
}

// Import in both places
import { LoadingSpinner } from "@/components/ui/loading-spinner";
```

**Consolidation Locations**:

- **Utilities**: `apps/tenant/lib/utils/`
  - `date-utils.ts` - Date formatting, parsing
  - `format-utils.ts` - String formatting, phone, currency
  - `api-utils.ts` - API response formatters, error handlers
  - `validation-utils.ts` - Common validation helpers
- **Types**: `apps/tenant/lib/types/`
  - `common-types.ts` - Shared types across features
  - `api-types.ts` - API request/response types
- **Validations**: `apps/tenant/lib/validations/`
  - `common.ts` - Shared field validators
- **Components**: `apps/tenant/components/shared/`
  - Reusable UI components

## 7. Implementation Phases

### Phase 1: Foundation (Design System Alignment)

**Goal**: Establish visual consistency

**Tasks**:

1. Update `globals.css` z-index
2. Update `layout.tsx` with ErrorBoundary and Toaster
3. Verify Tailwind config matches
4. Test color variables in both portals
5. Verify font loading (Inter)

**Success Criteria**:

- Side-by-side visual comparison shows identical styling
- No visual regressions

### Phase 2: Pagination Implementation

**Goal**: Add shared Pagination component to all list pages

**Tasks**:

1. Identify all list pages (12 pages)
2. Add pagination state management to each page
3. Replace custom pagination with shared component
4. Update API calls to support pagination
5. Test pagination on all pages

**Success Criteria**:

- All list pages use shared Pagination component
- Pagination displays correct information
- Page size changes work correctly
- Navigation buttons work correctly

### Phase 3: Page Layout Standardization

**Goal**: Standardize page structure across all pages

**Tasks**:

1. Audit all pages for layout consistency
2. Apply standard page structure template
3. Standardize header sections
4. Standardize search and filter placement
5. Standardize table structure

**Success Criteria**:

- All pages follow standard layout pattern
- Headers are consistent
- Search/filter placement is consistent
- Tables use same styling

### Phase 4: Component Template Compliance

**Goal**: Refactor components to follow template structure

**Tasks**:

1. Audit all components for template compliance
2. Refactor non-compliant components
3. Add proper type definitions
4. Add proper error handling
5. Add proper loading states

**Success Criteria**:

- All components follow 8-section structure
- All components use @healthai/ui
- All components have proper types
- All components have error handling

### Phase 5: Service Layer Compliance

**Goal**: Ensure all services follow template structure

**Tasks**:

1. Audit all service files
2. Refactor to use getTenantContext
3. Add proper CRUD operations
4. Remove database operations from API routes
5. Add proper type definitions

**Success Criteria**:

- All services use getTenantContext
- All services filter by tenantId
- No database operations in API routes
- All services have proper types

### Phase 6: Code Cleanup

**Goal**: Remove unused code and improve quality

**Tasks**:

1. Remove unused imports
2. Remove unused components
3. Remove console.log statements
4. Remove any types
5. Remove eslint-disable comments
6. Add proper error handling

**Success Criteria**:

- No unused imports
- No console.log statements
- No any types
- No eslint-disable comments
- Proper error handling throughout

## 8. Testing Strategy

### 8.1 Visual Testing

- Side-by-side comparison of diagnostic center and tenant portal
- Verify colors, typography, spacing match exactly
- Test in light and dark modes
- Test responsive design

### 8.2 Functional Testing

- Test pagination on all list pages
- Test search functionality
- Test filter functionality
- Test loading states
- Test error states

### 8.3 Code Quality Testing

- Run ESLint to verify no errors
- Run TypeScript compiler to verify no errors
- Verify all imports use shared packages
- Verify all database operations use getTenantContext

### 8.4 Integration Testing

- Test API endpoints with pagination
- Test database operations with tenant isolation
- Test error handling
- Test loading states

## 9. Rollout Plan

### 9.1 Development

1. Create feature branch
2. Implement Phase 1 (Foundation)
3. Test and verify
4. Implement Phase 2 (Pagination)
5. Test and verify
6. Continue through all phases

### 9.2 Code Review

1. Review template compliance
2. Review visual consistency
3. Review code quality
4. Review test coverage

### 9.3 Deployment

1. Deploy to staging environment
2. Perform full testing
3. Get stakeholder approval
4. Deploy to production

## 10. Maintenance Plan

### 10.1 Ongoing Compliance

- Regular audits for template compliance
- ESLint rules to enforce patterns
- Code review checklist
- Documentation updates

### 10.2 Template Updates

- Only update templates through team discussion
- Document all template changes
- Update all existing code to match
- Never update templates ad-hoc

## 11. Success Metrics

### 11.1 Visual Consistency

- 100% color variable match
- 100% typography match
- 100% spacing match

### 11.2 Code Quality

- 0 unused imports
- 0 console.log statements
- 0 any types
- 0 eslint-disable comments
- 100% template compliance

### 11.3 User Experience

- Consistent pagination across all pages
- Consistent search/filter patterns
- Consistent loading/error states
- Predictable navigation

## 12. Risk Mitigation

### 12.1 Risks

1. **Breaking Changes**: Refactoring may introduce bugs
   - Mitigation: Comprehensive testing, gradual rollout
2. **Performance Impact**: Pagination may affect performance
   - Mitigation: Optimize queries, use proper indexing
3. **User Confusion**: Layout changes may confuse users
   - Mitigation: Gradual rollout, user communication

### 12.2 Rollback Plan

- Keep feature branch until fully tested
- Document all changes for easy rollback
- Have rollback script ready
- Monitor production closely after deployment

## 13. Documentation

### 13.1 Developer Documentation

- Update README with new patterns
- Document template usage
- Document shared component usage
- Document pagination implementation

### 13.2 User Documentation

- Update user guides if needed
- Document any UI changes
- Provide training materials

## 14. Enforcement & Governance Design

### 14.1 Pre-Commit Hook Architecture

**Implementation**: Husky + lint-staged

**Hook Configuration** (`.husky/pre-commit`):

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🔍 Running pre-commit checks..."

# Run lint-staged
npx lint-staged

# Run TypeScript check on staged files
npm run type-check

echo "✅ Pre-commit checks passed!"
```

**lint-staged Configuration** (`.lintstagedrc.json`):

```json
{
  "apps/tenant/**/*.{ts,tsx}": ["eslint --fix", "prettier --write"],
  "apps/tenant/**/*.ts": ["bash -c 'tsc --noEmit'"]
}
```

### 14.2 CI/CD Pipeline Design

**GitHub Actions Workflow** (`.github/workflows/tenant-portal-checks.yml`):

```yaml
name: Tenant Portal Checks

on:
  pull_request:
    paths:
      - "apps/tenant/**"

jobs:
  quality-checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: "18"

      - name: Install dependencies
        run: npm ci

      - name: TypeScript Check
        run: npm run type-check

      - name: ESLint Check
        run: npm run lint

      - name: Template Compliance Check
        run: npm run template:check

      - name: Run Tests
        run: npm run test

      - name: Check Coverage
        run: npm run test:coverage
        if: success()
```

### 14.3 Template Compliance Verification Script

**Script Location**: `scripts/verify-template-compliance.sh`

**Implementation**:

```bash
#!/bin/bash

set -e

echo "🔍 Verifying Template Compliance..."

ERRORS=0

# Check 1: No database operations in API routes
echo "Checking API routes for database operations..."
if grep -r "db\." apps/tenant/app/api/ 2>/dev/null || \
   grep -r "prisma\." apps/tenant/app/api/ 2>/dev/null || \
   grep -r "getTenantContext" apps/tenant/app/api/ 2>/dev/null; then
  echo "❌ FAIL: Database operations found in API routes"
  echo "  API routes should only call service methods"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ PASS: No database operations in API routes"
fi

# Check 2: No direct UI imports
echo "Checking for direct UI imports..."
if grep -r "from './components/ui/" apps/tenant/ 2>/dev/null || \
   grep -r "from '../ui/" apps/tenant/ 2>/dev/null || \
   grep -r "from '../../ui/" apps/tenant/ 2>/dev/null; then
  echo "❌ FAIL: Direct UI imports found"
  echo "  Use: import { Component } from '@healthai/ui'"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ PASS: All UI imports from @healthai/ui"
fi

# Check 3: No console.log statements
echo "Checking for console.log statements..."
if grep -r "console\.log" apps/tenant/ --exclude-dir=node_modules 2>/dev/null; then
  echo "❌ FAIL: console.log statements found"
  echo "  Remove or use proper logging"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ PASS: No console.log statements"
fi

# Check 4: No any types
echo "Checking for any types..."
if grep -r ": any" apps/tenant/ --exclude-dir=node_modules 2>/dev/null; then
  echo "❌ FAIL: 'any' types found"
  echo "  Use proper TypeScript types"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ PASS: No 'any' types"
fi

# Check 5: Services use getTenantContext
echo "Checking services use getTenantContext..."
SERVICE_FILES=$(find apps/tenant/lib/services -name "*.ts" 2>/dev/null || true)
if [ -n "$SERVICE_FILES" ]; then
  for file in $SERVICE_FILES; do
    if ! grep -q "getTenantContext" "$file"; then
      echo "❌ FAIL: $file does not use getTenantContext"
      ERRORS=$((ERRORS + 1))
    fi
  done
  if [ $ERRORS -eq 0 ]; then
    echo "✅ PASS: All services use getTenantContext"
  fi
fi

# Summary
echo ""
if [ $ERRORS -eq 0 ]; then
  echo "✅ All template compliance checks passed!"
  exit 0
else
  echo "❌ $ERRORS template compliance check(s) failed"
  exit 1
fi
```

### 14.4 Exception Documentation Template

**File**: `documentation/exceptions.md`

**Template**:

```markdown
# Code Template Exceptions

## Active Exceptions

### Exception: [Brief Title]

- **File**: `path/to/file.ts`
- **Reason**: [Why this exception is needed]
- **Scope**: [What specific code is affected]
- **Sunset Date**: [When this will be fixed - YYYY-MM-DD]
- **Ticket**: [JIRA/GitHub issue link]
- **Approved By**: @tech-lead-username
- **Date Approved**: YYYY-MM-DD

**Details**:
[Detailed explanation of why this exception is necessary and what the plan is to remove it]

---

## Resolved Exceptions

[Moved here when exception is no longer needed]
```

### 14.5 Ownership Model

**Design System Owner**:

- Approves: Color changes, typography changes, spacing changes
- Reviews: All UI component updates
- Maintains: Design token documentation

**Template Owner** (Tech Lead):

- Approves: Template structure changes, pattern changes
- Reviews: All template compliance exceptions
- Maintains: Template documentation

**Service Layer Owner** (Backend Lead):

- Approves: Database patterns, service structure changes
- Reviews: All service layer refactors
- Maintains: Service layer documentation

**Shared UI Owner**:

- Approves: New shared components, component API changes
- Reviews: All @healthai/ui package updates
- Maintains: Component library documentation

## 15. Testing Architecture Design

### 15.1 Unit Test Structure

**Service Test Pattern**:

```typescript
// apps/tenant/lib/services/__tests__/patient-service.test.ts

import { describe, it, expect, vi, beforeEach } from "vitest";
import { PatientService } from "../patient-service";
import { getTenantContext } from "@healthai/database";

// Mock getTenantContext
vi.mock("@healthai/database", () => ({
  getTenantContext: vi.fn(),
}));

describe("PatientService", () => {
  const mockDb = {
    patient: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getTenantContext).mockResolvedValue({ db: mockDb as any });
  });

  describe("create", () => {
    it("should create patient with tenantId", async () => {
      const tenantId = "tenant-123";
      const input = {
        firstName: "John",
        lastName: "Doe",
        phone: "+1234567890",
        dateOfBirth: new Date("1990-01-01"),
        gender: "male",
      };

      mockDb.patient.create.mockResolvedValue({
        id: "patient-123",
        ...input,
        tenantId,
      });

      const result = await PatientService.create(tenantId, input);

      expect(getTenantContext).toHaveBeenCalledWith(tenantId);
      expect(mockDb.patient.create).toHaveBeenCalledWith({
        data: { tenantId, ...input },
      });
      expect(result.tenantId).toBe(tenantId);
    });
  });

  describe("findMany", () => {
    it("should filter by tenantId", async () => {
      const tenantId = "tenant-123";

      await PatientService.findMany(tenantId);

      expect(mockDb.patient.findMany).toHaveBeenCalledWith({
        where: { tenantId },
      });
    });

    it("should apply search filter", async () => {
      const tenantId = "tenant-123";
      const filters = { search: "John" };

      await PatientService.findMany(tenantId, filters);

      expect(mockDb.patient.findMany).toHaveBeenCalledWith({
        where: {
          tenantId,
          OR: [
            { firstName: { contains: "John", mode: "insensitive" } },
            { lastName: { contains: "John", mode: "insensitive" } },
          ],
        },
      });
    });
  });
});
```

**Validation Test Pattern**:

```typescript
// apps/tenant/lib/validations/__tests__/patient-validation.test.ts

import { describe, it, expect } from "vitest";
import { CreatePatientSchema, PhoneSchema } from "../patient-validation";

describe("PhoneSchema", () => {
  it("should validate correct phone number", () => {
    const result = PhoneSchema.safeParse("+1234567890");
    expect(result.success).toBe(true);
  });

  it("should reject invalid phone number", () => {
    const result = PhoneSchema.safeParse("invalid");
    expect(result.success).toBe(false);
  });
});

describe("CreatePatientSchema", () => {
  const validData = {
    firstName: "John",
    lastName: "Doe",
    phone: "+1234567890",
    dateOfBirth: new Date("1990-01-01").toISOString(),
    gender: "male",
  };

  it("should validate correct data", () => {
    const result = CreatePatientSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should require firstName", () => {
    const result = CreatePatientSchema.safeParse({
      ...validData,
      firstName: "",
    });
    expect(result.success).toBe(false);
  });

  it("should validate phone format", () => {
    const result = CreatePatientSchema.safeParse({
      ...validData,
      phone: "invalid",
    });
    expect(result.success).toBe(false);
  });
});
```

### 15.2 Component Test Structure

**Pagination Test Pattern**:

```typescript
// apps/tenant/components/__tests__/patient-list.test.tsx

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import PatientList from '../patient-list'

describe('PatientList', () => {
  it('should reset to page 1 when search changes', async () => {
    render(<PatientList />)

    const searchInput = screen.getByPlaceholderText('Search patients...')
    fireEvent.change(searchInput, { target: { value: 'John' } })

    await waitFor(() => {
      // Verify API called with page=1
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('page=1')
      )
    })
  })

  it('should reset to page 1 when page size changes', async () => {
    render(<PatientList />)

    const pageSizeSelect = screen.getByRole('combobox')
    fireEvent.change(pageSizeSelect, { target: { value: '25' } })

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('page=1&pageSize=25')
      )
    })
  })
})
```

### 15.3 API Route Test Structure

**API Route Test Pattern**:

```typescript
// apps/tenant/app/api/patients/__tests__/route.test.ts

import { describe, it, expect, vi } from "vitest";
import { GET, POST } from "../route";
import { PatientService } from "@/lib/services/patient-service";

vi.mock("@/lib/services/patient-service");

describe("GET /api/patients", () => {
  it("should call PatientService.findMany", async () => {
    const mockRequest = new Request(
      "http://localhost/api/patients?search=John",
    );
    vi.mocked(PatientService.findMany).mockResolvedValue([]);

    await GET(mockRequest);

    expect(PatientService.findMany).toHaveBeenCalled();
  });

  it("should not access database directly", () => {
    // This test verifies the route file doesn't import getTenantContext
    const routeFile = require.resolve("../route");
    const routeCode = require("fs").readFileSync(routeFile, "utf-8");

    expect(routeCode).not.toContain("getTenantContext");
    expect(routeCode).not.toContain("db.patient");
  });
});
```

### 15.4 Visual Regression Test Setup

**Tool**: Percy or Chromatic

**Configuration** (`.percy.yml`):

```yaml
version: 2
static:
  include:
    - apps/tenant/app/dashboard/**/*.tsx
  exclude:
    - apps/tenant/app/dashboard/**/*.test.tsx

snapshots:
  widths:
    - 375 # Mobile
    - 768 # Tablet
    - 1280 # Desktop

  min-height: 1024
```

**Test Pattern**:

```typescript
// apps/tenant/__tests__/visual/patient-list.visual.test.ts

import { test } from "@playwright/test";
import percySnapshot from "@percy/playwright";

test.describe("Patient List Visual Tests", () => {
  test("should match diagnostic center layout", async ({ page }) => {
    await page.goto("/dashboard/patients");
    await page.waitForSelector('[data-testid="patient-list"]');

    await percySnapshot(page, "Patient List - Desktop");
  });

  test("should match pagination component", async ({ page }) => {
    await page.goto("/dashboard/patients");
    await page.waitForSelector('[data-testid="pagination"]');

    await percySnapshot(page, "Pagination Component");
  });
});
```

### 15.5 Test Coverage Configuration

**Vitest Configuration** (`vitest.config.ts`):

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["apps/tenant/**/*.{ts,tsx}"],
      exclude: [
        "apps/tenant/**/*.test.{ts,tsx}",
        "apps/tenant/**/*.spec.{ts,tsx}",
        "apps/tenant/node_modules/**",
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});
```

## 16. Migration & Rollout Design

### 16.1 Feature Flag Implementation

**Environment Variable**:

```bash
# .env.local
NEXT_PUBLIC_NEW_PAGINATION=false
NEXT_PUBLIC_NEW_LAYOUT=false
```

**Usage Pattern**:

```typescript
// apps/tenant/app/dashboard/patients/page.tsx

const useNewPagination = process.env.NEXT_PUBLIC_NEW_PAGINATION === 'true'
const useNewLayout = process.env.NEXT_PUBLIC_NEW_LAYOUT === 'true'

export default function PatientsPage() {
  return (
    <div className={useNewLayout ? 'space-y-6 p-8' : 'p-4'}>
      {/* Content */}

      {useNewPagination ? (
        <Pagination {...paginationProps} />
      ) : (
        <OldPagination {...paginationProps} />
      )}
    </div>
  )
}
```

### 16.2 Gradual Rollout Strategy

**Week 1: Internal Testing**

- Deploy with all flags OFF
- Enable flags for development environment
- Test internally with team

**Week 2: Beta Testing**

- Enable flags for staging environment
- Test with select beta users
- Gather feedback

**Week 3: Partial Rollout**

- Enable for 25% of production users
- Monitor metrics and errors
- Adjust based on feedback

**Week 4: Full Rollout**

- Enable for 100% of users
- Monitor for 48 hours
- Remove old code if stable

### 16.3 Rollback Procedure

**Automated Rollback Triggers**:

```typescript
// scripts/monitor-deployment.ts

interface Metrics {
  errorRate: number;
  responseTime: number;
  userComplaints: number;
}

async function checkMetrics(): Promise<boolean> {
  const metrics = await fetchMetrics();

  // Trigger rollback if:
  if (metrics.errorRate > 0.05) {
    // > 5% error rate
    await triggerRollback("High error rate");
    return false;
  }

  if (metrics.responseTime > 1.2 * baseline) {
    // > 20% slower
    await triggerRollback("Performance degradation");
    return false;
  }

  if (metrics.userComplaints > 3) {
    await triggerRollback("User complaints");
    return false;
  }

  return true;
}
```

**Manual Rollback Steps**:

1. Set all feature flags to OFF
2. Redeploy previous version
3. Verify functionality restored
4. Document issues encountered
5. Create tickets for fixes

### 16.4 PR Size Enforcement

**GitHub Action** (`.github/workflows/pr-size-check.yml`):

```yaml
name: PR Size Check

on:
  pull_request:
    types: [opened, synchronize]

jobs:
  check-size:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Check PR size
        run: |
          FILES_CHANGED=$(git diff --name-only origin/main | wc -l)
          LINES_CHANGED=$(git diff --stat origin/main | tail -1 | awk '{print $4}')

          if [ $FILES_CHANGED -gt 10 ]; then
            echo "❌ PR changes $FILES_CHANGED files (max 10)"
            exit 1
          fi

          if [ $LINES_CHANGED -gt 500 ]; then
            echo "❌ PR changes $LINES_CHANGED lines (max 500)"
            exit 1
          fi

          echo "✅ PR size acceptable"
```

## 17. Monitoring & Observability

### 17.1 Metrics to Track

**Code Quality Metrics**:

- Template compliance: 100%
- Test coverage: ≥ 80%
- TypeScript errors: 0
- ESLint errors: 0
- Console.log statements: 0
- Any types: 0
- Duplicate functions: 0

**Performance Metrics**:

- Page load time
- API response time
- Database query time
- Pagination performance

**User Experience Metrics**:

- Visual regression count: 0
- User complaints: < 3 per week
- Error rate: < 5%

### 17.2 Monitoring Dashboard

**Tool**: Grafana or similar

**Panels**:

1. Template Compliance Score
2. Test Coverage Trend
3. Error Rate by Page
4. Performance Metrics
5. User Feedback

## 18. Conclusion

This design provides a comprehensive approach to aligning the tenant portal with the diagnostic center portal, ensuring visual consistency, code maintainability, and adherence to established templates. The phased implementation approach allows for gradual rollout and testing, minimizing risk while maximizing quality.

The key to success is:

1. **Strict enforcement** through pre-commit hooks and CI/CD
2. **Comprehensive testing** at all levels (unit, component, API, visual)
3. **Gradual rollout** with feature flags and monitoring
4. **Clear ownership** and exception policies
5. **Measurable success criteria** with automated verification

By following this design, we ensure that the tenant portal maintains consistency with the diagnostic center while establishing patterns that prevent future drift.
