# Task 18.1: Analysis of POST /api/packages

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/packages/route.ts`

### Current Implementation Status

✅ **Already uses service layer** - The API route already calls `PackageService.createPackage()`

### Request Schema

**Required Fields:**

- `code` (string): Package code - must be unique
- `name` (string): Package name
- `testIds` (string[]): Array of test IDs to include - must not be empty

**Optional Fields:**

- `category` (string): Package category - defaults to "General"
- `description` (string): Package description
- `discountPercent` (number): Discount percentage - defaults to 0
- `isActive` (boolean): Active status
- `isCorporate` (boolean): Corporate flag - defaults to false
- `b2bPrice` (number): B2B price

### Response Schema

**Success (201):**
Returns created package with:

- All package fields (id, code, name, description, category, etc.)
- Pricing information (mrp, individualPrice, discountedPrice, discountPercent, b2bPrice)
- Associated tests with full test details
- Timestamps (createdAt, updatedAt)

**Error Responses:**

- 400: Missing required fields (code, name, or testIds)
- 401: Unauthorized (missing or invalid authentication)
- 500: Internal server error (e.g., duplicate code, tests not found)

### Database Operations Extracted

The service method performs the following operations:

1. **Fetch tests** - Retrieves all tests by IDs to validate and calculate pricing
2. **Validate tests** - Ensures all test IDs exist and belong to the tenant
3. **Calculate pricing**:
   - `individualPrice` = sum of all test MRPs
   - `packagePrice` = individualPrice \* (1 - discountPercent / 100)
4. **Create package** - Creates TestPackage record with calculated pricing
5. **Create test associations** - Creates TestPackageItem records linking package to tests
6. **Return with includes** - Returns package with all associated test details

### Prisma Schema Fields (TestPackage)

From `packages/database/src/generated/diagnostic-client/schema.prisma`:

```prisma
model TestPackage {
  id              String   @id @default(cuid())
  tenantId        String
  code            String   @unique
  name            String
  description     String?  @db.Text
  category        String
  mrp             Float
  individualPrice Float
  discountedPrice Float?
  discountPercent Float    @default(0)
  b2bPrice        Float?
  isActive        Boolean  @default(true)
  isCorporate     Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  tests           TestPackageItem[]
  orders          LabOrder[]
  orderItems      LabOrderItem[]
}

model TestPackageItem {
  id        String      @id @default(cuid())
  packageId String
  testId    String
  package   TestPackage @relation(fields: [packageId], references: [id], onDelete: Cascade)
  test      LabTest     @relation(fields: [testId], references: [id], onDelete: Cascade)
}
```

### Current Service Implementation

**Location:** `packages/services/src/diagnostic/package-service.ts`

**Method:** `PackageService.createPackage(input: CreatePackageInput)`

**Key Features:**

- ✅ Uses `getDiagnosticTenantContext(tenantId)` for connection management
- ✅ Validates all test IDs exist and belong to tenant
- ✅ Calculates pricing automatically (individualPrice, packagePrice)
- ✅ Uses nested create for test associations
- ✅ Returns package with included test details
- ✅ Proper tenant isolation

### Issues Identified

#### API Route Issues:

1. ❌ **Import organization**: Code between imports (none found - already correct)
2. ❌ **Template compliance**: Missing proper JSDoc structure
3. ❌ **Validation**: Uses manual validation instead of Zod schema validation
4. ⚠️ **Error handling**: Generic error handling, could be more specific

#### Service Method Issues:

1. ❌ **Import organization**: Missing proper import structure at top
2. ❌ **JSDoc comments**: Missing comprehensive JSDoc comments
3. ❌ **Template compliance**: Doesn't follow service-template.ts structure exactly
4. ✅ **Connection management**: Correctly uses getDiagnosticTenantContext
5. ✅ **Tenant isolation**: Properly filters by tenantId
6. ✅ **Transaction**: Uses nested create (implicit transaction)
7. ✅ **Schema compliance**: Uses only fields from Prisma schema

### Behavior to Preserve

1. **Validation Logic:**
   - Require code, name, and testIds (non-empty array)
   - Default category to "General" if not provided
   - Default discountPercent to 0 if not provided
   - Default isCorporate to false if not provided

2. **Pricing Calculation:**
   - Calculate individualPrice as sum of all test MRPs
   - Calculate packagePrice with discount: individualPrice \* (1 - discountPercent / 100)
   - Set both mrp and discountedPrice to packagePrice

3. **Test Association:**
   - Create TestPackageItem records for each test
   - Use nested create in single operation

4. **Response Format:**
   - Return complete package object
   - Include all associated tests with full test details
   - Return 201 status code for successful creation

5. **Error Handling:**
   - 400 for missing required fields
   - 401 for unauthorized access
   - 500 for database errors (duplicate code, tests not found)

### Impacted Pages

Based on the API usage:

- **Packages Settings Page** - Where administrators create new test packages
- **Package Management Interface** - Where packages are configured and managed
- **Corporate Package Setup** - Where B2B packages are created

### Query Parameters

None - This is a POST endpoint

### Authentication & Authorization

- **Authentication**: Required - uses `getCurrentUser()`
- **Authorization**: Tenant users only - requires valid `user.tenantId`

### Rate Limiting

- Current: `RateLimitPresets.userManagement` (30 requests per minute)
- Appropriate for package creation operations

## Refactoring Plan

### Changes Needed

#### 1. Service Method (PackageService.createPackage)

- ✅ Already uses getDiagnosticTenantContext - no changes needed
- ✅ Already uses proper connection management
- ✅ Already uses tenant isolation
- ✅ Already uses transaction (nested create)
- ❌ Need to add comprehensive JSDoc comments
- ❌ Need to reorganize imports to follow template
- ❌ Need to ensure all imports at top with no code between

#### 2. API Route (POST /api/packages)

- ✅ Already calls service layer - no raw DB queries
- ✅ Already uses proper authentication
- ❌ Need to add Zod validation schema
- ❌ Need to improve JSDoc comments
- ❌ Need to ensure template compliance
- ❌ Need to improve error handling specificity

### No Breaking Changes

- API contract remains identical
- Request/response schemas unchanged
- All existing behavior preserved
- Only internal improvements for template compliance

## Summary

The POST /api/packages endpoint is **already refactored** to use the service layer. The refactoring work for this task will focus on:

1. **Template Compliance**: Ensuring both API route and service method follow the exact template structures
2. **Documentation**: Adding comprehensive JSDoc comments
3. **Import Organization**: Ensuring all imports are at the top with no code between
4. **Validation**: Adding Zod schema validation in API route
5. **Error Handling**: Improving error specificity and handling

The core functionality and behavior will remain unchanged - this is purely a compliance and documentation improvement task.
