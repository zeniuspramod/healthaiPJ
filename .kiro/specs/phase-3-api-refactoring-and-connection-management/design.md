# Design Document: Phase 3 API Refactoring and Connection Management

## Overview

Phase 3 addresses a production-critical database connection leak issue FIRST, then continues the API refactoring initiative. This phase has two major objectives in priority order:

**Priority 1: Connection Management (CRITICAL)** - Fix the "too many connections" error by implementing comprehensive connection management, monitoring, and leak detection. This must be completed before API refactoring to ensure all refactored code follows proper connection patterns.

**Priority 2: API Refactoring** - Refactor 18-22 critical APIs across five domains: Imaging Management (continuation from Phase 2), Lab Tests & Packages Management, Referring Providers & Vendors, Home Collection Management, and Queue Management. Building on Phase 1's success (13 APIs) and Phase 2's success (18 APIs), this phase creates new services (ImagingService enhancements, LabTestService, PackageService, ReferringProviderService, HomeCollectionService, QueueService) and verifies existing VendorService implementation.

The refactoring follows the same safety-first protocol as Phase 1 and Phase 2: no behavior changes, strict API contract preservation, manual testing with the 10-step approval workflow, and 100% template compliance. Each domain will be completed with a checkpoint before proceeding to the next.

## Architecture

### High-Level Structure

```
API Routes (HTTP Layer)
    ↓
Service Layer (Business Logic)
    ↓
Connection Management Layer (NEW)
    ↓
Prisma Client (Data Access)
    ↓
Database
```

### Connection Management Architecture (NEW)

```
┌─────────────────────────────────────────────────────┐
│                   API Request                        │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│         getDiagnosticTenantContext()                 │
│  - Returns cached Prisma client for tenant           │
│  - Singleton pattern per tenant per request          │
│  - Connection pool management                        │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│              Prisma Client Pool                      │
│  - Max 10 connections per pool                       │
│  - 20 second timeout                                 │
│  - Automatic idle connection cleanup                 │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│           Connection Monitoring                      │
│  - Track acquisition/release                         │
│  - Log connection lifecycle                          │
│  - Alert on high utilization                         │
│  - Detect leaks                                      │
└─────────────────────────────────────────────────────┘
```

### Service Creation Strategy

Phase 3 prioritizes connection management, then creates/enhances services for new domains:

**Connection Management (Priority 1)**:

- Audit all existing services for connection issues
- Configure Prisma client with connection pool limits
- Implement connection monitoring and health checks
- Fix identified connection leaks
- Establish proper connection patterns

**Service Creation/Enhancement (Priority 2)**:

- **ImagingServiceManagement**: Create service for managing imaging services catalog (similar to lab tests management)
- **LabTestService**: Create service with methods for list retrieval, single test retrieval, creation, and updates
- **PackageService**: Create service with methods for list retrieval and creation
- **ReferringProviderService**: Create service with methods for list retrieval, creation, and updates
- **VendorService**: Verify existing service implementation and ensure template compliance
- **HomeCollectionService**: Create service with methods for appointments, phlebotomist assignment, routes, samples, and metrics
- **QueueService**: Create service with methods for active queue, registration, collection, and imaging queue

### Domain Organization

**Connection Management Domain (PRIORITY 1 - MUST COMPLETE FIRST)**:

- Audit all service methods for connection usage
- Configure Prisma connection pool (max 10 connections, 20s timeout)
- Implement connection monitoring endpoint (/api/health/connections)
- Implement connection leak detection and alerting
- Fix identified connection leaks in existing services
- Establish connection lifecycle management patterns
- Load test to verify zero leaks

**Imaging Services Management (3-4 APIs)**:

- GET /api/imaging-services → ImagingServiceManagement.getImagingServices()
- GET /api/imaging-services/[id] → ImagingServiceManagement.getImagingServiceById()
- POST /api/imaging-services → ImagingServiceManagement.createImagingService()
- PUT /api/imaging-services/[id] → ImagingServiceManagement.updateImagingService()

**Lab Tests & Packages Management (6 APIs)**:

- GET /api/lab-tests → LabTestService.getLabTests()
- GET /api/lab-tests/[id] → LabTestService.getLabTestById()
- POST /api/lab-tests → LabTestService.createLabTest()
- PUT /api/lab-tests/[id] → LabTestService.updateLabTest()
- GET /api/packages → PackageService.getPackages()
- POST /api/packages → PackageService.createPackage()

**Referring Providers & Vendors (5 APIs)**:

- GET /api/referring-providers → ReferringProviderService.getReferringProviders()
- POST /api/referring-providers → ReferringProviderService.createReferringProvider()
- PUT /api/referring-providers/[id] → ReferringProviderService.updateReferringProvider()
- GET /api/vendors → Verify VendorService.getVendors() (already exists)
- POST /api/vendors → Verify VendorService.createVendor() (already exists)

**Home Collection Management (5 APIs)**:

- GET /api/home-collection/appointments → HomeCollectionService.getHomeCollectionAppointments()
- POST /api/home-collection/assign-phlebotomist → HomeCollectionService.assignPhlebotomist()
- GET /api/home-collection/routes → HomeCollectionService.getRoutes()
- POST /api/home-collection/samples → HomeCollectionService.collectSamples()
- GET /api/home-collection/metrics → HomeCollectionService.getMetrics()

**Queue Management (4 APIs)**:

- GET /api/queue/active → QueueService.getActiveQueue()
- POST /api/queue/register → QueueService.registerPatient()
- POST /api/queue/collect → QueueService.collectSample()
- GET /api/imaging-queue → QueueService.getImagingQueue()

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

### Connection Management Interface (NEW)

```typescript
interface ConnectionPoolConfig {
  maxConnections: 10;
  connectionTimeout: 20000; // 20 seconds
  idleTimeout: 60000; // 60 seconds
  logLevel: "info" | "warn" | "error";
}

interface ConnectionMetrics {
  activeConnections: number;
  idleConnections: number;
  totalConnections: number;
  utilizationPercentage: number;
  averageAcquisitionTime: number;
  longestHeldConnection: number;
}

interface ConnectionHealthCheck {
  status: "healthy" | "warning" | "critical";
  metrics: ConnectionMetrics;
  warnings: string[];
  timestamp: Date;
}
```

### Connection Monitoring Endpoint (NEW)

```typescript
// GET /api/health/connections
export async function GET(request: NextRequest) {
  try {
    const metrics = await ConnectionMonitor.getMetrics();
    const health = ConnectionMonitor.assessHealth(metrics);

    return NextResponse.json({
      status: health.status,
      metrics: health.metrics,
      warnings: health.warnings,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to retrieve connection health" },
      { status: 500 },
    );
  }
}
```

## Data Models

### Imaging Services Domain

Key entities from Prisma schema:

- ImagingService: Main imaging service/test entity (catalog of available imaging services)
- ImagingServiceCategory: Service categorization
- DiagnosticCenter: Tenant entity

Relationships:

- ImagingService → ImagingServiceCategory (many-to-one)
- ImagingService → DiagnosticCenter (many-to-one)

### Lab Test Domain

Key entities from Prisma schema:

- LabTest: Main lab test entity
- LabTestCategory: Test categorization
- DiagnosticCenter: Tenant entity

Relationships:

- LabTest → LabTestCategory (many-to-one)
- LabTest → DiagnosticCenter (many-to-one)

### Package Domain

Key entities from Prisma schema:

- Package: Test package entity
- PackageTest: Tests included in package
- LabTest: Individual tests
- DiagnosticCenter: Tenant entity

Relationships:

- Package → DiagnosticCenter (many-to-one)
- Package → PackageTest (one-to-many)
- PackageTest → LabTest (many-to-one)

### Referring Provider Domain

Key entities from Prisma schema:

- ReferringProvider: Provider entity
- DiagnosticCenter: Tenant entity

Relationships:

- ReferringProvider → DiagnosticCenter (many-to-one)

### Vendor Domain

Key entities from Prisma schema:

- Vendor: Vendor entity
- DiagnosticCenter: Tenant entity

Relationships:

- Vendor → DiagnosticCenter (many-to-one)

### Home Collection Domain

Key entities from Prisma schema:

- HomeCollectionAppointment: Appointment entity
- Phlebotomist: Phlebotomist entity
- Patient: Patient entity
- Sample: Sample entity
- DiagnosticCenter: Tenant entity

Relationships:

- HomeCollectionAppointment → Patient (many-to-one)
- HomeCollectionAppointment → Phlebotomist (many-to-one)
- HomeCollectionAppointment → DiagnosticCenter (many-to-one)
- Sample → HomeCollectionAppointment (many-to-one)

### Queue Domain

Key entities from Prisma schema:

- Queue: Queue entry entity
- Patient: Patient entity
- DiagnosticCenter: Tenant entity

Relationships:

- Queue → Patient (many-to-one)
- Queue → DiagnosticCenter (many-to-one)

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

_For any_ refactored API endpoint and any valid input combination (including all query parameters, request body fields, and headers), the response data, response schema, validation behavior, and data transformations should be identical to the behavior before refactoring.

**Validates: Requirements 1.5, 5.1, 5.2, 8.1**

### Property 2: Error Behavior Preservation

_For any_ refactored API endpoint and any error condition (invalid input, unauthorized access, not found, server error), the HTTP status code and error message format should be identical to the behavior before refactoring.

**Validates: Requirements 5.3**

### Property 3: Tenant Isolation

_For any_ service method that performs database operations (query, create, update, delete) and any tenant context, the operation should filter by tenant context, ensuring that query operations only return records belonging to the tenant, create operations associate new records with the tenant, and update/delete operations verify tenant ownership before modification.

**Validates: Requirements 1.11, 12.2, 12.3, 12.4, 12.5**

### Property 4: Transaction Atomicity

_For any_ service method that performs multiple database write operations (creates, updates, or deletes) and any failure condition during the transaction, all changes should be rolled back, ensuring no partial state persists in the database.

**Validates: Requirements 14.2**

### Property 5: Single Client Instance Per Request

_For any_ API request and any number of service method calls within that request, exactly one Prisma_Client instance should be used throughout the request lifecycle, with getDiagnosticTenantContext returning the same cached instance for the same tenant within a request.

**Validates: Requirements 16.1, 16.2, 18.2, 21.6**

### Property 6: Connection Cleanup on Success

_For any_ API request that completes successfully, all acquired database connections should be properly released after the response is sent, ensuring no connections remain held after request completion.

**Validates: Requirements 16.3, 18.3**

### Property 7: Connection Cleanup on Error

_For any_ API request that encounters an error (validation error, database error, or any exception), all acquired database connections should be properly released before the error response is sent, ensuring no connections leak during error conditions.

**Validates: Requirements 16.4, 18.4**

### Property 8: Connection Lifecycle Tracking

_For any_ API request that uses database connections, the system should track the connection acquisition time, release time, and total duration held, enabling monitoring and leak detection.

**Validates: Requirements 19.6**

### Property 9: Retry on Connection Timeout

_For any_ database operation that encounters a connection timeout error, the system should automatically retry the operation up to 3 times before returning an error to the client.

**Validates: Requirements 22.2**

### Property 10: Zero Connection Leaks Under Load

_For any_ load testing scenario with multiple concurrent requests, after all requests complete, the number of active database connections should return to the baseline (idle) level, demonstrating zero connection leaks.

**Validates: Requirements 24.3**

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

### Connection Error Handling (NEW)

```typescript
class ConnectionManager {
  static async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (error instanceof ConnectionTimeoutError && attempt < maxRetries) {
          // Log retry attempt
          console.warn(
            `Connection timeout, retrying (${attempt}/${maxRetries})...`,
          );
          // Wait before retry (exponential backoff)
          await new Promise((resolve) =>
            setTimeout(resolve, Math.pow(2, attempt) * 100),
          );
          continue;
        }

        if (error instanceof ConnectionPoolExhaustedError) {
          // Don't retry on pool exhaustion
          throw error;
        }

        throw error;
      }
    }

    throw lastError!;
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

Phase 3 follows the same manual testing protocol as Phase 1 and Phase 2:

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

### Connection Management Testing (NEW)

In addition to API refactoring testing, Phase 3 includes connection management testing:

**Connection Pool Testing**:

- Load testing with 100 concurrent requests
- Monitor connection pool utilization during load
- Verify connections are released after requests complete
- Verify no "too many connections" errors occur

**Connection Leak Testing**:

- Run sustained load for 5 minutes
- Monitor active connection count
- Verify connection count returns to baseline after load stops
- Check logs for connection leak warnings

**Connection Monitoring Testing**:

- Call /api/health/connections endpoint
- Verify metrics are accurate
- Verify warnings appear at appropriate thresholds
- Test under various load conditions

### Domain Checkpoints

After completing each domain, include a checkpoint:

- **Connection Management Checkpoint (PRIORITY 1)**: After implementing all connection management features - MUST COMPLETE BEFORE API REFACTORING
- **Imaging Services Management Checkpoint**: After refactoring all 3-4 imaging services APIs
- **Lab Tests & Packages Checkpoint**: After refactoring all 6 APIs
- **Referring Providers & Vendors Checkpoint**: After refactoring all 5 APIs
- **Home Collection Management Checkpoint**: After refactoring all 5 APIs
- **Queue Management Checkpoint**: After refactoring all 4 APIs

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

### Connection Management Verification Checklist (NEW)

For connection management implementation, verify:

- [ ] Prisma client configured with max 10 connections
- [ ] Connection timeout set to 20 seconds
- [ ] getDiagnosticTenantContext returns cached client
- [ ] No multiple client instantiations per request
- [ ] Connections released after successful requests
- [ ] Connections released after error conditions
- [ ] Connection health endpoint returns accurate metrics
- [ ] Warnings logged at 80% utilization
- [ ] Errors logged at 95% utilization
- [ ] Connection lifecycle tracked for all requests
- [ ] Retry logic implemented for timeouts
- [ ] Load testing shows zero connection leaks

### Testing Example Format

For each API, provide testing instructions like:

````markdown
### Testing GET /api/lab-tests

**Test 1: List all lab tests**

```bash
curl -X GET "http://localhost:3000/api/lab-tests" \
  -H "Authorization: Bearer {token}"
```

Expected: 200 OK with array of lab tests

**Test 2: Filter by category**

```bash
curl -X GET "http://localhost:3000/api/lab-tests?category=hematology" \
  -H "Authorization: Bearer {token}"
```

Expected: 200 OK with filtered array

**Test 3: Unauthorized access**

```bash
curl -X GET "http://localhost:3000/api/lab-tests"
```

Expected: 401 Unauthorized

**Test 4: Invalid filter parameter**

```bash
curl -X GET "http://localhost:3000/api/lab-tests?category=invalid" \
  -H "Authorization: Bearer {token}"
```

Expected: 400 Bad Request or empty array (depending on existing behavior)
````

### Connection Health Testing Example (NEW)

````markdown
### Testing GET /api/health/connections

**Test 1: Check connection health under normal load**

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

Expected: 200 OK with metrics showing healthy status

```json
{
  "status": "healthy",
  "metrics": {
    "activeConnections": 2,
    "idleConnections": 8,
    "totalConnections": 10,
    "utilizationPercentage": 20,
    "averageAcquisitionTime": 15,
    "longestHeldConnection": 250
  },
  "warnings": [],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Test 2: Check connection health under high load**

1. Start load testing tool with 50 concurrent requests
2. Call health endpoint during load

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

Expected: 200 OK with metrics showing higher utilization

```json
{
  "status": "warning",
  "metrics": {
    "activeConnections": 8,
    "idleConnections": 2,
    "totalConnections": 10,
    "utilizationPercentage": 80,
    "averageAcquisitionTime": 45,
    "longestHeldConnection": 1200
  },
  "warnings": ["Connection pool utilization above 80%"],
  "timestamp": "2024-01-15T10:35:00Z"
}
```

**Test 3: Verify connection cleanup after load**

1. Stop load testing
2. Wait 10 seconds
3. Call health endpoint

```bash
curl -X GET "http://localhost:3000/api/health/connections"
```

Expected: Metrics return to baseline (low utilization)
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

### Connection Management Guidelines (NEW)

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

- Creating a record with related records (e.g., package with tests)
- Updating multiple related records
- Deleting a record with cascading effects
- Any operation where partial completion would leave inconsistent state

Transaction pattern:

```typescript
await prisma.$transaction(async (tx) => {
  const package = await tx.package.create({...});
  const tests = await tx.packageTest.createMany({...});
  return { package, tests };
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

### Connection Monitoring Implementation (NEW)

Implement connection monitoring with these components:

1. **Metrics Collection**: Track connection acquisition, release, and duration
2. **Health Check Endpoint**: Expose /api/health/connections
3. **Warning Thresholds**: Log warnings at 80% utilization
4. **Critical Thresholds**: Log errors at 95% utilization
5. **Leak Detection**: Log potential leaks for connections held > 60 seconds
6. **Lifecycle Logging**: Log connection events with timestamps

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

### Connection Management Implementation Order (NEW)

Implement connection management in this order:

1. **Audit Phase**: Audit all existing services for connection issues
2. **Configuration Phase**: Configure Prisma client with connection limits
3. **Monitoring Phase**: Implement connection health endpoint
4. **Optimization Phase**: Fix identified connection leaks
5. **Testing Phase**: Load test and verify zero leaks

This phased approach ensures:

- Issues are identified before fixing
- Monitoring is in place before optimization
- Changes can be validated incrementally
- Risk is minimized
