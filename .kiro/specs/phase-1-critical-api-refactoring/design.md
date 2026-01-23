# Design Document: Phase 1 Critical API Refactoring

## Overview

This design addresses the refactoring of 15 critical API routes in the diagnostic center application that currently use raw database queries instead of the service layer pattern. The refactoring will follow the AI Agent Safety Protocol to ensure zero behavior changes while improving code maintainability, centralizing business logic, and reducing technical debt.

The refactoring covers three main areas:

1. **Results Management (9 APIs)**: Lab result entry, verification, release, rejection, and retrieval
2. **Payments (3 APIs)**: Payment verification, reconciliation, and retrieval
3. **Notifications (2 APIs)**: Notification creation and retrieval (requires database migration from in-memory storage)

Each API will be refactored incrementally following a strict approval workflow: analyze → discuss → approve → implement → test → confirm.

## Architecture

### Current Architecture (Problem)

```
┌─────────────────┐
│   API Route     │
│                 │
│  ┌───────────┐  │
│  │ Auth      │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ Raw DB    │  │ ← PROBLEM: Business logic in API
│  │ Queries   │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ Business  │  │
│  │ Logic     │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ Socket.IO │  │
│  └───────────┘  │
└─────────────────┘
```

### Target Architecture (Solution)

```
┌─────────────────┐
│   API Route     │
│                 │
│  ┌───────────┐  │
│  │ Auth      │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ Validation│  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ Service   │  │ ← Calls service layer
│  │ Call      │  │
│  └───────────┘  │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│  Service Layer  │
│                 │
│  ┌───────────┐  │
│  │ Business  │  │ ← Business logic centralized
│  │ Logic     │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ DB Ops    │  │
│  │ (Tenant   │  │
│  │ Context)  │  │
│  └───────────┘  │
│  ┌───────────┐  │
│  │ Events    │  │
│  └───────────┘  │
└─────────────────┘
```

### Package Architecture Rules

All refactored code MUST follow these package rules:

1. **Database Operations**: Use `getDiagnosticTenantContext(tenantId)` - NEVER direct `db` imports
2. **Service Layer**: All business logic in `@healthai/services` package
3. **API Routes**: Thin handlers that validate, call service, return response
4. **UI Components**: Use `@healthai/ui` package (not applicable for this refactoring)
5. **Third-Party Integrations**: Use `@healthai/integrations` package (not applicable for this refactoring)

## Components and Interfaces

### 1. Results Management Service

**Location**: `packages/services/src/diagnostic/result-service.ts` (NEW FILE)

**Purpose**: Centralize all lab result business logic including entry, verification, release, rejection, and retrieval.

**Key Methods**:

```typescript
export class ResultService {
  /**
   * Enter lab results for an order
   * Creates LabResult and LabResultItem records, updates order status, emits Socket.IO event
   */
  static async enterResults(
    tenantId: string,
    data: {
      labOrderId: string;
      results: Array<{
        testId?: string;
        parameterId?: string | null;
        testName: string;
        parameter: string;
        value: string;
        unit?: string;
        referenceRange?: string;
        flag?: string;
        isCritical?: boolean;
      }>;
      enteredBy: string;
    },
  ): Promise<LabResult>;

  /**
   * Verify a lab result
   * Updates status to 'verified', records verifier and timestamp, emits Socket.IO event
   */
  static async verifyResult(
    tenantId: string,
    resultId: string,
    verifiedBy: string,
  ): Promise<LabResult>;

  /**
   * Release a lab result to patient
   * Updates status to 'released', records delivery mode and timestamp
   */
  static async releaseResult(
    tenantId: string,
    resultId: string,
    deliveryMode: string,
  ): Promise<LabResult>;

  /**
   * Reject a lab result
   * Updates status to 'draft', records rejection reason in history
   */
  static async rejectResult(
    tenantId: string,
    resultId: string,
    rejectedBy: string,
    reason: string,
  ): Promise<LabResult>;

  /**
   * Get a single lab result by ID
   * Includes order, patient, and result items
   */
  static async getResultById(
    tenantId: string,
    resultId: string,
  ): Promise<LabResult | null>;

  /**
   * Get result history for a specific result
   * Returns all status changes with timestamps and reasons
   */
  static async getResultHistory(
    tenantId: string,
    resultId: string,
  ): Promise<LabResultHistory[]>;

  /**
   * Get verification queue
   * Returns all results with status 'draft' that need verification
   */
  static async getVerificationQueue(tenantId: string): Promise<LabResult[]>;
}
```

**Business Logic to Preserve**:

- Report number generation: `RPT-{orderNumber}-{timestamp}`
- Critical value detection: `results.some(r => r.isCritical)`
- Order status update: Set to 'completed' when results entered
- Socket.IO events: Emit `LabOrderResultsEntered` and `LabResultVerified`

### 2. Payment Service Enhancement

**Location**: `packages/services/src/diagnostic/payment-service.ts` (EXISTING FILE - ENHANCE)

**Purpose**: Add payment verification and reconciliation methods to existing PaymentService.

**New Methods to Add**:

```typescript
export class PaymentService {
  /**
   * Verify Razorpay payment signature and create payment record
   * This is specific to Razorpay UPI payments
   * Validates signature using HMAC SHA256, generates receipt number, creates payment
   */
  static async verifyRazorpayPayment(
    tenantId: string,
    data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      orderId: string;
      patientId: string;
    },
    collectedBy: string,
  ): Promise<Payment>;

  /**
   * Reconcile payment with order
   * Updates order payment status, calculates balance
   */
  static async reconcilePayment(
    tenantId: string,
    paymentId: string,
    orderId: string,
  ): Promise<Payment>;

  /**
   * Get payment by ID
   * Includes order and patient details
   */
  static async getPaymentById(
    tenantId: string,
    paymentId: string,
  ): Promise<Payment | null>;
}
```

**Business Logic to Preserve**:

- Receipt number generation: `RCP-{timestamp}-{random}`
- Razorpay signature verification using HMAC SHA256 with `razorpay_order_id|razorpay_payment_id`
- Payment method hardcoded to "UPI" for Razorpay payments
- Payment status set to "PAID" after successful verification
- UPI transaction ID stored from razorpay_payment_id

**Note**: The current `/api/payments/verify` endpoint is specifically for Razorpay UPI payments. If other payment methods (CASH, CARD) need verification in the future, separate service methods should be created for those.

### 3. Notification Service

**Location**: `packages/services/src/diagnostic/notification-service.ts` (NEW FILE)

**Purpose**: Migrate notifications from in-memory storage to database-backed persistence.

**Current Implementation Problem**:
The current notification system uses an in-memory `Map` to store notifications. This means:

- Notifications are lost when the server restarts
- Notifications don't persist across multiple server instances
- No historical record of notifications
- Not production-ready

**How Notifications Are Used**:
Notifications are displayed in the NotificationCenter component (bell icon in header) and show real-time updates for:

- Lab results entered/verified
- Payments received
- Orders completed
- Critical values detected
- System alerts

The notification center:

- Fetches notifications on mount via `GET /api/notifications`
- Receives real-time notifications via Socket.IO
- Marks individual notifications as read via `PUT /api/notifications/[id]/read`
- Marks all notifications as read via `PUT /api/notifications/read-all`

**CRITICAL NOTE**: The Prisma schema does NOT currently have a Notification model. This must be created first.

**Required Prisma Schema Addition**:

```prisma
model Notification {
  id        String   @id @default(cuid())
  tenantId  String
  userId    String   // Recipient user ID

  type      String   // "info", "warning", "error", "success"
  title     String
  message   String   @db.Text

  isRead    Boolean  @default(false)
  readAt    DateTime?

  // Optional metadata for linking to related entities
  metadata  Json?    // { orderId, patientId, resultId, etc. }

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([userId])
  @@index([isRead])
  @@map("notifications")
}
```

**Key Methods**:

```typescript
export class NotificationService {
  /**
   * Create a notification
   * Persists to database instead of in-memory storage
   * Can optionally emit Socket.IO event for real-time delivery
   */
  static async createNotification(
    tenantId: string,
    data: {
      userId: string;
      type: string; // "info", "success", "warning", "error"
      title: string;
      message: string;
      metadata?: any;
    },
  ): Promise<Notification>;

  /**
   * Get notifications for a user
   * Returns all notifications, optionally filtered by read status
   * Replaces in-memory Map.get(userId)
   */
  static async getNotifications(
    tenantId: string,
    userId: string,
    filters?: {
      isRead?: boolean;
      limit?: number;
    },
  ): Promise<Notification[]>;

  /**
   * Mark notification as read
   * Updates isRead flag and readAt timestamp
   */
  static async markAsRead(
    tenantId: string,
    notificationId: string,
  ): Promise<Notification>;

  /**
   * Mark all notifications as read for a user
   * Bulk update operation
   */
  static async markAllAsRead(tenantId: string, userId: string): Promise<number>; // Returns count of updated notifications
}
```

**Migration Strategy**:

1. Add Notification model to Prisma schema
2. Run database migration: `npx prisma migrate dev --name add_notifications`
3. Create NotificationService with methods above
4. Refactor `/api/notifications` to use NotificationService
5. Refactor `/api/notifications/[id]/read` to use NotificationService
6. **Add NotificationCenter to Header**: Import and add the NotificationCenter component to the Header component (between tenant name and user avatar dropdown)
7. Test that notification center UI works with database-backed notifications
8. Verify real-time notifications still work via Socket.IO
9. Remove in-memory Map from API routes

**UI Integration Details**:
The NotificationCenter component already exists at `apps/diagnostic-center/components/notifications/notification-center.tsx`. It needs to be added to the Header component at `apps/diagnostic-center/components/dashboard/header.tsx`:

```typescript
// In header.tsx, add import:
import { NotificationCenter } from '../notifications/notification-center'

// In the header JSX, add between tenant name and user dropdown:
<div className="flex items-center gap-3">
  <NotificationCenter />  {/* Add this */}
  <DropdownMenu>
    {/* Existing user dropdown */}
  </DropdownMenu>
</div>
```

This will display the bell icon with unread count badge in the header, allowing users to view and manage notifications.

### 4. API Route Structure

All refactored API routes MUST follow this structure (from api-template.ts):

```typescript
// SECTION 1: VALIDATION SCHEMAS
const RequestSchema = z.object({
  // Define request body schema
});

// SECTION 2: TYPE DEFINITIONS
type RouteContext = {
  params: Promise<{ id: string }>;
};

// SECTION 3: HANDLER FUNCTION
export async function POST(req: NextRequest, context?: RouteContext) {
  // 1. Authentication
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // 2. Validation
    const body = await req.json();
    const validated = RequestSchema.parse(body);

    // 3. Service call (NO raw DB queries)
    const result = await ServiceClass.method(user.tenantId, validated);

    // 4. Response
    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error("Error:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

// SECTION 4: TEMPLATE CHECKLIST
// [ ] Uses service layer (no raw DB)
// [ ] Uses getDiagnosticTenantContext in service
// [ ] Validation schemas defined
// [ ] Proper error handling
// [ ] API contract unchanged
```

## Data Models

### LabResult (Existing Schema)

```typescript
interface LabResult {
  id: string;
  tenantId: string;
  orderId: string;
  patientId: string;
  reportNumber: string; // Unique
  reportDate: DateTime;
  status: string; // "draft", "verified", "released"
  verifiedBy?: string | null;
  verifiedAt?: DateTime | null;
  deliveryMode?: string | null; // "whatsapp", "sms", "email", "portal"
  deliveredAt?: DateTime | null;
  hasCriticalValues: boolean;
  criticalNotifiedAt?: DateTime | null;
  pdfUrl?: string | null;
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

### LabResultItem (Existing Schema)

```typescript
interface LabResultItem {
  id: string;
  resultId: string;
  testId: string;
  parameterId?: string | null;
  testName: string;
  parameter: string;
  value: string;
  unit?: string | null;
  normalRange?: string | null;
  flag?: string | null; // "H", "L", "HH", "LL"
  isCritical: boolean;
}
```

### LabResultHistory (Existing Schema)

```typescript
interface LabResultHistory {
  id: string;
  resultId: string;
  status: string;
  previousStatus?: string | null;
  changedBy?: string | null;
  reason?: string | null;
  createdAt: DateTime;
}
```

### Payment (Existing Schema)

```typescript
interface Payment {
  id: string;
  tenantId: string;
  orderId?: string | null;
  appointmentId?: string | null;
  patientId: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMethod: PaymentMethod; // CASH, CARD, UPI, PARTIAL
  paymentStatus: PaymentStatus; // PENDING, PARTIAL, PAID, REFUNDED
  upiTransactionId?: string | null;
  upiId?: string | null;
  cardLast4?: string | null;
  cardType?: string | null;
  cashReceived?: number | null;
  changeGiven?: number | null;
  collectedBy: string;
  collectedAt: DateTime;
  receiptNumber: string; // Unique
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

### Notification (NEW - Must be added to schema)

```typescript
interface Notification {
  id: string;
  tenantId: string;
  userId: string;
  type: string; // "info", "warning", "error", "success"
  title: string;
  message: string;
  isRead: boolean;
  readAt?: DateTime | null;
  metadata?: any; // JSON
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

**NOTE**: This refactoring project uses manual testing instead of automated property-based tests. The properties below describe the correctness guarantees that must be manually verified after each API refactoring.

### Property 1: API Contract Preservation

_For any_ API endpoint being refactored, the request format, response format, HTTP status codes, and error messages should remain identical before and after refactoring.

**Validates: Requirements 1.4, 2.4, 3.4, 4.4**

**Manual Verification**:

- Compare request/response formats before and after
- Test all error conditions
- Verify HTTP status codes match

### Property 2: Business Logic Preservation

_For any_ business logic rule in the current implementation (report number generation, critical value detection, status transitions), the refactored service layer should produce identical results for the same inputs.

**Validates: Requirements 1.7, 2.7, 4.5**

**Manual Verification**:

- Document current business logic before refactoring
- Test business logic with same inputs after refactoring
- Verify outputs match exactly

### Property 3: Schema Field Compliance

_For any_ service method, all input parameters and return types should use ONLY fields that exist in the Prisma schema, with no invented fields.

**Validates: Requirements 1.5, 2.5, 3.5, 4.2, 4.3**

**Manual Verification**:

- Compare service method signatures to Prisma schema
- Check TypeScript compilation for type errors
- Verify no fields are used that don't exist in schema

### Property 4: Tenant Isolation

_For any_ database operation in the service layer, the operation should filter by tenantId to ensure tenant data isolation.

**Validates: Requirements 5.6, 8.5**

**Manual Verification**:

- Review all database queries in service methods
- Verify tenantId is included in all where clauses
- Test with multiple tenants to ensure isolation

### Property 5: Transaction Atomicity

_For any_ service method that performs multiple database operations, all operations should be wrapped in a database transaction to ensure atomicity.

**Validates: Requirements 1.6, 2.6, 8.2**

**Manual Verification**:

- Identify multi-step operations
- Verify transaction usage in service methods
- Test rollback behavior on errors

### Property 6: Service Layer Encapsulation

_For any_ refactored API route, the route should contain NO raw database queries and should delegate all business logic to the service layer.

**Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3**

**Manual Verification**:

- Review API route code for database imports
- Verify no `db.` calls in API routes
- Confirm all logic is in service methods

### Property 7: Template Structure Compliance

_For any_ refactored file (API route or service), the file structure should match the corresponding template (api-template.ts or service-template.ts) exactly.

**Validates: Requirements 5.1, 5.2, 5.7**

**Manual Verification**:

- Compare file structure to template
- Verify all sections present
- Check template checklist completion

## Error Handling

### Service Layer Error Handling

All service methods MUST:

1. Throw descriptive errors with clear messages
2. Include context in error messages (e.g., "Order not found: {orderId}")
3. Use try-catch for database operations
4. Log errors with sufficient detail for debugging

Example:

```typescript
static async enterResults(tenantId: string, data: any): Promise<LabResult> {
  const { db } = await getDiagnosticTenantContext(tenantId)

  try {
    return await db.$transaction(async (tx) => {
      const order = await tx.labOrder.findUnique({
        where: { id: data.labOrderId }
      })

      if (!order) {
        throw new Error(`Order not found: ${data.labOrderId}`)
      }

      // ... rest of logic
    })
  } catch (error) {
    console.error('Error entering results:', error)
    throw error // Re-throw to let API handle response
  }
}
```

### API Layer Error Handling

All API routes MUST:

1. Return appropriate HTTP status codes (401, 400, 404, 500)
2. Return error messages in consistent format
3. Log errors before returning response
4. NOT expose internal implementation details in error messages

Example:

```typescript
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await ResultService.enterResults(user.tenantId, body);
    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error("Error entering results:", error);

    // Map service errors to HTTP status codes
    if (error.message.includes("not found")) {
      return new NextResponse(error.message, { status: 404 });
    }

    return new NextResponse(error.message, { status: 500 });
  }
}
```

## Testing Strategy

### Manual Testing Approach

This project uses **manual testing only** - no automated tests will be created. Each API refactoring follows this testing workflow:

#### Pre-Refactoring Phase

1. **Document Current Behavior**
   - List all database operations in order
   - List all fields being read/written
   - List all business logic rules
   - List all side effects (Socket.IO events, etc.)
   - Document current request/response formats
   - Document current error messages

2. **Analyze Service Requirements**
   - Determine if new service is needed or existing service can be enhanced
   - Identify which service methods are required
   - Map current behavior to service method signatures

#### Refactoring Phase

3. **Discuss with User**
   - Present API to be refactored
   - Describe changes that will be made
   - Identify impacted pages and components
   - Wait for explicit approval

4. **Implement Changes**
   - Create or enhance service methods
   - Refactor API route to use service
   - Follow template structure exactly
   - Use ONLY schema fields

#### Post-Refactoring Phase

5. **Manual Testing Checklist**

For each refactored API, manually test:

**Happy Path Tests**:

- [ ] API accepts valid requests
- [ ] Response format matches original
- [ ] Data is correctly saved to database
- [ ] Business logic produces correct results
- [ ] Side effects occur (Socket.IO events, etc.)

**Error Condition Tests**:

- [ ] Invalid authentication returns 401
- [ ] Missing required fields returns 400
- [ ] Invalid IDs return 404
- [ ] Database errors return 500
- [ ] Error messages match original

**Edge Case Tests**:

- [ ] Empty arrays handled correctly
- [ ] Null/undefined values handled correctly
- [ ] Boundary values handled correctly
- [ ] Concurrent requests handled correctly

**Integration Tests**:

- [ ] Frontend pages still work
- [ ] Related APIs still work
- [ ] Socket.IO events received by clients
- [ ] Database state is correct

6. **User Confirmation**
   - Ask user to perform manual testing
   - Wait for confirmation that testing is complete
   - Address any issues found
   - Only proceed to next API after confirmation

### Testing Tools

- **Postman/Insomnia**: For API endpoint testing
- **Browser DevTools**: For frontend integration testing
- **Database Client**: For verifying database state
- **Socket.IO Client**: For verifying real-time events

### Rollback Strategy

If manual testing reveals issues:

1. **Stop immediately** - do not proceed to next API
2. **Document the issue** - what failed, expected vs actual behavior
3. **Rollback changes** - revert to previous working state
4. **Analyze root cause** - why did the refactoring break behavior
5. **Fix and re-test** - address issue and repeat manual testing
6. **Only proceed** after user confirms fix is working

## Implementation Notes

### Refactoring Order

The APIs should be refactored in this order (grouped by domain):

**Phase 1: Results Management (9 APIs)**

1. `/api/results/entry` - Result entry (most complex, good starting point)
2. `/api/results/[id]` - Get single result
3. `/api/results/[id]/verify` - Verify result
4. `/api/results/[id]/release` - Release result
5. `/api/results/[id]/reject` - Reject result
6. `/api/results/[id]/history` - Get result history
7. `/api/results/verification-queue` - Get verification queue
8. `/api/results/verify` - Batch verify (if exists)
9. Any other results APIs

**Phase 2: Payments (3 APIs)**

1. `/api/payments/verify` - Verify Razorpay payment
2. `/api/payments/reconcile` - Reconcile payment
3. `/api/payments/[id]` - Get payment details

**Phase 3: Notifications (2 APIs + UI Integration)**

1. **PREREQUISITE**: Add Notification model to Prisma schema
2. **PREREQUISITE**: Run database migration
3. `/api/notifications` - Create/list notifications
4. `/api/notifications/[id]/read` - Mark as read
5. **UI Integration**: Add NotificationCenter component to Header

### Checkpoint Tasks

Include checkpoints after each domain:

- After Results Management: Verify all 9 APIs work, ask user for feedback
- After Payments: Verify all 3 APIs work, ask user for feedback
- After Notifications: Verify all 2 APIs work, ask user for feedback

### Template Checklist

For each file created or modified, complete this checklist:

**API Routes**:

- [ ] Section 1: Validation schemas defined
- [ ] Section 2: Type definitions complete
- [ ] Section 3: Handler function implemented
- [ ] Section 4: Uses service layer (no raw DB)
- [ ] Uses getDiagnosticTenantContext in service
- [ ] Proper error handling
- [ ] API contract unchanged

**Service Methods**:

- [ ] Uses ONLY fields from Prisma schema
- [ ] Uses getDiagnosticTenantContext
- [ ] Uses transactions for multi-step operations
- [ ] Includes JSDoc comments
- [ ] Proper error handling
- [ ] Business logic matches current behavior

### Socket.IO Events

Preserve these Socket.IO events:

- `LabOrderResultsEntered`: Emitted when results are entered
- `LabResultVerified`: Emitted when result is verified

Events should be emitted from service layer, not API routes.

### Database Transactions

Use transactions for these operations:

- Result entry (creates LabResult, LabResultItem[], updates LabOrder)
- Payment verification (creates Payment, may update Order)
- Any operation that modifies multiple tables

Example:

```typescript
const { db } = await getDiagnosticTenantContext(tenantId)

return await db.$transaction(async (tx) => {
  // All operations here are atomic
  const result = await tx.labResult.create({ ... })
  await tx.labResultItem.createMany({ ... })
  await tx.labOrder.update({ ... })
  return result
})
```

### Approval Workflow

**CRITICAL**: For EVERY API refactoring, follow this 10-step workflow:

1. **Analyze**: Understand the API's purpose and requirements
2. **Service Decision**: Determine if new service needed or enhance existing
3. **Discuss**: Present the API to be refactored to user
4. **Describe**: Explain the changes that will be made
5. **Identify**: List all pages and components that will be impacted
6. **Approve**: Wait for explicit user approval
7. **Implement**: Make code changes ONLY after approval
8. **Request Testing**: Ask user to perform manual testing
9. **Confirm**: Wait for user confirmation that testing is complete
10. **Proceed**: Move to next API ONLY after confirmation

**DO NOT**:

- Skip any steps
- Make changes without approval
- Proceed without testing confirmation
- Combine multiple APIs in one approval cycle
