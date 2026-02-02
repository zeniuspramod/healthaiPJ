# API Design Standards

**Purpose:** Establish consistent API design patterns for dental portal

**Last Updated:** 2026-02-01

---

## API Design Principles

1. **RESTful** - Follow REST conventions
2. **Versioned** - All APIs under `/api/v1/`
3. **Consistent** - Predictable patterns across all endpoints
4. **Secure** - Authentication and authorization on all routes
5. **Validated** - Input validation using Zod schemas
6. **Documented** - OpenAPI/Swagger documentation
7. **Performant** - Response time < 200ms (p95)
8. **Cached** - Appropriate cache headers

---

## URL Structure

### Base Pattern

```
/api/v{version}/{resource}/{id?}/{sub-resource?}/{sub-id?}
```

### Examples

```
GET    /api/v1/patients                    # List patients
GET    /api/v1/patients/{id}               # Get patient
POST   /api/v1/patients                    # Create patient
PUT    /api/v1/patients/{id}               # Update patient
DELETE /api/v1/patients/{id}               # Delete patient

GET    /api/v1/patients/{id}/appointments  # List patient's appointments
POST   /api/v1/patients/{id}/appointments  # Create appointment for patient

GET    /api/v1/appointments                # List all appointments
GET    /api/v1/appointments/{id}           # Get appointment
PUT    /api/v1/appointments/{id}/status    # Update appointment status
```

---

## HTTP Methods

### Standard CRUD Operations

| Method | Purpose                 | Idempotent | Safe   |
| ------ | ----------------------- | ---------- | ------ |
| GET    | Retrieve resource(s)    | ✅ Yes     | ✅ Yes |
| POST   | Create new resource     | ❌ No      | ❌ No  |
| PUT    | Update entire resource  | ✅ Yes     | ❌ No  |
| PATCH  | Update partial resource | ❌ No      | ❌ No  |
| DELETE | Remove resource         | ✅ Yes     | ❌ No  |

### Usage Guidelines

```typescript
// ✅ CORRECT: GET for retrieval
GET /api/v1/patients?status=active&page=1&limit=20

// ✅ CORRECT: POST for creation
POST /api/v1/patients
Body: { firstName: "John", lastName: "Doe", ... }

// ✅ CORRECT: PUT for full update
PUT /api/v1/patients/123
Body: { firstName: "John", lastName: "Smith", ... } // All fields

// ✅ CORRECT: PATCH for partial update
PATCH /api/v1/patients/123
Body: { phone: "+1234567890" } // Only changed fields

// ✅ CORRECT: DELETE for removal
DELETE /api/v1/patients/123

// ❌ INCORRECT: GET with side effects
GET /api/v1/patients/123/send-reminder  // Should be POST

// ❌ INCORRECT: POST for updates
POST /api/v1/patients/123/update  // Should be PUT or PATCH
```

---

## Request Format

### Query Parameters

```typescript
// Filtering
GET /api/v1/patients?status=active&gender=male

// Pagination
GET /api/v1/patients?page=1&limit=20

// Sorting
GET /api/v1/patients?sortBy=lastName&order=asc

// Search
GET /api/v1/patients?search=john

// Field selection
GET /api/v1/patients?fields=id,firstName,lastName

// Includes (related data)
GET /api/v1/patients?include=appointments,toothCharts

// Date ranges
GET /api/v1/appointments?startDate=2026-02-01&endDate=2026-02-28
```

### Request Body

```typescript
// ✅ CORRECT: JSON format
POST /api/v1/patients
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-01",
  "phone": "+1234567890",
  "email": "john.doe@example.com",
  "gender": "male"
}

// ✅ CORRECT: Nested objects
POST /api/v1/appointments
{
  "patientId": "patient-123",
  "providerId": "provider-456",
  "startTime": "2026-02-15T10:00:00Z",
  "duration": 60,
  "procedures": [
    { "code": "D0120", "toothNumber": 8 },
    { "code": "D0274", "toothNumber": 8 }
  ]
}

// ❌ INCORRECT: Form data for complex objects
Content-Type: application/x-www-form-urlencoded
firstName=John&lastName=Doe&...
```

---

## Response Format

### Success Responses

```typescript
// Single resource
{
  "id": "patient-123",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-01",
  "phone": "+1234567890",
  "email": "john.doe@example.com",
  "gender": "male",
  "createdAt": "2026-02-01T10:00:00Z",
  "updatedAt": "2026-02-01T10:00:00Z"
}

// List of resources with pagination
{
  "data": [
    { "id": "patient-123", ... },
    { "id": "patient-456", ... }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}

// Creation response
{
  "id": "patient-123",
  "message": "Patient created successfully",
  ...
}

// Update response
{
  "id": "patient-123",
  "message": "Patient updated successfully",
  ...
}

// Deletion response
{
  "id": "patient-123",
  "message": "Patient deleted successfully"
}
```

### Error Responses

```typescript
// Validation error (400)
{
  "error": "Validation error",
  "details": [
    {
      "field": "phone",
      "message": "Invalid phone number format"
    },
    {
      "field": "dateOfBirth",
      "message": "Date of birth cannot be in the future"
    }
  ]
}

// Unauthorized (401)
{
  "error": "Unauthorized",
  "message": "Authentication required"
}

// Forbidden (403)
{
  "error": "Forbidden",
  "message": "Insufficient permissions to access this resource"
}

// Not found (404)
{
  "error": "Not found",
  "message": "Patient not found",
  "resourceId": "patient-123"
}

// Conflict (409)
{
  "error": "Conflict",
  "message": "Appointment time slot already booked",
  "conflictingResource": "appointment-789"
}

// Server error (500)
{
  "error": "Internal server error",
  "message": "An unexpected error occurred",
  "requestId": "req-abc123"  // For debugging
}
```

---

## Status Codes

### Standard Status Codes

| Code | Meaning               | Usage                                               |
| ---- | --------------------- | --------------------------------------------------- |
| 200  | OK                    | Successful GET, PUT, PATCH, DELETE                  |
| 201  | Created               | Successful POST (resource created)                  |
| 204  | No Content            | Successful DELETE (no response body)                |
| 400  | Bad Request           | Validation error, malformed request                 |
| 401  | Unauthorized          | Missing or invalid authentication                   |
| 403  | Forbidden             | Authenticated but insufficient permissions          |
| 404  | Not Found             | Resource doesn't exist                              |
| 409  | Conflict              | Resource conflict (duplicate, constraint violation) |
| 422  | Unprocessable Entity  | Semantic validation error                           |
| 429  | Too Many Requests     | Rate limit exceeded                                 |
| 500  | Internal Server Error | Unexpected server error                             |
| 503  | Service Unavailable   | Temporary unavailability                            |

### Usage Examples

```typescript
// 200 OK - Successful retrieval
return NextResponse.json(patient, { status: 200 });

// 201 Created - Resource created
return NextResponse.json(
  { id: patient.id, message: "Patient created" },
  { status: 201 },
);

// 400 Bad Request - Validation error
return NextResponse.json(
  { error: "Validation error", details: errors },
  { status: 400 },
);

// 401 Unauthorized - Not authenticated
return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// 404 Not Found - Resource doesn't exist
return NextResponse.json({ error: "Patient not found" }, { status: 404 });

// 409 Conflict - Duplicate resource
return NextResponse.json(
  { error: "Patient with this email already exists" },
  { status: 409 },
);

// 500 Internal Server Error - Unexpected error
return NextResponse.json({ error: "Internal server error" }, { status: 500 });
```

---

## Authentication & Authorization

### Authentication Header

```typescript
// JWT Bearer token
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

// API route implementation
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  // Proceed with authenticated request
}
```

### Role-Based Access Control

```typescript
// Check user roles
export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only admins can delete patients
  if (!user.roles.includes("admin")) {
    return NextResponse.json(
      { error: "Insufficient permissions" },
      { status: 403 },
    );
  }

  // Proceed with deletion
}
```

### Tenant Isolation

```typescript
// Always enforce tenant isolation
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();

  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // CRITICAL: Always filter by tenantId
  const patients = await DentalPatientService.findMany(user.tenantId);

  return NextResponse.json(patients);
}
```

---

## Rate Limiting

### Rate Limit Presets

```typescript
// From @healthai/services
export const RateLimitPresets = {
  general: { requests: 60, window: "1m" }, // 60 req/min
  userManagement: { requests: 30, window: "1m" }, // 30 req/min
  strict: { requests: 10, window: "1m" }, // 10 req/min
  ai: { requests: 5, window: "1m" }, // 5 req/min (expensive)
};

// Apply rate limiting
export const GET = withRateLimit(getHandler, RateLimitPresets.general);

export const POST = withRateLimit(
  createHandler,
  RateLimitPresets.userManagement,
);
```

### Rate Limit Headers

```typescript
// Response headers
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1706788800

// When rate limit exceeded (429)
{
  "error": "Too many requests",
  "message": "Rate limit exceeded. Try again in 30 seconds",
  "retryAfter": 30
}
```

---

## Pagination

### Cursor-Based Pagination (Recommended)

```typescript
// Request
GET /api/v1/patients?cursor=patient-123&limit=20

// Response
{
  "data": [...],
  "pagination": {
    "nextCursor": "patient-456",
    "prevCursor": "patient-100",
    "hasNext": true,
    "hasPrev": true,
    "limit": 20
  }
}

// Implementation
async function findMany(
  tenantId: string,
  cursor?: string,
  limit: number = 20
) {
  const { db } = await getDentalTenantContext(tenantId);

  const patients = await db.patient.findMany({
    where: { tenantId },
    take: limit + 1, // Fetch one extra to check if there's more
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    orderBy: { createdAt: 'desc' }
  });

  const hasNext = patients.length > limit;
  const data = hasNext ? patients.slice(0, -1) : patients;

  return {
    data,
    pagination: {
      nextCursor: hasNext ? data[data.length - 1].id : null,
      hasNext
    }
  };
}
```

### Offset-Based Pagination (Simple Lists)

```typescript
// Request
GET /api/v1/patients?page=1&limit=20

// Response
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}

// Implementation
async function findMany(
  tenantId: string,
  page: number = 1,
  limit: number = 20
) {
  const { db } = await getDentalTenantContext(tenantId);

  const [data, total] = await Promise.all([
    db.patient.findMany({
      where: { tenantId },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    db.patient.count({ where: { tenantId } })
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1
    }
  };
}
```

---

## Filtering & Sorting

### Filtering

```typescript
// Multiple filters
GET /api/v1/patients?status=active&gender=male&ageMin=18&ageMax=65

// Implementation
interface IPatientFilters {
  status?: 'active' | 'inactive';
  gender?: 'male' | 'female' | 'other';
  ageMin?: number;
  ageMax?: number;
  search?: string;
}

async function findMany(
  tenantId: string,
  filters: IPatientFilters
) {
  const { db } = await getDentalTenantContext(tenantId);

  const where: any = { tenantId };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.gender) {
    where.gender = filters.gender;
  }

  if (filters.ageMin || filters.ageMax) {
    const now = new Date();
    where.dateOfBirth = {};

    if (filters.ageMin) {
      const maxDate = new Date(now.getFullYear() - filters.ageMin, now.getMonth(), now.getDate());
      where.dateOfBirth.lte = maxDate;
    }

    if (filters.ageMax) {
      const minDate = new Date(now.getFullYear() - filters.ageMax, now.getMonth(), now.getDate());
      where.dateOfBirth.gte = minDate;
    }
  }

  if (filters.search) {
    where.OR = [
      { firstName: { contains: filters.search, mode: 'insensitive' } },
      { lastName: { contains: filters.search, mode: 'insensitive' } },
      { email: { contains: filters.search, mode: 'insensitive' } }
    ];
  }

  return db.patient.findMany({ where });
}
```

### Sorting

```typescript
// Single field sort
GET /api/v1/patients?sortBy=lastName&order=asc

// Multiple field sort
GET /api/v1/patients?sortBy=lastName,firstName&order=asc,asc

// Implementation
async function findMany(
  tenantId: string,
  sortBy: string = 'createdAt',
  order: 'asc' | 'desc' = 'desc'
) {
  const { db } = await getDentalTenantContext(tenantId);

  const orderBy: any = {};
  orderBy[sortBy] = order;

  return db.patient.findMany({
    where: { tenantId },
    orderBy
  });
}
```

---

## Caching

### Cache Headers

```typescript
// No cache (default for authenticated endpoints)
return NextResponse.json(data, {
  headers: {
    "Cache-Control": "no-store, no-cache, must-revalidate",
  },
});

// Short cache (1 minute)
return NextResponse.json(data, {
  headers: {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
  },
});

// Long cache (1 hour)
return NextResponse.json(data, {
  headers: {
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
  },
});

// Immutable (never changes)
return NextResponse.json(data, {
  headers: {
    "Cache-Control": "public, max-age=31536000, immutable",
  },
});
```

### ETags

```typescript
// Generate ETag from data
import { createHash } from "crypto";

function generateETag(data: any): string {
  const hash = createHash("md5").update(JSON.stringify(data)).digest("hex");
  return `"${hash}"`;
}

// Use ETag
export async function GET(req: NextRequest) {
  const data = await fetchData();
  const etag = generateETag(data);

  // Check if client has cached version
  const clientETag = req.headers.get("if-none-match");
  if (clientETag === etag) {
    return new NextResponse(null, { status: 304 }); // Not Modified
  }

  return NextResponse.json(data, {
    headers: {
      ETag: etag,
      "Cache-Control": "public, max-age=60",
    },
  });
}
```

---

## Versioning

### URL Versioning (Recommended)

```typescript
// Version in URL
/api/v1/patients
/api/v2/patients

// File structure
apps/dental/app/api/
├── v1/
│   ├── patients/
│   │   └── route.ts
│   └── appointments/
│       └── route.ts
└── v2/
    ├── patients/
    │   └── route.ts
    └── appointments/
        └── route.ts
```

### Breaking Changes

```typescript
// v1 - Original
GET /api/v1/patients
Response: {
  "id": "123",
  "name": "John Doe",  // Single field
  ...
}

// v2 - Breaking change (split name field)
GET /api/v2/patients
Response: {
  "id": "123",
  "firstName": "John",  // Split into two fields
  "lastName": "Doe",
  ...
}

// Maintain v1 for backward compatibility
// Deprecate v1 after 6 months
// Remove v1 after 12 months
```

---

## Error Handling

### Standard Error Format

```typescript
interface IAPIError {
  error: string;           // Error type
  message: string;         // Human-readable message
  details?: any[];         // Validation errors
  requestId?: string;      // For debugging
  timestamp?: string;      // When error occurred
}

// Example
{
  "error": "Validation error",
  "message": "Invalid patient data",
  "details": [
    {
      "field": "phone",
      "message": "Invalid phone number format",
      "value": "123"
    }
  ],
  "requestId": "req-abc123",
  "timestamp": "2026-02-01T10:00:00Z"
}
```

### Error Handling Pattern

```typescript
export async function POST(req: NextRequest) {
  try {
    // 1. Authentication
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Authentication required" },
        { status: 401 },
      );
    }

    // 2. Validation
    const body = await req.json();
    const validation = CreatePatientSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          message: "Invalid patient data",
          details: validation.error.errors,
        },
        { status: 400 },
      );
    }

    // 3. Business logic
    const patient = await DentalPatientService.create(
      user.tenantId,
      validation.data,
    );

    // 4. Success response
    return NextResponse.json(
      { id: patient.id, message: "Patient created successfully" },
      { status: 201 },
    );
  } catch (error) {
    // 5. Error handling
    console.error("[API] Error creating patient:", error);

    if (error instanceof PatientNotFoundError) {
      return NextResponse.json(
        { error: "Not found", message: error.message },
        { status: 404 },
      );
    }

    if (error instanceof ConflictError) {
      return NextResponse.json(
        { error: "Conflict", message: error.message },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        error: "Internal server error",
        message: "An unexpected error occurred",
      },
      { status: 500 },
    );
  }
}
```

---

## API Documentation

### OpenAPI/Swagger

```yaml
# openapi.yaml
openapi: 3.0.0
info:
  title: Dental Portal API
  version: 1.0.0
  description: API for dental practice management

paths:
  /api/v1/patients:
    get:
      summary: List patients
      tags:
        - Patients
      parameters:
        - name: page
          in: query
          schema:
            type: integer
            default: 1
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
      responses:
        "200":
          description: Successful response
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: "#/components/schemas/Patient"
                  pagination:
                    $ref: "#/components/schemas/Pagination"

    post:
      summary: Create patient
      tags:
        - Patients
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/CreatePatientInput"
      responses:
        "201":
          description: Patient created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Patient"

components:
  schemas:
    Patient:
      type: object
      properties:
        id:
          type: string
        firstName:
          type: string
        lastName:
          type: string
        # ... other fields
```

---

## Testing APIs

### Integration Tests

```typescript
describe("GET /api/v1/patients", () => {
  it("should return list of patients", async () => {
    const response = await fetch("/api/v1/patients", {
      headers: {
        Authorization: `Bearer ${testToken}`,
      },
    });

    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toHaveProperty("data");
    expect(data).toHaveProperty("pagination");
    expect(Array.isArray(data.data)).toBe(true);
  });

  it("should return 401 without authentication", async () => {
    const response = await fetch("/api/v1/patients");
    expect(response.status).toBe(401);
  });

  it("should enforce tenant isolation", async () => {
    // Create patient in tenant1
    const patient = await createPatient(tenant1Token, patientData);

    // Try to access from tenant2
    const response = await fetch(`/api/v1/patients/${patient.id}`, {
      headers: {
        Authorization: `Bearer ${tenant2Token}`,
      },
    });

    expect(response.status).toBe(404); // Should not find
  });
});
```

---

## Checklist

### Before Deploying API

- [ ] RESTful conventions followed
- [ ] Versioned under `/api/v1/`
- [ ] Authentication required
- [ ] Authorization checked
- [ ] Input validation with Zod
- [ ] Tenant isolation enforced
- [ ] Rate limiting applied
- [ ] Error handling complete
- [ ] Proper status codes
- [ ] Cache headers set
- [ ] OpenAPI documentation
- [ ] Integration tests written
- [ ] Performance tested (< 200ms p95)

---

## Resources

- [REST API Best Practices](https://restfulapi.net/)
- [HTTP Status Codes](https://httpstatuses.com/)
- [OpenAPI Specification](https://swagger.io/specification/)

---

## Updates Log

- **2026-02-01:** Initial version created
- **Next Review:** After first 3 APIs deployed
