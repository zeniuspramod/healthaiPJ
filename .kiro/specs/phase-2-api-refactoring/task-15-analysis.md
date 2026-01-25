# Task 15.1 Analysis: POST /api/imaging-orders

## Current Implementation Status

**Finding**: There is NO dedicated POST /api/imaging-orders endpoint in the codebase.

### How Imaging Orders Are Currently Created

Imaging orders are currently created through the **walk-in registration flow** at `/api/queue/register`:

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`

**Current Flow**:

1. Patient registers at front desk (walk-in or appointment)
2. Staff selects tests/imaging services
3. System creates:
   - Patient record (if new)
   - Appointment record
   - Lab order (if lab tests selected) via `LabOrderService`
   - Imaging order (if imaging services selected) via `ImagingOrderService.createOrder()`
   - Payment record

**Relevant Code Section** (lines 308-332):

```typescript
const imagingOrder = await ImagingOrderService.createOrder(user.tenantId, {
  patientId: patientId,
  items: imagingItems.map((t) => ({
    serviceId: t.id,
    serviceName: t.name,
    category: t.category || "general",
    price: t.price,
  })),
  checkedInAt: timestamp,
  queueJoinedAt: timestamp,
});
```

### ImagingOrderService.createOrder() Method

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

**Method Signature**:

```typescript
static async createOrder(tenantId: string, data: ImagingOrderCreateData)
```

**Input Type**:

```typescript
type ImagingOrderCreateData = {
  patientId: string;
  referringProviderId?: string;
  clinicalIndication?: string;
  items: Array<{
    serviceId: string;
    serviceName: string;
    category: string;
    price: number;
  }>;
  // Workflow timestamps
  checkedInAt?: Date;
  queueJoinedAt?: Date;
};
```

**Key Features**:

- ✅ Uses database transaction for atomicity
- ✅ Generates unique order number: `IMG-{timestamp}-{random}`
- ✅ Generates queue token with advisory lock to prevent race conditions
- ✅ Queue token format: `I001`, `I002`, etc. (resets daily per tenant)
- ✅ Calculates total amount from items
- ✅ Creates imaging order with items in single transaction
- ✅ Includes tenant isolation (tenantId filtering)
- ✅ Returns order with related data (items, patient, referringProvider)

**Database Operations**:

1. Acquires PostgreSQL advisory lock for token generation
2. Queries last order for today to determine next token number
3. Creates imaging order with status='scheduled', priority='routine'
4. Creates related imaging order items
5. Returns complete order with includes

## Prisma Schema Fields

**Model**: `ImagingOrder` (from `packages/database/prisma/diagnostic/schema.prisma`)

**Fields Used by createOrder()**:

- `id` - Auto-generated CUID
- `tenantId` - Tenant isolation
- `orderNumber` - Generated: `IMG-{timestamp}-{random}`
- `patientId` - Required
- `serviceId` - From first item
- `serviceName` - From first item
- `category` - From first item (e.g., "sonography", "xray")
- `clinicalIndication` - Defaults to "Walk-in imaging request"
- `referringProviderId` - Optional
- `status` - Set to "scheduled"
- `priority` - Set to "routine"
- `amount` - Calculated from items
- `paymentStatus` - Set to "pending"
- `queueToken` - Generated (e.g., "I001")
- `queueDate` - Set to today's date (UTC midnight)
- `checkedInAt` - Optional timestamp
- `queueJoinedAt` - Optional timestamp
- `createdAt` - Auto-generated
- `updatedAt` - Auto-generated

**Related Model**: `ImagingOrderItem`

- `serviceId` - Service identifier
- `serviceName` - Service name
- `category` - Service category
- `price` - Item price

## Request Schema (from queue/register)

**Current Request Format**:

```typescript
{
  patient: {
    id?: string,
    firstName: string,
    lastName: string,
    phone: string,
    gender: "male" | "female" | "other",
    dateOfBirth?: string,
    age?: string | number,
    email?: string,
    address?: string,
    // ... other patient fields
  },
  tests: [
    {
      id: string,
      type: "IMAGING",
      name: string,
      price: number,
      category?: string
    }
  ],
  payment?: {
    method: "CASH" | "UPI" | "CARD",
    amount: number,
    // ... payment details
  }
}
```

## Response Schema (from queue/register)

**Current Response Format**:

```typescript
{
  success: boolean,
  patientId: string,
  queueToken: string | null,
  imagingOrderId?: string,
  imagingAppointmentNumber?: string,
  receiptNumber?: string
}
```

## Proposed POST /api/imaging-orders Endpoint

### Purpose

Create a dedicated endpoint for creating imaging orders independently of the walk-in registration flow. This would allow:

- Direct imaging order creation from other parts of the application
- API access for external integrations
- Separation of concerns (imaging orders vs. full registration)

### Proposed Request Schema

```typescript
{
  patientId: string,              // Required - existing patient
  referringProviderId?: string,   // Optional
  clinicalIndication?: string,    // Optional - defaults to "Walk-in imaging request"
  items: [                        // Required - at least one item
    {
      serviceId: string,
      serviceName: string,
      category: string,           // "sonography", "xray", etc.
      price: number
    }
  ],
  checkedInAt?: string,           // Optional - ISO date string
  queueJoinedAt?: string          // Optional - ISO date string
}
```

### Proposed Response Schema

```typescript
{
  id: string,
  orderNumber: string,
  queueToken: string,
  patientId: string,
  status: string,
  priority: string,
  amount: number,
  paymentStatus: string,
  items: [
    {
      id: string,
      serviceId: string,
      serviceName: string,
      category: string,
      price: number
    }
  ],
  patient: {
    id: string,
    firstName: string,
    lastName: string,
    mrn: string
  },
  referringProvider?: {
    id: string,
    name: string,
    type: string
  },
  createdAt: string,
  updatedAt: string
}
```

### Validation Rules

1. **patientId**: Must be a valid existing patient ID
2. **items**: Must have at least one item
3. **items[].serviceId**: Must be a valid imaging service ID
4. **items[].price**: Must be a positive number
5. **checkedInAt/queueJoinedAt**: If provided, must be valid ISO date strings

### Error Scenarios

- **400 Bad Request**: Invalid input (missing required fields, invalid data types)
- **401 Unauthorized**: No user or tenantId
- **404 Not Found**: Patient not found
- **500 Internal Server Error**: Database error, transaction failure

## Database Queries to Extract

Since there's no existing POST endpoint, we'll be creating a new one that uses the existing service method. No raw database queries need to be extracted - the service method already handles all database operations properly.

## Impacted Pages/Components

**Potential Usage**:

1. **Imaging Order Management Page** - Direct order creation
2. **Patient Details Page** - Add imaging order for existing patient
3. **External Integrations** - API access for partner systems
4. **Mobile App** - Direct imaging order creation

**Current Usage**:

- Walk-in registration flow (`/api/queue/register`)

## Implementation Notes

### Service Method Status

✅ **ImagingOrderService.createOrder()** already exists and is production-ready:

- Follows service-template.ts structure
- Uses transactions for atomicity
- Implements tenant isolation
- Handles queue token generation with race condition prevention
- Includes proper error handling
- Returns complete order with related data

### API Route Requirements

Need to create: `apps/diagnostic-center/app/api/imaging-orders/route.ts`

**Must Include**:

1. POST handler following api-template.ts structure
2. Input validation using Zod schema
3. Authentication check (getCurrentUser)
4. Tenant context extraction
5. Call to ImagingOrderService.createOrder()
6. Proper error handling
7. JSDoc comments
8. Rate limiting

### Template Compliance

- **API Template**: Must follow `documentation/templates/api-template.ts`
- **Service Template**: Already compliant (no changes needed)

## Requirements Mapping

- **Requirement 3.3**: Imaging order creation logic (✅ Service method exists)
- **Requirement 4.1**: Request schema validation (⚠️ Need to add)
- **Requirement 7.1**: Database queries (✅ Already in service layer)
- **Requirement 3.7**: Transaction usage (✅ Already implemented)
- **Requirement 3.8**: Prisma schema compliance (✅ Verified)
- **Requirement 3.9**: Tenant isolation (✅ Already implemented)
- **Requirement 13.5**: Transaction for multi-step creation (✅ Already implemented)

## Conclusion

**Status**: Ready for implementation

**Action Required**: Create new POST endpoint at `/api/imaging-orders/route.ts` that:

1. Validates input using Zod schema
2. Authenticates user and extracts tenant context
3. Calls existing `ImagingOrderService.createOrder()` method
4. Returns formatted response
5. Follows api-template.ts structure exactly

**No Service Changes Needed**: The service method is already complete and production-ready.
