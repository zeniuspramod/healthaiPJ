# Design Document: Phase 2 API Refactoring

## Overview

Phase 2 continues the API refactoring initiative by targeting 15-20 critical APIs across four domains: Lab Orders Management, Patient Management, Imaging Orders Management, and Appointments Management. This phase builds on Phase 1's proven approach, enhancing existing services (LabOrderService, PatientService, UnifiedAppointmentService) and creating ImagingOrderService where needed. The refactoring eliminates all raw database queries from API routes, centralizes business logic in the service layer, and maintains complete backward compatibility with existing API contracts.

The design follows the same safety-first protocol as Phase 1: no behavior changes, strict API contract preservation, manual testing with the 10-step approval workflow, and 100% template compliance. Each domain will be completed with a checkpoint before proceeding to the next, allowing for validation and course correction.

## Architecture

### High-Level Structure

```
API Routes (HTTP Layer)
    ↓
Service Layer (Business Logic)
    ↓
Prisma Client (Data Access)
    ↓
Database
```

### Service Enhancement Strategy

Unlike Phase 1 which created new services, Phase 2 enhances existing services and creates ImagingOrderService:

- **LabOrderService**: Add methods for list retrieval, single order retrieval, test updates, and cancellation
- **PatientService**: Add methods for list retrieval with search, single patient retrieval, and updates
- **ImagingOrderService**: Create service (if it doesn't exist) or enhance with methods for list retrieval, single order retrieval, creation, updates, and cancellation
- **UnifiedAppointmentService**: Complete the service by adding methods for list retrieval, single appointment retrieval, updates, and cancellation

### Domain Organization

**Lab Orders Management (5-7 APIs)**:

- GET /api/lab-orders → LabOrderService.getLabOrders()
- GET /api/lab-orders/[id] → LabOrderService.getLabOrderById()
- POST /api/lab-orders → May already use LabOrderService (verify and enhance if needed)
- PATCH /api/lab-orders/[id]/update-tests → LabOrderService.updateLabOrderTests()
- DELETE /api/lab-orders/[id] → LabOrderService.cancelLabOrder()

**Patient Management (3-4 APIs)**:

- GET /api/patients → PatientService.getPatients()
- GET /api/patients/[id] → PatientService.getPatientById()
- POST /api/patients → May already use PatientService (verify and enhance if needed)
- PUT /api/patients/[id] → PatientService.updatePatient()

**Imaging Orders Management (4-5 APIs)**:

- GET /api/imaging-orders → ImagingOrderService.getImagingOrders()
- GET /api/imaging-orders/[id] → ImagingOrderService.getImagingOrderById()
- POST /api/imaging-orders → ImagingOrderService.createImagingOrder()
- PATCH /api/imaging-orders/[id] → ImagingOrderService.updateImagingOrder()
- DELETE /api/imaging-orders/[id] → ImagingOrderService.cancelImagingOrder()

**Appointments Management (3-4 APIs)**:

- GET /api/appointments → UnifiedAppointmentService.getAppointments()
- POST /api/appointments → May partially use service (complete refactoring)
- GET /api/appointments/[id] → UnifiedAppointmentService.getAppointmentById()
- PUT /api/appointments/[id] → UnifiedAppointmentService.updateAppointment()
- DELETE /api/appointments/[id] → UnifiedAppointmentService.cancelAppointment()

## Components and Interfaces

### API Route Structure (api-template.ts)

Each API route follows this structure:

```typescript
export async function GET(request: NextRequest) {
  try {
    // 1. Extract and validate parameters
    const { searchParams } = new URL(request.url);
    const param = searchParams.get("param");

    // 2. Get tenant context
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

Each service method follows this structure:

```typescript
class ServiceClass {
  static async serviceMethod(
    tenantContext: TenantContext,
    params: MethodParams,
  ): Promise<ReturnType> {
    // 1. Validate inputs
    validateParams(params);

    // 2. Execute database operations with tenant filtering
    const result = await prisma.model.findMany({
      where: {
        diagnosticCenterId: tenantContext.diagnosticCenterId,
        // ... other filters
      },
      // ... includes, ordering, etc.
    });

    // 3. Transform and return data
    return transformResult(result);
  }
}
```

### Service Method Patterns

**List Retrieval Methods**:

- Accept filtering, pagination, and sorting parameters
- Apply tenant context filtering
- Support all existing query parameters
- Return paginated results when appropriate

**Single Record Retrieval Methods**:

- Accept record ID and tenant context
- Verify tenant ownership
- Include related data as needed
- Return null or throw error if not found

**Update Methods**:

- Accept record ID, update data, and tenant context
- Verify tenant ownership before update
- Use transactions for multi-step updates
- Return updated record

**Delete/Cancel Methods**:

- Accept record ID and tenant context
- Verify tenant ownership before deletion
- Use soft delete when appropriate
- Use transactions if cascading changes needed

## Data Models

### Lab Order Domain

Key entities from Prisma schema:

- LabOrder: Main order entity
- LabOrderTest: Tests associated with orders
- Patient: Patient information
- Doctor: Ordering physician
- DiagnosticCenter: Tenant entity

Relationships:

- LabOrder → Patient (many-to-one)
- LabOrder → Doctor (many-to-one)
- LabOrder → LabOrderTest (one-to-many)
- LabOrder → DiagnosticCenter (many-to-one)

### Patient Domain

Key entities from Prisma schema:

- Patient: Main patient entity
- DiagnosticCenter: Tenant entity
- LabOrder: Related lab orders
- ImagingOrder: Related imaging orders
- Appointment: Related appointments

Relationships:

- Patient → DiagnosticCenter (many-to-one)
- Patient → LabOrder (one-to-many)
- Patient → ImagingOrder (one-to-many)
- Patient → Appointment (one-to-many)

### Imaging Order Domain

Key entities from Prisma schema:

- ImagingOrder: Main imaging order entity
- ImagingOrderTest: Tests/scans associated with imaging orders
- Patient: Patient information
- Doctor: Ordering physician
- DiagnosticCenter: Tenant entity

Relationships:

- ImagingOrder → Patient (many-to-one)
- ImagingOrder → Doctor (many-to-one)
- ImagingOrder → ImagingOrderTest (one-to-many)
- ImagingOrder → DiagnosticCenter (many-to-one)

### Appointment Domain

Key entities from Prisma schema:

- Appointment: Main appointment entity
- Patient: Patient information
- Doctor: Assigned physician
- DiagnosticCenter: Tenant entity
- LabOrder: Related lab order (optional)
- ImagingOrder: Related imaging order (optional)

Relationships:

- Appointment → Patient (many-to-one)
- Appointment → Doctor (many-to-one)
- Appointment → DiagnosticCenter (many-to-one)
- Appointment → LabOrder (many-to-one, optional)
- Appointment → ImagingOrder (many-to-one, optional)

### Tenant Context Structure

```typescript
interface TenantContext {
  diagnosticCenterId: string;
  // ... other tenant-specific fields
}
```

All service methods must accept and use tenant context for data isolation.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: API Behavior Preservation

_For any_ refactored API endpoint and any valid input combination (including all query parameters, request body fields, and headers), the response data, response schema, validation behavior, authorization checks, and data transformations should be identical to the behavior before refactoring.

**Validates: Requirements 1.5, 2.4, 3.6, 4.5, 5.1, 5.2, 5.5, 8.1, 8.2, 8.3**

### Property 2: Error Behavior Preservation

_For any_ refactored API endpoint and any error condition (invalid input, unauthorized access, not found, server error), the HTTP status code and error message format should be identical to the behavior before refactoring.

**Validates: Requirements 5.3, 5.4**

### Property 3: Tenant Isolation

_For any_ service method that performs database operations (query, create, update, delete), the operation should filter by tenant context, ensuring that:

- Query operations only return records belonging to the tenant
- Create operations associate new records with the tenant
- Update operations verify tenant ownership before modification
- Delete operations verify tenant ownership before deletion

**Validates: Requirements 1.8, 2.7, 3.9, 4.8, 12.2, 12.3, 12.4, 12.5**

### Property 4: Schema Field Compliance

_For any_ service method or API route, all field references in database queries, response objects, and data transformations should reference ONLY fields that exist in the Prisma schema definition.

**Validates: Requirements 1.7, 2.6, 3.8, 4.7, 13.1, 13.2**

### Property 5: Transaction Usage for Multi-Write Operations

_For any_ service method that performs multiple database write operations (creates, updates, or deletes), the operations should be wrapped in a Prisma transaction to ensure atomicity, such that if any operation fails, all changes are rolled back.

**Validates: Requirements 1.6, 2.5, 3.7, 4.6, 14.1, 14.2, 14.5**

### Property 6: Service Method Consistency

_For any_ new service method added to an existing service class (LabOrderService, PatientService, UnifiedAppointmentService), the method signature, error handling patterns, parameter validation, and return type structure should follow the same patterns as existing methods in that service.

**Validates: Requirements 9.5, 9.6, 9.7**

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
  // Generic error
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
```

### Service Layer Error Handling

Service methods throw typed errors that API routes catch and convert to HTTP responses:

```typescript
class ServiceClass {
  static async serviceMethod(params) {
    // Validation errors
    if (!isValid(params)) {
      throw new ValidationError('Invalid parameters');
    }

    // Not found errors
    const record = await prisma.model.findUnique(...);
    if (!record) {
      throw new NotFoundError('Record not found');
    }

    // Authorization errors
    if (record.diagnosticCenterId !== tenantContext.diagnosticCenterId) {
      throw new UnauthorizedError('Access denied');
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

Phase 2 follows the same manual testing protocol as Phase 1:

**No Automated Tests**: This refactoring does not include writing automated tests. All validation is done through manual testing.

**10-Step Approval Workflow**: Each API refactoring follows this workflow:

1. Identify current API implementation and behavior
2. Extract database queries and business logic
3. Create/enhance service method
4. Update API route to call service method
5. Verify no raw DB queries remain in API route
6. Verify template compliance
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

- **Lab Orders Checkpoint**: After refactoring all 5-7 lab order APIs
- **Patient Management Checkpoint**: After refactoring all 3-4 patient APIs
- **Imaging Orders Checkpoint**: After refactoring all 4-5 imaging order APIs
- **Appointments Checkpoint**: After refactoring all 3-4 appointment APIs

At each checkpoint:

- Review all refactored APIs in the domain
- Verify template compliance across the domain
- Verify no raw DB queries remain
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
- [ ] All fields referenced exist in Prisma schema
- [ ] Multi-write operations use transactions
- [ ] Error handling matches template patterns
- [ ] API contract unchanged (request/response schemas)
- [ ] Manual testing instructions provided

### Testing Example Format

For each API, provide testing instructions like:

````markdown
### Testing GET /api/lab-orders

**Test 1: List all orders**

```bash
curl -X GET "http://localhost:3000/api/lab-orders" \
  -H "Authorization: Bearer {token}"
```
````

Expected: 200 OK with array of lab orders

**Test 2: Filter by status**

```bash
curl -X GET "http://localhost:3000/api/lab-orders?status=pending" \
  -H "Authorization: Bearer {token}"
```

Expected: 200 OK with filtered array

**Test 3: Unauthorized access**

```bash
curl -X GET "http://localhost:3000/api/lab-orders"
```

Expected: 401 Unauthorized

**Test 4: Invalid filter parameter**

```bash
curl -X GET "http://localhost:3000/api/lab-orders?status=invalid" \
  -H "Authorization: Bearer {token}"
```

Expected: 400 Bad Request or empty array (depending on existing behavior)

````

## Implementation Notes

### Service Enhancement Guidelines

When enhancing existing services:

1. **Review Existing Methods**: Study the patterns used in existing methods
2. **Match Signatures**: Use similar parameter and return type patterns
3. **Consistent Naming**: Follow the naming conventions of existing methods
4. **Same Error Handling**: Use the same error types and patterns
5. **Same Validation Approach**: Use similar validation patterns
6. **Same Transaction Patterns**: Use transactions consistently with existing methods

### Prisma Schema Verification

Before implementing any service method:

1. **Check Schema**: Open the Prisma schema file
2. **Verify Fields**: Confirm all fields you plan to use exist
3. **Check Relations**: Verify relationship names and types
4. **Check Types**: Ensure field types match your usage
5. **No Assumptions**: Never assume a field exists without checking

### Transaction Usage Guidelines

Use transactions when:
- Creating a record with related records (e.g., order with tests)
- Updating multiple related records
- Deleting a record with cascading effects
- Any operation where partial completion would leave inconsistent state

Transaction pattern:
```typescript
await prisma.$transaction(async (tx) => {
  const order = await tx.labOrder.create({...});
  const tests = await tx.labOrderTest.createMany({...});
  return { order, tests };
});
````

### Tenant Context Guidelines

Every service method must:

1. Accept tenant context as a parameter (or retrieve it if it's an API route)
2. Include tenant filtering in all queries: `diagnosticCenterId: tenantContext.diagnosticCenterId`
3. Verify tenant ownership before updates/deletes
4. Associate tenant context with new records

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
