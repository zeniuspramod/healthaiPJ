# Design: Appointment-Order Status Synchronization

## Overview

Enhance LabOrderService and ImagingOrderService to automatically update the associated appointment status based on order status changes. This ensures appointments reflect the current state of their associated orders, particularly marking appointments as completed when results are released.

## Current State

### Appointment Status Flow

- `scheduled` → Created appointment
- `confirmed` → Patient confirmed
- `in_progress` → Patient checked in
- `completed` → Currently only set via payment processing
- `cancelled` → Appointment cancelled

### Lab Order Status Flow

- `pending` → Order created
- `sample_collected` → Sample collected
- `in_progress` → Tests being processed
- `completed` → Results ready
- `verified` → Results verified
- `released` → Results released to patient

### Imaging Order Status Flow

- `pending` → Order created
- `in_progress` → Imaging in progress
- `completed` → Imaging completed
- `verified` → Results verified
- `released` → Results released to patient

## Problem Statement

Currently, appointment status is not automatically synchronized with order status:

1. When lab order results are released, appointment remains `in_progress`
2. When imaging order results are released, appointment remains `in_progress`
3. Appointment status must be manually updated or updated only via payment
4. No clear indication that the appointment workflow is complete

## Proposed Solution

### Design Principles

1. **Single Source of Truth**: Order status drives appointment status
2. **Automatic Synchronization**: Status updates propagate automatically
3. **Backward Compatibility**: Existing code continues to work
4. **Transaction Safety**: All updates in transactions
5. **Audit Trail**: Log all status changes

### Status Mapping

#### Lab Order → Appointment Status Mapping

| Lab Order Status   | Appointment Status | Trigger Point                       |
| ------------------ | ------------------ | ----------------------------------- |
| `pending`          | `in_progress`      | Check-in                            |
| `sample_collected` | `in_progress`      | Sample collection                   |
| `in_progress`      | `in_progress`      | Tests processing                    |
| `completed`        | `in_progress`      | Results ready (not yet released)    |
| `verified`         | `in_progress`      | Results verified (not yet released) |
| `released`         | `completed`        | **Results released to patient**     |

#### Imaging Order → Appointment Status Mapping

| Imaging Order Status | Appointment Status | Trigger Point                        |
| -------------------- | ------------------ | ------------------------------------ |
| `pending`            | `in_progress`      | Check-in                             |
| `in_progress`        | `in_progress`      | Imaging in progress                  |
| `completed`          | `in_progress`      | Imaging completed (not yet released) |
| `verified`           | `in_progress`      | Results verified (not yet released)  |
| `released`           | `completed`        | **Results released to patient**      |

### Key Decision: Appointment Completion Trigger

**Appointment is marked as `completed` when:**

- Lab order status changes to `released`, OR
- Imaging order status changes to `released`

**Rationale:**

- `released` status means results are available to the patient
- This represents the completion of the entire appointment workflow
- Patient has received the service they came for

## Implementation Design

### 1. Add Helper Method to UnifiedAppointmentService

```typescript
/**
 * Update appointment status based on order status
 * Called by LabOrderService and ImagingOrderService when order status changes
 *
 * @param tenantId - Tenant identifier
 * @param appointmentId - Appointment ID
 * @param orderStatus - Current order status
 * @param orderType - Type of order: "lab" or "imaging"
 */
static async syncAppointmentStatusFromOrder(
  tenantId: string,
  appointmentId: string,
  orderStatus: string,
  orderType: "lab" | "imaging"
): Promise<void> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  // Get current appointment
  const appointment = await db.appointment.findUnique({
    where: {
      id: appointmentId,
      tenantId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  // Skip if appointment not found or already cancelled
  if (!appointment || appointment.status === "cancelled") {
    return;
  }

  // Determine new appointment status based on order status
  let newAppointmentStatus: string | null = null;

  if (orderStatus === "released") {
    newAppointmentStatus = "completed";
  }
  // Add more mappings if needed in the future

  // Only update if status should change
  if (newAppointmentStatus && appointment.status !== newAppointmentStatus) {
    await db.appointment.update({
      where: {
        id: appointmentId,
        tenantId,
      },
      data: {
        status: newAppointmentStatus,
        completedAt: orderStatus === "released" ? new Date() : undefined,
      },
    });

    console.log(
      `[AppointmentSync] Updated appointment ${appointmentId} status from ${appointment.status} to ${newAppointmentStatus} based on ${orderType} order status: ${orderStatus}`
    );
  }
}
```

### 2. Enhance LabOrderService

Add appointment status sync to methods that change order status:

#### Method: updateOrderStatus()

```typescript
static async updateOrderStatus(
  tenantId: string,
  orderId: string,
  newStatus: string
): Promise<LabOrder> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  return await db.$transaction(async (tx) => {
    // Update lab order status
    const updatedOrder = await tx.labOrder.update({
      where: { id: orderId, tenantId },
      data: { status: newStatus },
    });

    // Sync appointment status if order is linked to an appointment
    if (updatedOrder.appointmentId) {
      const { UnifiedAppointmentService } = await import("./unified-appointment-service");
      await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
        tenantId,
        updatedOrder.appointmentId,
        newStatus,
        "lab"
      );
    }

    return updatedOrder;
  });
}
```

#### Method: releaseResults()

```typescript
static async releaseResults(
  tenantId: string,
  orderId: string
): Promise<LabOrder> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  return await db.$transaction(async (tx) => {
    // Update lab order status to released
    const updatedOrder = await tx.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        status: "released",
        releasedAt: new Date(),
      },
    });

    // Sync appointment status - mark as completed
    if (updatedOrder.appointmentId) {
      const { UnifiedAppointmentService } = await import("./unified-appointment-service");
      await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
        tenantId,
        updatedOrder.appointmentId,
        "released",
        "lab"
      );
    }

    return updatedOrder;
  });
}
```

### 3. Enhance ImagingOrderService

Add appointment status sync to methods that change order status:

#### Method: updateOrderStatus()

```typescript
static async updateOrderStatus(
  tenantId: string,
  orderId: string,
  newStatus: string
): Promise<ImagingOrder> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  return await db.$transaction(async (tx) => {
    // Update imaging order status
    const updatedOrder = await tx.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: { status: newStatus },
    });

    // Sync appointment status if order is linked to an appointment
    if (updatedOrder.appointmentId) {
      const { UnifiedAppointmentService } = await import("./unified-appointment-service");
      await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
        tenantId,
        updatedOrder.appointmentId,
        newStatus,
        "imaging"
      );
    }

    return updatedOrder;
  });
}
```

#### Method: releaseResults()

```typescript
static async releaseResults(
  tenantId: string,
  orderId: string
): Promise<ImagingOrder> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  return await db.$transaction(async (tx) => {
    // Update imaging order status to released
    const updatedOrder = await tx.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        status: "released",
        releasedAt: new Date(),
      },
    });

    // Sync appointment status - mark as completed
    if (updatedOrder.appointmentId) {
      const { UnifiedAppointmentService } = await import("./unified-appointment-service");
      await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
        tenantId,
        updatedOrder.appointmentId,
        "released",
        "imaging"
      );
    }

    return updatedOrder;
  });
}
```

## Database Schema Considerations

### Appointment Model Fields

Ensure these fields exist in the Appointment model:

- `serviceId` - Links to lab order or imaging order ID
- `serviceType` - Indicates "lab" or "imaging"
- `status` - Appointment status
- `completedAt` - Timestamp when appointment completed

### Lab Order Model Fields

Ensure these fields exist:

- `appointmentId` - Links back to appointment (optional)
- `status` - Order status
- `releasedAt` - Timestamp when results released

### Imaging Order Model Fields

Ensure these fields exist:

- `appointmentId` - Links back to appointment (optional)
- `status` - Order status
- `releasedAt` - Timestamp when results released

## Edge Cases and Handling

### 1. Walk-in Appointments

**Scenario:** Walk-in patient creates appointment and order simultaneously

**Handling:**

- Walk-in appointments are created with `bookingType="walk_in"`
- Order is linked to appointment via `appointmentId`
- Appointment status syncs normally: `scheduled` → `in_progress` (on check-in) → `completed` (on results release)
- No special handling needed - works the same as scheduled appointments

### 2. Multiple Orders for One Appointment

**Scenario:** Appointment has both lab order and imaging order

**Handling:**

- Each order independently updates appointment status
- Last order to release results marks appointment as completed
- This is acceptable behavior

### 3. Order Status Rollback

**Scenario:** Order status changes from `released` back to `verified`

**Handling:**

- Current design: No automatic rollback of appointment status
- Rationale: Once results are released, appointment is considered complete
- Future enhancement: Add rollback logic if needed

### 4. Payment Before Results Release

**Scenario:** Payment processed before results are released

**Handling:**

- Payment can still mark appointment as completed
- If results are released later, appointment already completed
- No conflict - idempotent operation

### 5. Cancelled Appointment with Active Order

**Scenario:** Appointment cancelled but order still being processed

**Handling:**

- Appointment status remains `cancelled`
- Order processing continues independently
- No sync from order to cancelled appointment
- Add check in sync method to skip if appointment is cancelled

## Benefits

### 1. Improved Data Consistency

- Appointment status always reflects order status
- No manual status updates needed
- Reduced data inconsistencies

### 2. Better User Experience

- Clear indication when appointment workflow is complete
- Accurate appointment status in dashboards
- Better reporting and analytics

### 3. Simplified Workflow

- Automatic status propagation
- Less manual intervention required
- Reduced staff workload

### 4. Better Reporting

- Accurate completion metrics
- Clear audit trail
- Better business intelligence

## Testing Strategy

### Unit Tests

1. **Test syncAppointmentStatusFromOrder()**
   - Verify status updates correctly
   - Verify completedAt timestamp set
   - Verify tenant isolation

2. **Test LabOrderService.releaseResults()**
   - Verify order status updated
   - Verify appointment status synced
   - Verify transaction rollback on error

3. **Test ImagingOrderService.releaseResults()**
   - Verify order status updated
   - Verify appointment status synced
   - Verify transaction rollback on error

### Integration Tests

1. **Complete Lab Order Workflow**
   - Create appointment
   - Check-in (creates lab order)
   - Collect sample
   - Process tests
   - Release results
   - Verify appointment marked as completed

2. **Complete Imaging Order Workflow**
   - Create appointment
   - Check-in (creates imaging order)
   - Perform imaging
   - Verify results
   - Release results
   - Verify appointment marked as completed

3. **Walk-in Order (No Appointment)**
   - Create lab order without appointment
   - Release results
   - Verify no errors thrown

### Manual Testing

1. Test in diagnostic center UI
2. Verify appointment status updates in real-time
3. Verify dashboard widgets reflect correct status
4. Verify reports show accurate completion data

## Migration Considerations

### Backward Compatibility

- Existing code continues to work
- No breaking changes to APIs
- Gradual rollout possible

### Data Migration

No data migration needed:

- New logic only affects future status changes
- Existing appointments remain unchanged
- Historical data not affected

## Future Enhancements

### 1. Configurable Status Mappings

Allow diagnostic centers to configure custom status mappings:

```typescript
interface StatusMapping {
  orderStatus: string;
  appointmentStatus: string;
}
```

### 2. Status Change Notifications

Send notifications when appointment status changes:

- SMS to patient
- Email notification
- Push notification

### 3. Status Change Audit Log

Track all status changes for compliance:

```typescript
interface StatusChangeLog {
  appointmentId: string;
  oldStatus: string;
  newStatus: string;
  triggeredBy: "order" | "payment" | "manual";
  orderId?: string;
  timestamp: Date;
}
```

### 4. Rollback Support

Add ability to rollback appointment status if order status changes:

```typescript
static async rollbackAppointmentStatus(
  tenantId: string,
  appointmentId: string,
  reason: string
): Promise<void>
```

## Implementation Checklist

- [ ] Add `syncAppointmentStatusFromOrder()` to UnifiedAppointmentService
- [ ] Add `updateOrderStatus()` to LabOrderService
- [ ] Add `releaseResults()` to LabOrderService
- [ ] Add `updateOrderStatus()` to ImagingOrderService
- [ ] Add `releaseResults()` to ImagingOrderService
- [ ] Update existing status change methods to call sync
- [ ] Add unit tests for sync method
- [ ] Add integration tests for complete workflows
- [ ] Update API documentation
- [ ] Test in staging environment
- [ ] Deploy to production

## Conclusion

This enhancement ensures appointment status stays synchronized with order status, providing better data consistency, improved user experience, and more accurate reporting. The implementation is backward compatible and can be rolled out gradually.
