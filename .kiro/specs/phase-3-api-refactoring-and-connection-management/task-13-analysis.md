# Task 13.1 Analysis: GET /api/lab-tests

## Current Implementation Analysis

### File Location

`apps/diagnostic-center/app/api/lab-tests/route.ts`

### Current Behavior

**HTTP Method:** GET

**Authentication:** Required (checks for user and tenantId)

**Query Parameters:** None currently supported

**Database Queries:**

1. `db.labTest.findMany()` with:
   - Filter: `tenantId: user.tenantId`
   - Include: `equipment` relation with selected fields (id, name, type)
   - OrderBy: `createdAt: "desc"`

**Response Schema:**

- Success (200): Array of LabTest objects with equipment relation
- Unauthorized (401): `{ error: "Unauthorized" }`
- Server Error (500): `{ error: "Failed to fetch lab tests" }`

**Status Codes:**

- 200: Success
- 401: Unauthorized (no user or tenantId)
- 500: Server error

### LabTest Model Fields (from Prisma Schema)

**Core Fields:**

- id: String (cuid)
- tenantId: String
- code: String (unique)
- name: String
- category: String
- subCategory: String?

**Pricing:**

- mrp: Float
- b2bPrice: Float?
- homeCollectionCharge: Float (default 0)

**Technical:**

- sampleType: String
- sampleVolume: String?
- container: String?
- turnaroundTime: Int (hours)
- methodology: String?

**Clinical:**

- normalRangeMale: String?
- normalRangeFemale: String?
- normalRangeChild: String?
- unit: String?
- criticalValueMin: Float?
- criticalValueMax: Float?

**Compliance:**

- nablAccredited: Boolean (default false)
- nablScopeNumber: String?
- capAccredited: Boolean (default false)
- ayushmanEligible: Boolean (default false)

**Billing:**

- gstRate: Float (default 5.0)
- hsnCode: String?

**Flags:**

- requiresFasting: Boolean (default false)
- fastingHours: Int?
- morningOnly: Boolean (default false)
- requiresConsent: Boolean (default false)
- isActive: Boolean (default true)

**Scheduling:**

- testingDuration: Int (default 10, minutes)
- capacityWeight: Int (default 1, 1-10 scale)

**Equipment:**

- equipmentId: String?

**Other:**

- instructions: String? (Text)
- createdAt: DateTime
- updatedAt: DateTime

**Relations:**

- equipment: Equipment? (many-to-one)
- packages: TestPackageItem[] (one-to-many)
- qcRecords: QualityControl[] (one-to-many)
- orderItems: LabOrderItem[] (one-to-many)
- parameters: TestParameter[] (one-to-many)

### Database Queries to Extract

1. **Main Query:**
   ```typescript
   db.labTest.findMany({
     where: { tenantId: user.tenantId },
     include: {
       equipment: {
         select: { id: true, name: true, type: true },
       },
     },
     orderBy: { createdAt: "desc" },
   });
   ```

### Current Features

1. **Tenant Isolation:** ✅ Filters by tenantId
2. **Equipment Relation:** ✅ Includes equipment with selected fields
3. **Ordering:** ✅ Orders by createdAt descending
4. **Rate Limiting:** ✅ Uses RateLimitPresets.general
5. **Error Handling:** ✅ Basic error handling with console.error

### Missing Features (Potential Enhancements)

The current implementation is basic and doesn't support:

- Filtering by category
- Filtering by isActive status
- Search functionality
- Pagination
- Sorting options
- Filtering by other fields

However, per the requirements, we must preserve exact behavior, so we will NOT add these features unless they exist in the current implementation.

## Refactoring Plan

### Service Method to Create

`LabTestService.getLabTests(tenantId: string, filters?: LabTestFilters)`

**Parameters:**

- tenantId: string (from tenant context)
- filters: LabTestFilters (optional, for future extensibility)

**Return Type:**
Array of LabTest objects with equipment relation

**Implementation:**

- Use getDiagnosticTenantContext(tenantId) to get db
- Execute the same findMany query with tenant filtering
- Include equipment relation with same field selection
- Order by createdAt descending
- Return results

### API Route Changes

- Remove direct Prisma client usage
- Call LabTestService.getLabTests()
- Maintain exact request/response schemas
- Keep same error handling
- Keep rate limiting with RateLimitPresets.general

## Impacted Pages

Based on the API endpoint name and typical usage patterns:

1. **Lab Tests Catalog Page** - Displays list of available lab tests
2. **Lab Tests Settings/Management Page** - Admin interface for managing tests
3. **Test Selection Components** - Any component that needs to display available tests
4. **Package Creation/Edit** - When selecting tests to include in packages

## Requirements Validation

- ✅ Requirement 2.1: Move database queries to LabTestService
- ✅ Requirement 6.1: Preserve exact request schema (no parameters currently)
- ✅ Requirement 6.2: Preserve exact response schema (array of tests with equipment)
- ✅ Requirement 8.1: Eliminate raw DB queries from API route
