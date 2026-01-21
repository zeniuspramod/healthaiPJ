# API Implementation Tasks - Home Collection Management

## Overview

This document contains all API endpoint implementation tasks. These can be worked on independently from UI development since the service layer is already complete.

**Dependencies:**

- ✅ Service layer complete (`HomeCollectionService`)
- ✅ Existing API patterns established
- ✅ Authentication and rate limiting utilities available

**Shared Package:** `@healthai/services`

- All service methods are ready to use
- No changes needed to shared packages

## API Tasks

### Task 7.3: Create POST /api/home-collection/routes endpoint

**Location:** `apps/diagnostic-center/app/api/home-collection/routes/route.ts`

**Requirements:**

- Validate request body (appointmentIds, phlebotomistId)
- Call `HomeCollectionService.createRoute()`
- Generate navigation URLs for each appointment (Google Maps format)
- Return route details with sequence
- Add authentication and rate limiting
- _Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

**Request Body:**

```typescript
{
  appointmentIds: string[]
  phlebotomistId: string
}
```

**Response:**

```typescript
{
  routeId: string;
  appointments: Array<{
    id: string;
    sequenceNumber: number;
    patientName: string;
    address: string;
    estimatedArrival: string;
    navigationUrl: string; // Google Maps: https://www.google.com/maps/dir/?api=1&destination={address}
  }>;
}
```

**Navigation URL Format:**

```typescript
const navigationUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(appointment.collectionAddress)}`;
```

---

### Task 7.4: Create PATCH /api/home-collection/status endpoint

**Location:** `apps/diagnostic-center/app/api/home-collection/status/route.ts`

**Requirements:**

- Validate request body (appointmentId, status, barcodeNumber, cancellationReason)
- Call `HomeCollectionService.updateCollectionStatus()`
- Queue patient notification based on status (use existing notification patterns)
- Return updated appointment and lab order
- Add authentication and rate limiting
- _Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 11.2, 11.3, 11.4_

**Request Body:**

```typescript
{
  appointmentId: string
  status: 'scheduled' | 'en_route' | 'collected' | 'cancelled'
  barcodeNumber?: string  // Required for 'collected' status
  cancellationReason?: string  // Required for 'cancelled' status
}
```

**Response:**

```typescript
{
  success: boolean
  appointment: AppointmentWithDetails
  labOrder?: {
    id: string
    orderNumber: string
    barcodeNumber: string | null
    status: string
  }
}
```

**Notification Logic:**

```typescript
// Queue notification based on status
if (status === "en_route") {
  // Queue "On the way" notification
}
if (status === "collected") {
  // Queue "Sample collected" notification with barcode
}
if (status === "cancelled") {
  // Queue cancellation notification with reason
}
```

---

### Task 7.5: Create POST /api/home-collection/samples/submit endpoint

**Location:** `apps/diagnostic-center/app/api/home-collection/samples/submit/route.ts`

**Requirements:**

- Validate request body (labOrderIds)
- Call `HomeCollectionService.submitSamples()`
- Queue notification to lab staff (optional - can be added later)
- Return submission receipt
- Add authentication and rate limiting
- _Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

**Request Body:**

```typescript
{
  labOrderIds: string[]
}
```

**Response:**

```typescript
{
  submissionId: string;
  count: number;
  samples: Array<{
    orderNumber: string;
    barcodeNumber: string;
    patientName: string;
    tests: string[];
  }>;
}
```

---

### Task 7.6: Create POST /api/home-collection/samples/receive endpoint

**Location:** `apps/diagnostic-center/app/api/home-collection/samples/receive/route.ts`

**Requirements:**

- Validate request body (barcodeNumber, receivedBy)
- Call `HomeCollectionService.receiveSample()`
- Return sample details and reception confirmation
- Add authentication and rate limiting
- _Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

**Request Body:**

```typescript
{
  barcodeNumber: string;
}
```

**Response:**

```typescript
{
  success: boolean
  sample: {
    id: string
    barcodeNumber: string
    orderNumber: string
    patientName: string
    tests: string[]
    receivedAt: string
    status: string
  }
}
```

**Note:** `receivedBy` should be extracted from the authenticated user session.

---

### Task 7.8: Create GET /api/home-collection/metrics endpoint

**Location:** `apps/diagnostic-center/app/api/home-collection/metrics/route.ts`

**Requirements:**

- Parse query parameters (startDate, endDate, areaCode, phlebotomistId)
- Call `HomeCollectionService.getMetrics()`
- Return formatted metrics response
- Add authentication and rate limiting
- _Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

**Query Parameters:**

- `startDate`: ISO date string (required)
- `endDate`: ISO date string (required)
- `areaCode`: string (optional)
- `phlebotomistId`: string (optional)

**Response:**

```typescript
{
  totalCollections: number;
  completedCollections: number;
  cancelledCollections: number;
  cancellationRate: number;
  averageCollectionsPerRoute: number;
  averageTimePerCollection: number;
  phlebotomistPerformance: Array<{
    phlebotomistId: string;
    name: string;
    collectionsCompleted: number;
    averageTime: number;
  }>;
  statusBreakdown: {
    scheduled: number;
    en_route: number;
    collected: number;
    completed: number;
    cancelled: number;
  }
  areaBreakdown: Array<{
    areaCode: string;
    areaName: string;
    totalCollections: number;
    completedCollections: number;
  }>;
}
```

---

## Testing Tasks

### Task 7.9: Write unit tests for all API endpoints

**Test Files to Create:**

- `apps/diagnostic-center/__tests__/api/home-collection/routes.test.ts`
- `apps/diagnostic-center/__tests__/api/home-collection/status.test.ts`
- `apps/diagnostic-center/__tests__/api/home-collection/samples-submit.test.ts`
- `apps/diagnostic-center/__tests__/api/home-collection/samples-receive.test.ts`
- `apps/diagnostic-center/__tests__/api/home-collection/metrics.test.ts`

**Test Coverage:**

- Authentication and authorization
- Request validation (missing fields, invalid formats)
- Error responses (404, 400, 500)
- Response format validation
- Success scenarios

**Example Test Pattern:**

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { POST } from "../route";

describe("POST /api/home-collection/routes", () => {
  it("should create route successfully", async () => {
    // Test implementation
  });

  it("should return 401 if not authenticated", async () => {
    // Test implementation
  });

  it("should return 400 if appointmentIds missing", async () => {
    // Test implementation
  });

  it("should return 400 if phlebotomistId missing", async () => {
    // Test implementation
  });
});
```

---

## Implementation Notes

### Authentication Pattern

All endpoints should use the existing authentication pattern:

```typescript
import { getCurrentUser } from "@/lib/auth";

const user = await getCurrentUser();
if (!user || !user.tenantId) {
  return new NextResponse("Unauthorized", { status: 401 });
}
```

### Rate Limiting Pattern

Use existing rate limiting utilities:

```typescript
import { withRateLimit, RateLimitPresets } from "@healthai/services";

export const POST = withRateLimit(postHandler, RateLimitPresets.general);
```

### Error Handling Pattern

```typescript
try {
  // Implementation
} catch (error: any) {
  console.error("Error description:", error);
  return NextResponse.json(
    { error: error.message || "Internal server error" },
    { status: 500 },
  );
}
```

### Validation Pattern

Use Zod for request validation:

```typescript
import { z } from "zod";

const schema = z.object({
  appointmentIds: z.array(z.string()).min(1),
  phlebotomistId: z.string().min(1),
});

const validation = schema.safeParse(body);
if (!validation.success) {
  return NextResponse.json(
    { error: "Validation error", details: validation.error.errors },
    { status: 400 },
  );
}
```

---

## Reference Examples

**Existing API Endpoints to Reference:**

- `apps/diagnostic-center/app/api/home-collection/appointments/route.ts` - GET pattern
- `apps/diagnostic-center/app/api/home-collection/assign-phlebotomist/route.ts` - POST pattern
- `apps/diagnostic-center/app/api/home-collection/slots/bulk/route.ts` - Validation pattern

**Service Methods Available:**

- `HomeCollectionService.createRoute(tenantId, appointmentIds, phlebotomistId)`
- `HomeCollectionService.updateCollectionStatus(tenantId, appointmentId, status, metadata)`
- `HomeCollectionService.submitSamples(tenantId, labOrderIds)`
- `HomeCollectionService.receiveSample(tenantId, barcodeNumber, receivedBy)`
- `HomeCollectionService.getMetrics(tenantId, filters)`

---

## Completion Checklist

- [x] Task 7.3: POST /api/home-collection/routes
- [x] Task 7.4: PATCH /api/home-collection/status
- [x] Task 7.5: POST /api/home-collection/samples/submit
- [x] Task 7.6: POST /api/home-collection/samples/receive
- [x] Task 7.8: GET /api/home-collection/metrics
- [x] Task 7.9: Unit tests for all endpoints
- [x] All tests passing ✅
- [x] API documentation updated ✅

---

## Notes

- All service methods are already implemented and tested
- No changes needed to shared packages
- Follow existing patterns from implemented endpoints
- Use existing authentication, rate limiting, and error handling utilities
- Test each endpoint thoroughly before marking complete
