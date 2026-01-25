# Task 19.1 Analysis: GET /api/appointments

## Current Implementation Analysis

### File Location

`apps/diagnostic-center/app/api/appointments/route.ts`

### Current Implementation Status

✅ **ALREADY USING SERVICE LAYER** - The GET endpoint is already using `UnifiedAppointmentService.getAppointments()`

### Current Code Structure

```typescript
async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const status = searchParams.get("status");
    const bookingType = searchParams.get("bookingType");
    const limit = searchParams.get("limit");

    // Parse filters
    const filters: any = {};

    if (dateParam) {
      const [year, month, day] = dateParam.split("-").map(Number);
      filters.date = new Date(year, month - 1, day);
    }

    if (status) {
      filters.status = status;
    } else {
      // By default, show scheduled and confirmed appointments
      filters.status = ["scheduled", "confirmed"];
    }

    if (bookingType) {
      filters.bookingType = bookingType;
    }

    if (limit) {
      filters.limit = parseInt(limit, 10);
    }

    // Use UnifiedAppointmentService
    const appointments = await UnifiedAppointmentService.getAppointments(
      user.tenantId,
      filters,
    );

    return NextResponse.json(appointments, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("Error fetching appointments:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
```

### Service Method Analysis

The `UnifiedAppointmentService.getAppointments()` method already exists and is fully implemented:

**Location**: `packages/services/src/diagnostic/unified-appointment-service.ts`

**Method Signature**:

```typescript
static async getAppointments(
  tenantId: string,
  filters?: {
    date?: Date;
    status?: string | string[];
    patientId?: string;
    bookingType?: string | string[]; // Filter by booking type
    limit?: number;
  },
)
```

**Implementation Details**:

- ✅ Accepts tenant context (tenantId)
- ✅ Supports all filter parameters (date, status, patientId, bookingType, limit)
- ✅ Uses tenant isolation filtering (`where.tenantId`)
- ✅ Uses ONLY Prisma schema fields
- ✅ Includes patient relation with proper field selection
- ✅ Orders by appointmentDate and appointmentTime
- ✅ Supports limit parameter

### Query Parameters Documented

1. **date** (optional): Filter by appointment date in format "YYYY-MM-DD"
   - Parsed into Date object with local timezone handling
   - Filters appointments for the entire day (00:00:00 to 23:59:59)

2. **status** (optional): Filter by appointment status
   - Single value or array of values
   - Default: ["scheduled", "confirmed"] if not provided
   - Valid values: "scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"

3. **bookingType** (optional): Filter by booking type
   - Single value or array of values
   - Valid values: "scheduled", "walk_in", "home_collection"

4. **limit** (optional): Limit number of results
   - Integer value
   - Applied via Prisma `take` parameter

### Response Schema

Returns array of appointments with:

- All Appointment model fields
- Nested patient object with selected fields:
  - id
  - firstName
  - lastName
  - phone
  - email
  - mrn

### Prisma Schema Fields Verified

All fields used in the service method exist in the Prisma schema:

- ✅ tenantId
- ✅ appointmentDate
- ✅ appointmentTime
- ✅ status
- ✅ bookingType
- ✅ patientId
- ✅ patient relation

### Issues Identified

#### 1. Template Compliance Issues

**API Route Issues**:

- ❌ Missing validation schemas (Section 1)
- ❌ Missing type definitions (Section 2)
- ❌ Using `new NextResponse()` instead of `NextResponse.json()` for errors
- ❌ Error handling doesn't follow template pattern
- ❌ Missing comprehensive JSDoc comments
- ❌ Handler function not properly documented

**Service Method Issues**:

- ✅ Service method is well-structured
- ✅ Follows service patterns
- ✅ Has JSDoc comments
- ⚠️ Could benefit from more detailed JSDoc

#### 2. Raw Database Queries

- ✅ **NO RAW DATABASE QUERIES** in API route
- ✅ All database operations are in the service layer

### Impacted Pages

Based on the API usage:

1. **Appointments List Page** - Main appointments dashboard
2. **Calendar View** - Date-filtered appointment views
3. **Patient Details** - Patient-specific appointment history
4. **Home Collection Dashboard** - Filtered by bookingType="home_collection"

## Refactoring Requirements

### What Needs to Change

1. **API Route Refactoring**:
   - Add validation schemas (Section 1)
   - Add type definitions (Section 2)
   - Update error handling to use `NextResponse.json()`
   - Add comprehensive JSDoc comments
   - Ensure all 5 template sections are present

2. **Service Method Enhancement**:
   - Service method is already complete and functional
   - Only minor JSDoc improvements needed

### What Should NOT Change

1. **API Contract**:
   - ✅ Keep all query parameters (date, status, bookingType, limit)
   - ✅ Keep response structure (array of appointments with patient)
   - ✅ Keep default status behavior (["scheduled", "confirmed"])
   - ✅ Keep cache headers
   - ✅ Keep rate limiting

2. **Business Logic**:
   - ✅ Keep date parsing logic (local timezone handling)
   - ✅ Keep default status filtering
   - ✅ Keep ordering (appointmentDate, appointmentTime)

## Summary

This is a **TEMPLATE COMPLIANCE REFACTORING** rather than a service layer migration. The API is already using the service layer correctly, but needs to be updated to follow the api-template.ts structure exactly.

**Key Points**:

- ✅ Service layer already in use
- ✅ No raw database queries
- ✅ Tenant isolation working correctly
- ❌ Template compliance needs improvement
- ✅ API contract preservation is straightforward

**Effort Level**: LOW - Only template structure updates needed, no business logic changes required.
