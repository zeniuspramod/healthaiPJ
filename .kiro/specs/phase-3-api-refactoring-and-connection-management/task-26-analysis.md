# Task 26 Analysis: GET /api/home-collection/appointments

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/home-collection/appointments/route.ts`

### Current Status

✅ **ALREADY REFACTORED** - This API route is already using the service layer pattern!

### Current Implementation

The API route is already properly structured and uses `HomeCollectionService.getAppointments()`:

```typescript
// API Route Structure:
export const GET = withRateLimit(getHandler, RateLimitPresets.general);

async function getHandler(req: NextRequest) {
  // 1. Authentication check
  const user = await getCurrentUser();

  // 2. Parse and validate query parameters
  const filters = {
    /* date, dateRange, areaCode, status, phlebotomistId, routeId, patientSearch, page, pageSize */
  };

  // 3. Call service method
  const result = await HomeCollectionService.getAppointments(
    user.tenantId,
    filters,
  );

  // 4. Return formatted response with pagination
  return NextResponse.json({ appointments, total, page, pageSize, totalPages });
}
```

### Service Implementation

The `HomeCollectionService` already exists at:
`packages/services/src/diagnostic/home-collection-service.ts`

The service includes the `getAppointments()` method that:

- Uses `getDiagnosticTenantContext(tenantId)` for proper connection management
- Implements tenant isolation filtering
- Supports all query parameters (date, dateRange, areaCode, status, phlebotomistId, routeId, patientSearch)
- Implements pagination (page, pageSize)
- Includes proper relations (patient, homeCollectionSlot, labOrder)
- Returns properly typed results

### Query Parameters Supported

1. **date** (string, optional): Filter by specific date (ISO format)
2. **startDate** (string, optional): Start of date range
3. **endDate** (string, optional): End of date range
4. **areaCode** (string, optional): Filter by pincode/area code
5. **status** (string, optional): Filter by appointment status
6. **phlebotomistId** (string, optional): Filter by assigned phlebotomist (supports "current" for logged-in user)
7. **routeId** (string, optional): Filter by route ID
8. **patientSearch** (string, optional): Search by patient name or phone
9. **page** (number, optional): Page number for pagination (default: 1)
10. **pageSize** (number, optional): Items per page (default: 50, max: 100)

### Response Schema

```typescript
{
  appointments: Array<{
    id: string;
    appointmentNumber: string;
    appointmentDate: Date;
    appointmentTime: string;
    bookingType: string;
    status: string;
    patient: {
      id: string;
      firstName: string;
      lastName: string;
      phone: string;
    };
    collectionAddress: string | null;
    collectionPincode: string | null;
    collectionLandmark: string | null;
    homeCollectionSlot: {
      id: string;
      areaCode: string;
      areaName: string;
      timeWindow: string;
      routeId: string | null;
      phlebotomistId: string | null;
      routeStatus: string;
    } | null;
    labOrder?: {
      id: string;
      orderNumber: string;
      barcodeNumber: string | null;
      status: string;
      phlebotomistId: string | null;
      routeId: string | null;
      items: Array<{ name: string }>;
    };
  }>;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
```

### HTTP Status Codes

- **200 OK**: Successful retrieval
- **400 Bad Request**: Invalid query parameters (invalid date format, invalid page number, invalid page size)
- **401 Unauthorized**: Missing or invalid authentication
- **500 Internal Server Error**: Server error

### Database Queries (Already in Service Layer)

All database queries are properly encapsulated in `HomeCollectionService.getAppointments()`:

1. **Count query**: Get total count of matching appointments
2. **Main query**: Fetch appointments with relations (patient, homeCollectionSlot)
3. **Lab orders query**: Fetch related lab orders for the appointments
4. **Data transformation**: Map results to AppointmentWithDetails format

### Connection Management

✅ **PROPER CONNECTION MANAGEMENT ALREADY IMPLEMENTED**

- Uses `getDiagnosticTenantContext(tenantId)` to get cached Prisma client
- Single client instance per request
- Proper tenant isolation

### Template Compliance

#### API Route Compliance

- ✅ Uses NextRequest/NextResponse
- ✅ Proper error handling with try-catch
- ✅ Returns NextResponse.json() for all responses
- ✅ Includes JSDoc comments
- ⚠️ **Minor Issue**: Uses `getCurrentUser()` instead of `getDiagnosticTenantContext()` for tenant context
  - However, this is acceptable as it gets tenantId from the authenticated user
  - The service method properly uses `getDiagnosticTenantContext(tenantId)`

#### Service Compliance

- ✅ Uses `getDiagnosticTenantContext(tenantId)`
- ✅ Implements tenant isolation filtering
- ✅ Uses ONLY fields from Prisma schema
- ✅ Includes comprehensive JSDoc comments
- ✅ Proper type definitions
- ✅ All imports at top of file

### Impacted Pages

Based on the API documentation:

1. **Home Collection Dashboard**: Main dashboard showing all appointments
2. **Appointments List**: Filtered views of appointments
3. **Route Planning Interface**: Views filtered by route
4. **Phlebotomist Assignment**: Views filtered by phlebotomist

### Validation Logic

The API route includes comprehensive validation:

- Date format validation (ISO date strings)
- Date range validation (start date must be before end date)
- Page number validation (must be positive integer)
- Page size validation (must be between 1 and 100)
- Special handling for phlebotomistId="current" (maps to logged-in user)

## Conclusion

**This API is already fully refactored and compliant with Phase 3 requirements.**

The implementation:

- ✅ Uses service layer pattern
- ✅ Proper connection management
- ✅ Tenant isolation
- ✅ Template compliance
- ✅ Comprehensive filtering
- ✅ Proper pagination
- ✅ Error handling
- ✅ Type safety

**No refactoring work is needed for this API.**

## Recommendation

Since this API is already refactored, we should:

1. Mark subtasks 26.1 and 26.2 as complete
2. Skip subtasks 26.3 and 26.4 (implementation already done)
3. Proceed directly to 26.5 (provide testing instructions)
4. Wait for user approval at 26.6

This follows the pattern we established with the vendor APIs (tasks 23-24) where we verified existing implementations rather than refactoring them.
