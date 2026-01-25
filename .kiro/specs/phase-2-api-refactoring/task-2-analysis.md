# Task 2.1 Analysis: GET /api/lab-orders/[id]

## Current Implementation

**File:** `apps/diagnostic-center/app/api/lab-orders/[id]/route.ts`

### Request Schema

**HTTP Method:** GET

**URL Parameters:**

- `id` (string, required): Lab order ID

**Authentication:**

- Requires authenticated user with `tenantId`
- Returns 401 Unauthorized if user is not authenticated or lacks tenantId

### Response Schema

**Success Response (200 OK):**

Returns a LabOrder object with the following structure:

```typescript
{
  // Core fields
  id: string
  tenantId: string
  orderNumber: string
  patientId: string
  sourceType: string
  referringProviderId?: string
  referringHospitalId?: string
  corporateId?: string
  collectionMode: string
  collectionAddress?: string
  collectionDate?: DateTime
  collectionTimeSlot?: string
  phlebotomistId?: string
  routeId?: string
  barcodeNumber?: string
  sampleCollectedAt?: DateTime
  sampleReceivedAt?: DateTime
  status: string
  priority: string
  consentSigned: boolean
  aadharVerified: boolean
  totalAmount: number
  discountAmount: number
  gstAmount: number
  netAmount: number
  paymentStatus: string
  queueToken?: string
  queueDate?: DateTime
  checkedInAt?: DateTime
  queueJoinedAt?: DateTime
  sampleCollectionStartedAt?: DateTime
  processingStartedAt?: DateTime
  processingCompletedAt?: DateTime
  resultsVerifiedAt?: DateTime
  resultsReleasedAt?: DateTime
  packageId?: string
  createdAt: DateTime
  updatedAt: DateTime

  // Included relations
  patient: {
    id: string
    firstName: string
    lastName: string
    phone: string
    gender: string
    age?: number
    mrn: string
  }

  items: Array<{
    // LabOrderItem fields
    id: string
    orderId: string
    itemType: string
    testId?: string
    packageId?: string
    name: string
    price: number

    // Included test relation
    test?: {
      id: string
      name: string
      code: string
      sampleType: string
      criticalValueMin?: number
      criticalValueMax?: number
      parameters: Array<{
        id: string
        name: string
        code: string
        unit?: string
        minValue?: number
        maxValue?: number
      }>
    }

    // Included package relation
    package?: {
      id: string
      name: string
      code: string
      tests: Array<{
        test: {
          id: string
          name: string
          code: string
          parameters: Array<{
            id: string
            name: string
            code: string
            unit?: string
            minValue?: number
            maxValue?: number
          }>
        }
      }>
    }
  }>

  results: Array<{
    id: string
    reportNumber: string
    reportDate: DateTime
    status: string
    hasCriticalValues: boolean
  }>

  samples: Array<{
    id: string
    barcodeNumber: string
    sampleType: string
    status: string
    collectedAt?: DateTime
    collectedBy?: string
  }>
}
```

**Error Responses:**

- **401 Unauthorized**: User not authenticated or missing tenantId
  - Body: "Unauthorized"
- **404 Not Found**: Lab order not found or doesn't belong to tenant
  - Body: "Order not found"
- **500 Internal Server Error**: Database or server error
  - Body: Error message string

### Database Queries to Extract

The API route currently contains the following raw Prisma query:

```typescript
const order = await db.labOrder.findUnique({
  where: { id, tenantId },
  include: {
    patient: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        gender: true,
        age: true,
        mrn: true,
      },
    },
    items: {
      include: {
        test: {
          select: {
            id: true,
            name: true,
            code: true,
            sampleType: true,
            criticalValueMin: true,
            criticalValueMax: true,
            parameters: {
              select: {
                id: true,
                name: true,
                code: true,
                unit: true,
                minValue: true,
                maxValue: true,
              },
            },
          },
        },
        package: {
          select: {
            id: true,
            name: true,
            code: true,
            tests: {
              select: {
                test: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    parameters: {
                      select: {
                        id: true,
                        name: true,
                        code: true,
                        unit: true,
                        minValue: true,
                        maxValue: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    results: {
      select: {
        id: true,
        reportNumber: true,
        reportDate: true,
        status: true,
        hasCriticalValues: true,
      },
    },
    samples: {
      select: {
        id: true,
        barcodeNumber: true,
        sampleType: true,
        status: true,
        collectedAt: true,
        collectedBy: true,
      },
    },
  },
});
```

### Prisma Schema Verification

All fields referenced in the query exist in the Prisma schema:

**LabOrder model:** ✅ All fields exist
**Patient model:** ✅ All selected fields exist (id, firstName, lastName, phone, gender, age, mrn)
**LabOrderItem model:** ✅ All fields exist
**LabTest model:** ✅ All selected fields exist (id, name, code, sampleType, criticalValueMin, criticalValueMax)
**TestParameter model:** ✅ All selected fields exist (id, name, code, unit, minValue, maxValue)
**TestPackage model:** ✅ All selected fields exist (id, name, code)
**LabResult model:** ✅ All selected fields exist (id, reportNumber, reportDate, status, hasCriticalValues)
**SampleTracking model:** ✅ All selected fields exist (id, barcodeNumber, sampleType, status, collectedAt, collectedBy)

### Business Logic

1. **Authentication Check**: Verifies user is authenticated and has tenantId
2. **Tenant Isolation**: Filters by both `id` and `tenantId` in the where clause
3. **Not Found Handling**: Returns 404 if order doesn't exist or doesn't belong to tenant
4. **Related Data Loading**: Includes patient, items (with tests and packages), results, and samples
5. **Error Handling**: Catches and logs errors, returns 500 with error message

### Impacted Pages

- Lab Order details page (displays full order information)
- Lab Order workflow pages (sample collection, processing, results)
- Any component that needs to display complete lab order information

## Refactoring Plan

### Service Method to Create

**Method Name:** `LabOrderService.getLabOrderById()`

**Parameters:**

- `tenantContext: TenantContext` - Tenant isolation context
- `orderId: string` - Lab order ID

**Return Type:** Lab order object with all relations or null if not found

**Logic:**

1. Validate inputs (orderId must be provided)
2. Query database with tenant filtering
3. Include all relations as per current implementation
4. Return order or null if not found

### API Route Changes

1. Remove Prisma client import and usage
2. Call `LabOrderService.getLabOrderById(tenantContext, id)`
3. Maintain exact response structure
4. Maintain exact error handling behavior
5. Follow api-template.ts structure

## Requirements Validation

- ✅ **Requirement 1.2**: Moving single order retrieval logic to LabOrderService
- ✅ **Requirement 4.1**: Preserving exact request schema (id parameter)
- ✅ **Requirement 4.2**: Preserving exact response schema (all fields and relations)
