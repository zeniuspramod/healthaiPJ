# Design Document: Phase 4 Final API Refactoring

## Overview

Phase 4 completes the API refactoring initiative by addressing the remaining ~32 APIs that still contain raw database queries. This phase builds on the proven patterns and infrastructure established in Phases 1-3, which successfully refactored 54 APIs and implemented comprehensive connection management.

Phase 4 targets 9 domains with 32 APIs total:

1. **Analytics & Reporting** (2 APIs) - Business intelligence and dashboard statistics
2. **Capacity & Schedule Management** (9 APIs) - Capacity blocks, schedules, and breaks
3. **Configuration & Integration** (5 APIs) - Tenant configuration and third-party integrations
4. **Conversation & Communication** (2 APIs) - Conversation management
5. **Serviceable Areas & Geography** (3 APIs) - Geographic coverage management
6. **Test Catalog Management** (2 APIs) - Test catalog operations
7. **User Management** (4 APIs) - User CRUD operations
8. **Purchase Orders** (2 APIs) - Purchase order management
9. **WhatsApp Templates** (3 APIs) - Template management

The refactoring follows the same safety-first protocol as previous phases: no behavior changes, strict API contract preservation, manual testing with the 10-step approval workflow, 100% template compliance, and proper connection management. Each domain will be completed with a checkpoint before proceeding to the next.

Upon completion, approximately 95% of the application's APIs will use the service layer pattern, with only specialized webhook endpoints and simple utility APIs remaining unrefactored.

## Architecture

### High-Level Structure

```
API Routes (HTTP Layer)
    ↓
Service Layer (Business Logic)
    ↓
Connection Management Layer
    ↓
Prisma Client (Data Access)
    ↓
Database
```

### Service Creation Strategy

Phase 4 creates 10 new service classes and enhances 1 existing service:

**New Services to Create**:

- **AnalyticsService**: Analytics and reporting operations (revenue, tests, patients, appointments)
- **ScheduleService**: Schedule management operations (schedules, availability)
- **ConfigService**: Tenant configuration operations (settings, preferences)
- **IntegrationService**: Third-party integration management (API keys, webhooks)
- **ConversationService**: Conversation management operations (messages, threads)
- **ServiceableAreaService**: Geographic coverage operations (areas, zones)
- **TestCatalogService**: Test catalog operations (test definitions, categories)
- **UserManagementService**: User CRUD operations (create, read, update, delete)
- **PurchaseOrderService**: Purchase order operations (orders, line items)
- **WhatsAppTemplateService**: WhatsApp template operations (templates, variables)

**Existing Service to Enhance**:

- **CapacityService**: Add capacity block and break management methods

### Domain Organization

**Domain 1: Analytics & Reporting (2 APIs)**:

- GET /api/analytics → AnalyticsService.getAnalytics()
- GET /api/dashboard/stats → AnalyticsService.getDashboardStats()

**Domain 2: Capacity & Schedule Management (9 APIs)**:

- GET /api/capacity → CapacityService.getCapacityBlocks()
- POST /api/capacity → CapacityService.createCapacityBlock()
- GET /api/capacity/[id] → CapacityService.getCapacityBlockById()
- PUT /api/capacity/[id] → CapacityService.updateCapacityBlock()
- GET /api/capacity/blocks → CapacityService.listCapacityBlocks()
- POST /api/capacity/breaks → CapacityService.createBreak()
- GET /api/schedules → ScheduleService.getSchedules()
- POST /api/schedules → ScheduleService.createSchedule()
- GET /api/schedules/[id] → ScheduleService.getScheduleById()

**Domain 3: Configuration & Integration (5 APIs)**:

- GET /api/config → ConfigService.getConfig()
- PUT /api/config → ConfigService.updateConfig()
- GET /api/integrations → IntegrationService.getIntegrations()
- POST /api/integrations → IntegrationService.createIntegration()
- GET /api/integrations/[id] → IntegrationService.getIntegrationById()

**Domain 4: Conversation & Communication (2 APIs)**:

- GET /api/conversations → ConversationService.getConversations()
- POST /api/conversations → ConversationService.createConversation()

**Domain 5: Serviceable Areas & Geography (3 APIs)**:

- GET /api/serviceable-areas → ServiceableAreaService.getServiceableAreas()
- POST /api/serviceable-areas → ServiceableAreaService.createServiceableArea()
- GET /api/serviceable-areas/[id] → ServiceableAreaService.getServiceableAreaById()

**Domain 6: Test Catalog Management (2 APIs)**:

- GET /api/tests → TestCatalogService.getTests()
- POST /api/tests → TestCatalogService.createTest()

**Domain 7: User Management (4 APIs)**:

- GET /api/users → UserManagementService.getUsers()
- POST /api/users → UserManagementService.createUser()
- GET /api/users/[id] → UserManagementService.getUserById()
- PUT /api/users/[id] → UserManagementService.updateUser()

**Domain 8: Purchase Orders (2 APIs)**:

- GET /api/purchase-orders → PurchaseOrderService.getPurchaseOrders()
- POST /api/purchase-orders → PurchaseOrderService.createPurchaseOrder()

**Domain 9: WhatsApp Templates (3 APIs)**:

- GET /api/whatsapp-templates → WhatsAppTemplateService.getTemplates()
- POST /api/whatsapp-templates → WhatsAppTemplateService.createTemplate()
- GET /api/whatsapp-templates/[id] → WhatsAppTemplateService.getTemplateById()

## Components and Interfaces

### API Route Structure (api-template.ts)

Each API route follows this structure with proper import organization:

```typescript
// ALL IMPORTS AT THE TOP - NO CODE BETWEEN IMPORTS
import { NextRequest, NextResponse } from "next/server";
import { getDiagnosticTenantContext } from "@/lib/tenant-context";
import { ServiceClass } from "@/services/service-class";
import { handleError } from "@/lib/error-handler";

// NO CODE HERE - IMPORTS ONLY ABOVE

export async function GET(request: NextRequest) {
  try {
    // 1. Extract and validate parameters
    const { searchParams } = new URL(request.url);
    const param = searchParams.get("param");

    // 2. Get tenant context (ONCE per request)
    const tenantContext = await getDiagnosticTenantContext();

    // 3. Call service method (NO raw DB queries)
    const result = await ServiceClass.serviceMethod(tenantContext, params);

    // 4. Return response
    return NextResponse.json(result);
  } catch (error) {
    // 5. Handle errors consistently
    return handleError(error);
  }
}
```

### Service Method Structure (service-template.ts)

Each service method follows this structure with proper connection management:

```typescript
// ALL IMPORTS AT THE TOP - NO CODE BETWEEN IMPORTS
import { PrismaClient } from "@prisma/client";
import { TenantContext } from "@/types/tenant";
import { ValidationError, NotFoundError } from "@/lib/errors";

// NO CODE HERE - IMPORTS ONLY ABOVE
// NO DATABASE INITIALIZATION HERE

class ServiceClass {
  static async serviceMethod(
    tenantContext: TenantContext,
    params: MethodParams,
  ): Promise<ReturnType> {
    // 1. Get Prisma client from tenant context (already initialized)
    const prisma = tenantContext.prisma;

    // 2. Validate inputs
    validateParams(params);

    // 3. Execute database operations with tenant filtering
    const result = await prisma.model.findMany({
      where: {
        diagnosticCenterId: tenantContext.diagnosticCenterId,
        // ... other filters
      },
      // ... includes, ordering, etc.
    });

    // 4. Transform and return data
    return transformResult(result);
  }
}
```

### Connection Management Pattern

All services follow the connection management pattern established in Phase 3:

```typescript
// In API route - call getDiagnosticTenantContext ONCE
const tenantContext = await getDiagnosticTenantContext();

// In service method - use the Prisma client from tenant context
const prisma = tenantContext.prisma;

// NO direct Prisma client instantiation
// NO multiple client instances per request
// Connections automatically managed by tenant context
```

## Data Models

### Analytics Domain

Key entities from Prisma schema:

- LabOrder: Order entity for revenue calculations
- ImagingOrder: Imaging order entity for revenue calculations
- Patient: Patient entity for patient counts
- Appointment: Appointment entity for appointment statistics
- DiagnosticCenter: Tenant entity

Relationships:

- LabOrder → DiagnosticCenter (many-to-one)
- ImagingOrder → DiagnosticCenter (many-to-one)
- Patient → DiagnosticCenter (many-to-one)
- Appointment → DiagnosticCenter (many-to-one)

### Capacity & Schedule Domain

Key entities from Prisma schema:

- CapacityBlock: Capacity block entity
- Schedule: Schedule entity
- Break: Break entity
- DiagnosticCenter: Tenant entity

Relationships:

- CapacityBlock → DiagnosticCenter (many-to-one)
- Schedule → DiagnosticCenter (many-to-one)
- Break → Schedule (many-to-one)

### Configuration Domain

Key entities from Prisma schema:

- DiagnosticCenter: Tenant entity with configuration fields
- TenantConfig: Configuration entity (if separate table exists)

Relationships:

- TenantConfig → DiagnosticCenter (one-to-one)

### Integration Domain

Key entities from Prisma schema:

- Integration: Integration entity
- IntegrationConfig: Integration configuration entity
- DiagnosticCenter: Tenant entity

Relationships:

- Integration → DiagnosticCenter (many-to-one)
- IntegrationConfig → Integration (one-to-one)

### Conversation Domain

Key entities from Prisma schema:

- Conversation: Conversation entity
- Message: Message entity
- Patient: Patient entity
- User: User entity
- DiagnosticCenter: Tenant entity

Relationships:

- Conversation → Patient (many-to-one)
- Conversation → DiagnosticCenter (many-to-one)
- Message → Conversation (many-to-one)
- Message → User (many-to-one)

### Serviceable Area Domain

Key entities from Prisma schema:

- ServiceableArea: Serviceable area entity
- DiagnosticCenter: Tenant entity

Relationships:

- ServiceableArea → DiagnosticCenter (many-to-one)

### Test Catalog Domain

Key entities from Prisma schema:

- Test: Test entity (different from LabTest)
- TestCategory: Test category entity
- DiagnosticCenter: Tenant entity

Relationships:

- Test → TestCategory (many-to-one)
- Test → DiagnosticCenter (many-to-one)

### User Management Domain

Key entities from Prisma schema:

- User: User entity
- Role: Role entity
- DiagnosticCenter: Tenant entity

Relationships:

- User → DiagnosticCenter (many-to-one)
- User → Role (many-to-one)

### Purchase Order Domain

Key entities from Prisma schema:

- PurchaseOrder: Purchase order entity
- PurchaseOrderItem: Line item entity
- Vendor: Vendor entity
- DiagnosticCenter: Tenant entity

Relationships:

- PurchaseOrder → DiagnosticCenter (many-to-one)
- PurchaseOrder → Vendor (many-to-one)
- PurchaseOrderItem → PurchaseOrder (many-to-one)

### WhatsApp Template Domain

Key entities from Prisma schema:

- WhatsAppTemplate: Template entity
- DiagnosticCenter: Tenant entity

Relationships:

- WhatsAppTemplate → DiagnosticCenter (many-to-one)

### Tenant Context Structure

```typescript
interface TenantContext {
  diagnosticCenterId: string;
  prisma: PrismaClient; // Cached client instance
  // ... other tenant-specific fields
}
```

All service methods must accept and use tenant context for data isolation and connection management.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: API Behavior Preservation

_For any_ refactored API endpoint and any valid input combination (including all query parameters, request body fields, and headers), the response data, response schema, HTTP status codes, and error message formats should be identical to the behavior before refactoring.

**Validates: Requirements 1.5, 10.1, 10.2, 10.3, 10.4, 10.5**

### Property 2: Tenant Isolation on Queries

_For any_ service method that performs database query operations and any tenant context, all returned records should belong exclusively to the tenant specified in the context, ensuring no cross-tenant data leakage.

**Validates: Requirements 17.2**

### Property 3: Tenant Association on Creates

_For any_ service method that creates new database records and any tenant context, the newly created record should be associated with the tenant specified in the context.

**Validates: Requirements 17.3**

### Property 4: Tenant Verification on Updates

_For any_ service method that updates or deletes database records and any tenant context, the operation should verify that the target record belongs to the tenant before performing the modification.

**Validates: Requirements 17.4, 17.5**

### Property 5: Transaction Atomicity

_For any_ service method that performs multiple database write operations (creates, updates, or deletes) and any failure condition during the transaction, all changes should be rolled back, ensuring no partial state persists in the database.

**Validates: Requirements 19.1, 19.2**

### Property 6: Single Client Instance Per Request

_For any_ API request and any number of service method calls within that request, exactly one Prisma_Client instance should be used throughout the request lifecycle, with getDiagnosticTenantContext returning the same cached instance for the same tenant within a request.

**Validates: Requirements 21.1, 21.2, 21.7**

### Property 7: Connection Cleanup on Success

_For any_ API request that completes successfully, all acquired database connections should be properly released after the response is sent, ensuring no connections remain held after request completion.

**Validates: Requirements 21.3**

### Property 8: Connection Cleanup on Error

_For any_ API request that encounters an error (validation error, database error, or any exception), all acquired database connections should be properly released before the error response is sent, ensuring no connections leak during error conditions.

**Validates: Requirements 21.4**

### Property 9: Zero Connection Leaks Under Load

_For any_ load testing scenario with multiple concurrent requests, after all requests complete, the number of active database connections should return to the baseline (idle) level, demonstrating zero connection leaks.

**Validates: Requirements 23.2**

## Error Handling

### API Route Error Handling

All API routes follow the template error handling pattern:

```typescript
try {
  // ... API logic
} catch (error) {
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (error instanceof ConnectionPoolExhaustedError) {
    return NextResponse.json(
      { error: "Service temporarily unavailable - too many connections" },
      { status: 503 },
    );
  }
  // Generic error
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
```

### Service Layer Error Handling

Service methods throw typed errors that API routes catch and convert to HTTP responses:

```typescript
class ServiceClass {
  static async serviceMethod(tenantContext: TenantContext, params: any) {
    // Validation errors
    if (!isValid(params)) {
      throw new ValidationError("Invalid parameters");
    }

    // Get Prisma client from tenant context
    const prisma = tenantContext.prisma;

    // Not found errors
    const record = await prisma.model.findUnique(...);
    if (!record) {
      throw new NotFoundError("Record not found");
    }

    // Authorization errors
    if (record.diagnosticCenterId !== tenantContext.diagnosticCenterId) {
      throw new UnauthorizedError("Access denied");
    }

    // Database errors propagate up
    return await prisma.model.update(...);
  }
}
```

### Error Preservation During Refactoring

Critical requirement: All error conditions must behave identically before and after refactoring:

- Same HTTP status codes
- Same error message formats
- Same error conditions trigger same responses
- No new errors introduced
- No existing errors removed

## Testing Strategy

### Manual Testing Approach

Phase 4 follows the same manual testing protocol as Phases 1-3:

**No Automated Tests**: This refactoring does not include writing automated tests. All validation is done through manual testing.

**10-Step Approval Workflow**: Each API refactoring follows this workflow:

1. Identify current API implementation and behavior
2. Extract database queries and business logic
3. Create service method with proper connection management
4. Update API route to call service method
5. Verify no raw DB queries remain in API route
6. Verify template compliance and import organization
7. Provide manual testing instructions
8. User performs manual testing
9. User approves or requests changes
10. Proceed to next API or iterate on feedback

**Testing Documentation**: For each refactored API, provide:

- Example HTTP requests (curl commands or REST client format)
- Expected responses with sample data
- Edge case scenarios to test
- Error condition scenarios to test

### Domain Checkpoints

After completing each domain, include a checkpoint:

- **Analytics & Reporting Checkpoint**: After refactoring all 2 APIs
- **Capacity & Schedule Management Checkpoint**: After refactoring all 9 APIs
- **Configuration & Integration Checkpoint**: After refactoring all 5 APIs
- **Conversation & Communication Checkpoint**: After refactoring all 2 APIs
- **Serviceable Areas & Geography Checkpoint**: After refactoring all 3 APIs
- **Test Catalog Management Checkpoint**: After refactoring all 2 APIs
- **User Management Checkpoint**: After refactoring all 4 APIs
- **Purchase Orders Checkpoint**: After refactoring all 2 APIs
- **WhatsApp Templates Checkpoint**: After refactoring all 3 APIs

At each checkpoint:

- Review all refactored APIs in the domain
- Verify template compliance across the domain
- Verify no raw DB queries remain
- Verify proper import organization (all imports at top)
- Verify proper connection management (single client per request)
- User performs comprehensive domain testing
- User approves before proceeding to next domain

### Verification Checklist

For each refactored API, verify:

- [ ] No Prisma client imports in API route file
- [ ] No database queries in API route file
- [ ] All database operations in service methods
- [ ] Tenant context used in all service methods
- [ ] API route follows api-template.ts structure
- [ ] Service method follows service-template.ts structure
- [ ] All imports at the beginning of file
- [ ] No code between import statements
- [ ] No database initialization between imports
- [ ] All fields referenced exist in Prisma schema
- [ ] Multi-write operations use transactions
- [ ] Error handling matches template patterns
- [ ] API contract unchanged (request/response schemas)
- [ ] Manual testing instructions provided
- [ ] Connection properly managed (single client per request)

### Testing Example Format

For each API, provide testing instructions like:

````markdown
### Testing GET /api/analytics

**Test 1: Get analytics data**

```bash
curl -X GET "http://localhost:3000/api/analytics?startDate=2024-01-01&endDate=2024-01-31" \
  -H "Authorization: Bearer {token}"
```

Expected: 200 OK with analytics data

**Test 2: Filter by date range**

```bash
curl -X GET "http://localhost:3000/api/analytics?startDate=2024-01-01&endDate=2024-01-15" \
  -H "Authorization: Bearer {token}"
```

Expected: 200 OK with filtered analytics

**Test 3: Unauthorized access**

```bash
curl -X GET "http://localhost:3000/api/analytics"
```

Expected: 401 Unauthorized

**Test 4: Invalid date format**

```bash
curl -X GET "http://localhost:3000/api/analytics?startDate=invalid" \
  -H "Authorization: Bearer {token}"
```

Expected: 400 Bad Request
````

## Implementation Notes

### Service Creation Guidelines

When creating new services:

1. **Follow Template Structure**: Use service-template.ts as the foundation
2. **Consistent Naming**: Use descriptive method names following existing patterns
3. **Parameter Patterns**: Accept tenant context as first parameter
4. **Return Types**: Use TypeScript types consistently
5. **Error Handling**: Use typed errors (ValidationError, NotFoundError, etc.)
6. **Transaction Patterns**: Use transactions for multi-step operations
7. **Import Organization**: All imports at the top, no code between imports

### Connection Management Guidelines

**Critical Rules**:

1. **Single Client Per Request**: Call getDiagnosticTenantContext() ONCE per request
2. **No Direct Instantiation**: Never create new PrismaClient() directly in services
3. **Use Tenant Context**: Always get Prisma client from tenantContext.prisma
4. **No Imports Between Code**: All imports at the top of files
5. **No Database Init in Imports**: No database initialization between import statements
6. **Connection Pooling**: Use Prisma's built-in connection pooling
7. **No Multiple Pools**: Don't create multiple connection pools for same database

### Import Organization Pattern (CRITICAL)

**Correct Pattern**:

```typescript
// ALL IMPORTS AT THE TOP
import { NextRequest, NextResponse } from "next/server";
import { getDiagnosticTenantContext } from "@/lib/tenant-context";
import { ServiceClass } from "@/services/service-class";

// NO CODE HERE - ONLY IMPORTS ABOVE THIS LINE

export async function GET(request: NextRequest) {
  // Implementation starts here
}
```

**Incorrect Pattern** (DO NOT DO THIS):

```typescript
import { NextRequest, NextResponse } from "next/server";

// ❌ NO CODE HERE
const someConfig = { ... };

import { getDiagnosticTenantContext } from "@/lib/tenant-context";

// ❌ NO DATABASE INITIALIZATION HERE
const prisma = new PrismaClient();

import { ServiceClass } from "@/services/service-class";
```

### Prisma Schema Verification

Before implementing any service method:

1. **Check Schema**: Open the Prisma schema file
2. **Verify Fields**: Confirm all fields you plan to use exist
3. **Check Relations**: Verify relationship names and types
4. **Check Types**: Ensure field types match your usage
5. **No Assumptions**: Never assume a field exists without checking

### Transaction Usage Guidelines

Use transactions when:

- Creating a record with related records (e.g., purchase order with line items)
- Updating multiple related records
- Deleting a record with cascading effects
- Any operation where partial completion would leave inconsistent state

Transaction pattern:

```typescript
await prisma.$transaction(async (tx) => {
  const order = await tx.purchaseOrder.create({...});
  const items = await tx.purchaseOrderItem.createMany({...});
  return { order, items };
});
```

### Tenant Context Guidelines

Every service method must:

1. Accept tenant context as a parameter
2. Get Prisma client from tenantContext.prisma (not create new client)
3. Include tenant filtering in all queries: `diagnosticCenterId: tenantContext.diagnosticCenterId`
4. Verify tenant ownership before updates/deletes
5. Associate tenant context with new records

### API Contract Preservation Guidelines

To ensure API contracts remain unchanged:

1. **Document Current Behavior**: Before refactoring, document exact request/response formats
2. **Preserve All Parameters**: Keep all query parameters, body fields, headers
3. **Preserve Response Structure**: Keep exact response field names and nesting
4. **Preserve Status Codes**: Keep exact HTTP status codes for all scenarios
5. **Preserve Error Messages**: Keep exact error message formats
6. **Test Edge Cases**: Verify edge cases behave identically

### Incremental Approach

Refactor one API at a time:

1. Complete full workflow for one API
2. Get user approval
3. Move to next API
4. Complete domain before moving to next domain
5. Checkpoint after each domain

This incremental approach allows for:

- Early detection of issues
- Course correction if needed
- Validation of patterns before scaling
- Reduced risk of large-scale problems
