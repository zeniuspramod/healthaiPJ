# Diagnostic Services Refactoring Patterns

## Overview

This document defines the standard patterns and conventions for refactoring large service files in the diagnostic services folder.

## File Organization Pattern

### Directory Structure

```
packages/services/src/diagnostic/
├── {domain}/
│   ├── {domain}-orchestrator.service.ts  (facade, 200-300 lines)
│   ├── {domain}-{responsibility-1}.service.ts  (200-350 lines)
│   ├── {domain}-{responsibility-2}.service.ts  (200-350 lines)
│   ├── {domain}-{responsibility-3}.service.ts  (200-350 lines)
│   └── {domain}-utils.ts  (shared utilities)
```

### Naming Conventions

**Service Files**: `{domain}-{responsibility}.service.ts`

- Examples: `home-collection-slot.service.ts`, `lab-order-creation.service.ts`
- Use kebab-case
- Be specific about responsibility

**Orchestrator Files**: `{domain}-orchestrator.service.ts`

- Always named with `-orchestrator` suffix
- Acts as facade maintaining original API

**Utility Files**: `{domain}-utils.ts`

- Contains pure helper functions
- No side effects where possible

## Service Class Pattern

### Standard Service Structure

```typescript
import { getDiagnosticTenantContext, DiagnosticTypes } from "@healthai/database";

/**
 * Service for managing {specific responsibility}
 * Follows ADR-001: Service Layer Pattern
 *
 * Responsibilities:
 * - {List key responsibilities}
 */
export class {Domain}{Responsibility}Service {
  /**
   * {Method description}
   * @param tenantId - Tenant identifier
   * @param {other params} - {descriptions}
   * @returns {return description}
   * @throws Error if {error conditions}
   */
  static async methodName(
    tenantId: string,
    // other parameters
  ): Promise<ReturnType> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Implementation
  }
}
```

### Key Principles

1. **Static Methods Only**: All service methods are static
2. **Tenant Context First**: First parameter is always `tenantId: string`
3. **Database Access**: Use `getDiagnosticTenantContext(tenantId)` to get db client
4. **JSDoc Comments**: Document all public methods
5. **Error Handling**: Preserve exact error messages from original service

## Orchestrator Pattern

### Facade Implementation

```typescript
import { HomeCollectionSlotService } from "./home-collection-slot.service";
import { HomeCollectionAppointmentService } from "./home-collection-appointment.service";
// ... other imports

/**
 * Orchestrator service for home collection operations
 * Maintains original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 */
export class HomeCollectionOrchestratorService {
  /**
   * Delegates to HomeCollectionSlotService.getAvailableSlots
   */
  static async getAvailableSlots(
    tenantId: string,
    pincode: string,
    date: Date,
  ): Promise<HomeCollectionAvailability[]> {
    return HomeCollectionSlotService.getAvailableSlots(tenantId, pincode, date);
  }

  /**
   * Complex workflow coordinating multiple services
   */
  static async bookSlot(
    tenantId: string,
    slotId: string,
  ): Promise<HomeCollectionSlot> {
    // Orchestrate multiple services
    const slot = await HomeCollectionSlotService.findSlotById(tenantId, slotId);

    if (!slot) {
      throw new Error("Home collection slot not found");
    }

    if (slot.bookedCount >= slot.maxCollections) {
      throw new Error("Home collection slot is fully booked");
    }

    return HomeCollectionSlotService.bookSlot(tenantId, slotId);
  }
}
```

### Orchestrator Rules

1. **Preserve Signatures**: Method signatures must match original service exactly
2. **Delegate Simple Methods**: Simple methods delegate directly to specialized service
3. **Coordinate Complex Workflows**: Complex methods orchestrate multiple services
4. **Preserve Error Behavior**: Throw same errors as original service
5. **No Business Logic**: Orchestrator should not contain business logic, only coordination

## Utility Extraction Pattern

### Pure Functions

```typescript
/**
 * Utility functions for home collection operations
 */

/**
 * Calculate booking percentage for a slot
 * @param bookedCount - Number of booked slots
 * @param maxCollections - Maximum capacity
 * @returns Booking percentage (0-100)
 */
export function calculateBookingPercentage(
  bookedCount: number,
  maxCollections: number,
): number {
  return maxCollections > 0 ? (bookedCount / maxCollections) * 100 : 0;
}

/**
 * Parse time window string to start and end times
 * @param timeWindow - Time window string (e.g., "09:00-11:00")
 * @returns Object with start and end time components
 */
export function parseTimeWindow(timeWindow: string): {
  startHours: number;
  startMinutes: number;
  endHours: number;
  endMinutes: number;
} {
  const [startStr, endStr] = timeWindow.split("-");
  const [startHours, startMinutes] = startStr.trim().split(":").map(Number);
  const [endHours, endMinutes] = endStr.trim().split(":").map(Number);

  return { startHours, startMinutes, endHours, endMinutes };
}
```

### Utility Rules

1. **Pure Functions**: No side effects, same input = same output
2. **Single Responsibility**: Each function does one thing
3. **Well Documented**: JSDoc for all exported functions
4. **Type Safe**: Use TypeScript types, avoid `any`
5. **Testable**: Easy to test in isolation

## Import/Export Pattern

### Barrel Export (index.ts)

```typescript
// packages/services/src/diagnostic/index.ts

// Home Collection Services
export { HomeCollectionOrchestratorService as HomeCollectionService } from "./home-collection/home-collection-orchestrator.service";
export { HomeCollectionSlotService } from "./home-collection/home-collection-slot.service";
export { HomeCollectionAppointmentService } from "./home-collection/home-collection-appointment.service";
// ... other exports

// Lab Order Services
export { LabOrderOrchestratorService as LabOrderService } from "./lab-order/lab-order-orchestrator.service";
// ... other exports
```

### Import Pattern in API Routes

```typescript
// Before refactoring
import { HomeCollectionService } from "@healthai/services";

// After refactoring (no change needed due to barrel export alias)
import { HomeCollectionService } from "@healthai/services";

// Or import specialized services directly if needed
import {
  HomeCollectionSlotService,
  HomeCollectionAppointmentService,
} from "@healthai/services";
```

## Transaction Handling Pattern

### Preserve Transaction Boundaries

```typescript
static async createRoute(
  tenantId: string,
  appointmentIds: string[],
  phlebotomistId: string,
): Promise<{ routeId: string; appointments: AppointmentWithDetails[] }> {
  const { db } = await getDiagnosticTenantContext(tenantId);

  // Validation logic...

  const routeId = `ROUTE-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

  // Use transaction to ensure atomicity (preserve from original)
  await db.$transaction(async (tx) => {
    // Update home collection slots
    if (slotIds.length > 0) {
      await tx.homeCollectionSlot.updateMany({
        where: { id: { in: slotIds }, tenantId },
        data: { routeId, routeStatus: "planned" },
      });
    }

    // Update lab orders
    await tx.labOrder.updateMany({
      where: { tenantId, patientId: { in: patientIds } },
      data: { routeId },
    });
  });

  // Fetch and return results...
}
```

### Transaction Rules

1. **Preserve Atomicity**: If original used transaction, new service must too
2. **Same Scope**: Transaction should cover same operations as original
3. **Error Rollback**: Errors within transaction should rollback all changes
4. **No Nested Transactions**: Avoid nesting transactions across service calls

## Error Handling Pattern

### Preserve Error Messages

```typescript
// Original error
throw new Error("Home collection slot not found");

// Refactored service - SAME error message
throw new Error("Home collection slot not found");
```

### Error Handling Rules

1. **Exact Messages**: Use identical error messages as original
2. **Same Error Types**: Use same error classes (Error, ValidationError, etc.)
3. **Preserve Context**: Include same error metadata
4. **Propagate Errors**: Let errors from specialized services propagate unchanged

## Method Distribution Guidelines

### Grouping by Responsibility

**Slot Management** (CRUD operations on slots):

- getAvailableSlots
- checkAvailability
- bookSlot
- releaseSlot
- createSlots
- bulkGenerateSlots
- findSlotById
- updateSlot

**Appointment Management** (appointment queries and updates):

- getAppointments
- getAppointmentForNotification
- assignPhlebotomist
- updateCollectionStatus

**Route Management** (route creation and optimization):

- createRoute
- calculateRouteEfficiency

**Sample Management** (sample tracking):

- submitSamples
- receiveSample
- getPendingSamples
- getSubmittedSamples

**Metrics & Analytics** (reporting):

- getMetrics
- getPhlebotomistPerformance
- getCollectionEfficiency

## File Size Guidelines

### Target Ranges

- **Specialized Services**: 200-350 lines
- **Orchestrator Services**: 200-300 lines
- **Utility Files**: 100-200 lines
- **Maximum Allowed**: 500 lines (hard limit)

### Line Counting

- Includes all lines: code, comments, imports, whitespace
- Use `wc -l` or similar to count
- If approaching 400 lines, consider further decomposition

## Refactoring Workflow

### Step-by-Step Process

1. **Analyze**: Read original service, document all methods
2. **Group**: Group methods by domain responsibility
3. **Extract Utilities**: Identify and extract shared helper functions
4. **Create Specialized Services**: Create one service per responsibility
5. **Create Orchestrator**: Build facade maintaining original API
6. **Update Imports**: Update all imports across codebase
7. **Delete Original**: Remove original service file
8. **Verify**: Confirm no broken imports, TypeScript compiles

### Validation Checklist

- [ ] All methods from original service are present in new services
- [ ] Method signatures match exactly
- [ ] Error messages are identical
- [ ] Transaction boundaries preserved
- [ ] All imports updated
- [ ] Original file deleted
- [ ] TypeScript compiles without errors
- [ ] No file exceeds 500 lines
- [ ] 90%+ files under 400 lines

## Common Pitfalls to Avoid

1. **Changing Method Signatures**: Keep parameters and return types identical
2. **Altering Error Messages**: Use exact same error text
3. **Breaking Transactions**: Maintain atomicity of multi-step operations
4. **Forgetting Imports**: Update all files that import the service
5. **Leaving Legacy Code**: Delete original file after refactoring
6. **Over-Decomposition**: Don't split cohesive logic unnecessarily
7. **Under-Documentation**: Document all public methods with JSDoc

## Example: Complete Refactoring

See `.kiro/specs/diagnostic-services-refactoring/design.md` for detailed examples of:

- Home Collection Service decomposition (1852 lines → 6 services)
- Lab Order Service decomposition
- Imaging Order Service decomposition
- And more...

## Questions?

Refer to:

- `requirements.md` - Full requirements specification
- `design.md` - Detailed design and architecture
- `tasks.md` - Step-by-step implementation tasks
