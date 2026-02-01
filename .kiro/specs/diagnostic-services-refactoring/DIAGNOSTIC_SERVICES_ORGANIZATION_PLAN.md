# Diagnostic Services Organization Plan

## Overview

This document proposes a comprehensive folder structure for organizing the 38 loose service files currently in `packages/services/src/diagnostic/`. The goal is to group related services by domain boundaries, improving discoverability and maintainability.

## Current State

**Already Organized (7 folders)**:

- `capacity/` - Capacity management (refactored)
- `home-collection/` - Home collection services (refactored)
- `imaging-order/` - Imaging order services (refactored)
- `lab-order/` - Lab order services (refactored)
- `unified-appointment/` - Unified appointment services (refactored)
- `user-schedule/` - User schedule services (refactored)
- `seed-data/` - Database seeding utilities

**Loose Files (38 files)** requiring organization:

```
campaign-service.ts
commission-service.ts
dashboard-service.ts
diagnostic-analytics-service.ts
diagnostic-config-service.ts
diagnostic-integration-service.ts
diagnostic-patient-service.ts
diagnostic-serviceable-area-service.ts
discount-service.ts
equipment-service.ts
holiday-service.ts
imaging-service-service.ts
inventory-service.ts
lab-test-service.ts
lead-service.ts
message-queue-service.ts
notification-service.ts
package-service.ts
payment-service.ts
purchase-order-service.ts
queue-processor.ts
queue-service.ts
receipt-service.ts
referring-provider-service.ts
reminder-service.ts
result-delivery-service.ts
result-service.ts
sample-consolidation-service.ts
sample-types.ts
sample-validation.ts
schedule-service.ts
seed-service.ts
state-service.ts
test-catalog-service.ts
test-parameter-service.ts
token-lock-helper.ts
vendor-service.ts
whatsapp-bot-service.ts
whatsapp-template-service.ts
```

## Proposed Folder Structure

### 1. Core Operations (`core/`)

**Purpose**: Essential operational services for patient flow and queue management

**Files to move**:

- `queue-service.ts` (907 lines) - Real-time patient queue management
- `queue-processor.ts` - Queue processing logic
- `diagnostic-patient-service.ts` - Patient management specific to diagnostic center
- `schedule-service.ts` - General scheduling operations
- `token-lock-helper.ts` - Token locking utilities for queue

**Rationale**: These services handle the core day-to-day operations of a diagnostic center - managing patient queues, tokens, and scheduling.

### 2. Lab & Testing (`lab-testing/`)

**Purpose**: Lab test catalog, parameters, and sample management

**Files to move**:

- `lab-test-service.ts` - Lab test catalog and constraints
- `test-catalog-service.ts` - Test catalog management
- `test-parameter-service.ts` - Test parameter definitions
- `sample-consolidation-service.ts` - Sample consolidation logic
- `sample-types.ts` - Sample type definitions
- `sample-validation.ts` - Sample validation utilities
- `imaging-service-service.ts` - Imaging service catalog

**Rationale**: These services manage the test catalog, parameters, and sample handling - the core testing domain.

### 3. Results & Reporting (`results/`)

**Purpose**: Test result management and delivery

**Files to move**:

- `result-service.ts` (713 lines) - Result management
- `result-delivery-service.ts` - Result delivery mechanisms
- `dashboard-service.ts` (548 lines) - Dashboard analytics
- `diagnostic-analytics-service.ts` - Analytics and reporting

**Rationale**: These services handle the output side of the diagnostic workflow - results, delivery, and analytics.

### 4. Financial (`financial/`)

**Purpose**: Payments, receipts, commissions, and discounts

**Files to move**:

- `payment-service.ts` (518 lines) - Payment processing
- `receipt-service.ts` - Receipt generation
- `commission-service.ts` - Commission calculations
- `discount-service.ts` - Discount management
- `package-service.ts` - Test package pricing

**Rationale**: These services handle all financial transactions and pricing logic.

### 5. Inventory & Supply Chain (`inventory/`)

**Purpose**: Equipment, inventory, vendors, and purchase orders

**Files to move**:

- `equipment-service.ts` - Equipment management
- `inventory-service.ts` - Inventory tracking
- `vendor-service.ts` - Vendor management
- `purchase-order-service.ts` (512 lines) - Purchase order management

**Rationale**: These services manage the supply chain and inventory operations.

### 6. Marketing & CRM (`marketing/`)

**Purpose**: Campaigns, leads, and referring providers

**Files to move**:

- `campaign-service.ts` - Marketing campaign management
- `lead-service.ts` - Lead tracking and conversion
- `referring-provider-service.ts` (515 lines) - Referring provider management

**Rationale**: These services handle marketing, lead generation, and provider relationships.

### 7. Communication (`communication/`)

**Purpose**: Notifications, reminders, and messaging

**Files to move**:

- `notification-service.ts` - User notifications
- `reminder-service.ts` - Appointment reminders
- `message-queue-service.ts` - Message queue management
- `whatsapp-bot-service.ts` - WhatsApp bot integration
- `whatsapp-template-service.ts` - WhatsApp template management

**Rationale**: These services handle all forms of communication with patients and staff.

### 8. Configuration (`config/`)

**Purpose**: System configuration and administrative settings

**Files to move**:

- `diagnostic-config-service.ts` - Diagnostic center configuration
- `diagnostic-integration-service.ts` (495 lines) - Third-party integrations
- `diagnostic-serviceable-area-service.ts` - Service area management
- `holiday-service.ts` - Holiday calendar management
- `state-service.ts` - State/region management
- `seed-service.ts` - Database seeding utilities

**Rationale**: These services manage system-wide configuration and setup.

## Target Directory Structure

```
packages/services/src/diagnostic/
├── capacity/                           # ✅ Already organized
├── home-collection/                    # ✅ Already organized
├── imaging-order/                      # ✅ Already organized
├── lab-order/                          # ✅ Already organized
├── unified-appointment/                # ✅ Already organized
├── user-schedule/                      # ✅ Already organized
├── seed-data/                          # ✅ Already organized
│
├── core/                               # 🆕 Core operations
│   ├── queue-service.ts
│   ├── queue-processor.ts
│   ├── diagnostic-patient-service.ts
│   ├── schedule-service.ts
│   └── token-lock-helper.ts
│
├── lab-testing/                        # 🆕 Lab & testing
│   ├── lab-test-service.ts
│   ├── test-catalog-service.ts
│   ├── test-parameter-service.ts
│   ├── sample-consolidation-service.ts
│   ├── sample-types.ts
│   ├── sample-validation.ts
│   └── imaging-service-service.ts
│
├── results/                            # 🆕 Results & reporting
│   ├── result-service.ts
│   ├── result-delivery-service.ts
│   ├── dashboard-service.ts
│   └── diagnostic-analytics-service.ts
│
├── financial/                          # 🆕 Financial
│   ├── payment-service.ts
│   ├── receipt-service.ts
│   ├── commission-service.ts
│   ├── discount-service.ts
│   └── package-service.ts
│
├── inventory/                          # 🆕 Inventory & supply chain
│   ├── equipment-service.ts
│   ├── inventory-service.ts
│   ├── vendor-service.ts
│   └── purchase-order-service.ts
│
├── marketing/                          # 🆕 Marketing & CRM
│   ├── campaign-service.ts
│   ├── lead-service.ts
│   └── referring-provider-service.ts
│
├── communication/                      # 🆕 Communication
│   ├── notification-service.ts
│   ├── reminder-service.ts
│   ├── message-queue-service.ts
│   ├── whatsapp-bot-service.ts
│   └── whatsapp-template-service.ts
│
└── config/                             # 🆕 Configuration
    ├── diagnostic-config-service.ts
    ├── diagnostic-integration-service.ts
    ├── diagnostic-serviceable-area-service.ts
    ├── holiday-service.ts
    ├── state-service.ts
    └── seed-service.ts
```

## File Movement Plan

### Phase 1: Create Directories

Create 8 new directories:

- `core/`
- `lab-testing/`
- `results/`
- `financial/`
- `inventory/`
- `marketing/`
- `communication/`
- `config/`

### Phase 2: Move Files by Domain

**Core Operations (5 files)**:

```bash
mv queue-service.ts core/
mv queue-processor.ts core/
mv diagnostic-patient-service.ts core/
mv schedule-service.ts core/
mv token-lock-helper.ts core/
```

**Lab & Testing (7 files)**:

```bash
mv lab-test-service.ts lab-testing/
mv test-catalog-service.ts lab-testing/
mv test-parameter-service.ts lab-testing/
mv sample-consolidation-service.ts lab-testing/
mv sample-types.ts lab-testing/
mv sample-validation.ts lab-testing/
mv imaging-service-service.ts lab-testing/
```

**Results & Reporting (4 files)**:

```bash
mv result-service.ts results/
mv result-delivery-service.ts results/
mv dashboard-service.ts results/
mv diagnostic-analytics-service.ts results/
```

**Financial (5 files)**:

```bash
mv payment-service.ts financial/
mv receipt-service.ts financial/
mv commission-service.ts financial/
mv discount-service.ts financial/
mv package-service.ts financial/
```

**Inventory & Supply Chain (4 files)**:

```bash
mv equipment-service.ts inventory/
mv inventory-service.ts inventory/
mv vendor-service.ts inventory/
mv purchase-order-service.ts inventory/
```

**Marketing & CRM (3 files)**:

```bash
mv campaign-service.ts marketing/
mv lead-service.ts marketing/
mv referring-provider-service.ts marketing/
```

**Communication (5 files)**:

```bash
mv notification-service.ts communication/
mv reminder-service.ts communication/
mv message-queue-service.ts communication/
mv whatsapp-bot-service.ts communication/
mv whatsapp-template-service.ts communication/
```

**Configuration (6 files)**:

```bash
mv diagnostic-config-service.ts config/
mv diagnostic-integration-service.ts config/
mv diagnostic-serviceable-area-service.ts config/
mv holiday-service.ts config/
mv state-service.ts config/
mv seed-service.ts config/
```

### Phase 3: Update Imports

Search for all imports of moved services and update paths:

**Example**:

```typescript
// Before
import { QueueService } from "@healthai/services";

// After (no change needed if barrel export is updated)
import { QueueService } from "@healthai/services";
```

The barrel export (`packages/services/src/index.ts`) will be updated to re-export from new locations.

### Phase 4: Update Barrel Exports

Update `packages/services/src/diagnostic/index.ts` (if it exists) or `packages/services/src/index.ts`:

```typescript
// Core operations
export * from "./diagnostic/core/queue-service";
export * from "./diagnostic/core/queue-processor";
export * from "./diagnostic/core/diagnostic-patient-service";
export * from "./diagnostic/core/schedule-service";
export * from "./diagnostic/core/token-lock-helper";

// Lab & testing
export * from "./diagnostic/lab-testing/lab-test-service";
export * from "./diagnostic/lab-testing/test-catalog-service";
export * from "./diagnostic/lab-testing/test-parameter-service";
export * from "./diagnostic/lab-testing/sample-consolidation-service";
export * from "./diagnostic/lab-testing/sample-types";
export * from "./diagnostic/lab-testing/sample-validation";
export * from "./diagnostic/lab-testing/imaging-service-service";

// Results & reporting
export * from "./diagnostic/results/result-service";
export * from "./diagnostic/results/result-delivery-service";
export * from "./diagnostic/results/dashboard-service";
export * from "./diagnostic/results/diagnostic-analytics-service";

// Financial
export * from "./diagnostic/financial/payment-service";
export * from "./diagnostic/financial/receipt-service";
export * from "./diagnostic/financial/commission-service";
export * from "./diagnostic/financial/discount-service";
export * from "./diagnostic/financial/package-service";

// Inventory & supply chain
export * from "./diagnostic/inventory/equipment-service";
export * from "./diagnostic/inventory/inventory-service";
export * from "./diagnostic/inventory/vendor-service";
export * from "./diagnostic/inventory/purchase-order-service";

// Marketing & CRM
export * from "./diagnostic/marketing/campaign-service";
export * from "./diagnostic/marketing/lead-service";
export * from "./diagnostic/marketing/referring-provider-service";

// Communication
export * from "./diagnostic/communication/notification-service";
export * from "./diagnostic/communication/reminder-service";
export * from "./diagnostic/communication/message-queue-service";
export * from "./diagnostic/communication/whatsapp-bot-service";
export * from "./diagnostic/communication/whatsapp-template-service";

// Configuration
export * from "./diagnostic/config/diagnostic-config-service";
export * from "./diagnostic/config/diagnostic-integration-service";
export * from "./diagnostic/config/diagnostic-serviceable-area-service";
export * from "./diagnostic/config/holiday-service";
export * from "./diagnostic/config/state-service";
export * from "./diagnostic/config/seed-service";
```

### Phase 5: Verify TypeScript Compilation

Run TypeScript compilation to ensure no broken imports:

```bash
npm run build
```

## Benefits of This Organization

### 1. Improved Discoverability

Developers can quickly locate services by domain:

- Need payment logic? → `financial/`
- Need queue management? → `core/`
- Need test catalog? → `lab-testing/`

### 2. Reduced Cognitive Load

Each folder contains 3-7 related services instead of 38 mixed services in one directory.

### 3. Better Separation of Concerns

Clear domain boundaries make it easier to:

- Understand service responsibilities
- Identify dependencies between domains
- Plan future refactoring

### 4. Easier Onboarding

New developers can understand the system architecture by browsing folder structure.

### 5. Scalability

As new services are added, they have clear homes based on domain.

## Impact Analysis

### Files Affected

- **38 service files** will be moved to new folders
- **Barrel export file** (`packages/services/src/index.ts`) will be updated
- **All files importing these services** will need path updates (if not using barrel exports)

### Risk Assessment

- **Low Risk**: If all imports use barrel exports (`@healthai/services`), no consumer code changes needed
- **Medium Risk**: If some imports use relative paths, those will break and need updates
- **Mitigation**: Search codebase for all imports before moving files

### Testing Requirements

1. Run TypeScript compilation after moving files
2. Run full test suite to verify no broken imports
3. Verify all API routes still function correctly

## Execution Checklist

- [x] Get approval for proposed folder structure
- [x] Create 8 new directories
- [x] Move 38 files to appropriate folders
- [x] Update barrel exports in `packages/services/src/index.ts`
- [x] Search for and update any relative imports
- [x] Run TypeScript compilation (`npm run build`)
- [x] Run test suite (`npm run test`)
- [x] Verify no broken imports
- [x] Update this document with completion status

## Completion Status

✅ **COMPLETED** - All 38 diagnostic service files have been successfully organized into 8 domain-focused folders.

### Summary of Changes

**Directories Created**: 8 new folders

- `core/` - 5 files
- `lab-testing/` - 7 files
- `results/` - 4 files
- `financial/` - 5 files
- `inventory/` - 4 files
- `marketing/` - 3 files
- `communication/` - 5 files
- `config/` - 6 files

**Files Moved**: 38 service files organized by domain

**Imports Updated**:

- 15 internal import paths fixed across services
- Barrel export file (`packages/services/src/index.ts`) updated with new paths
- All imports now use correct relative paths

**Validation**:

- ✅ TypeScript compilation successful (0 errors)
- ✅ All imports resolved correctly
- ✅ Zero breaking changes (all exports maintain backward compatibility)

### Final Structure

```
packages/services/src/diagnostic/
├── capacity/                    (7 files - refactored)
├── communication/               (5 files - organized)
├── config/                      (6 files - organized)
├── core/                        (5 files - organized)
├── financial/                   (5 files - organized)
├── home-collection/             (7 files - refactored)
├── imaging-order/               (8 files - refactored)
├── inventory/                   (4 files - organized)
├── lab-order/                   (7 files - refactored)
├── lab-testing/                 (7 files - organized)
├── marketing/                   (3 files - organized)
├── results/                     (4 files - organized)
├── seed-data/                   (5 files - existing)
├── unified-appointment/         (9 files - refactored)
└── user-schedule/               (6 files - refactored)
```

**Total**: 15 organized folders, 0 loose files in root diagnostic directory

## Alternative Considerations

### Alternative 1: Fewer Folders

Combine some domains (e.g., merge `marketing/` into `communication/`).

**Pros**: Fewer folders to navigate
**Cons**: Less clear domain boundaries

### Alternative 2: More Granular Folders

Split domains further (e.g., separate `payments/` from `financial/`).

**Pros**: Even more focused folders
**Cons**: Too many folders can be overwhelming

### Alternative 3: Keep Current Structure

Leave files in root diagnostic folder.

**Pros**: No migration effort
**Cons**: Continues current discoverability and maintainability issues

**Recommendation**: Proceed with proposed 8-folder structure as it balances granularity with simplicity.

## Next Steps

1. **Review and Approval**: Present this plan to the team for feedback
2. **Execution**: Follow the file movement plan
3. **Validation**: Run tests and verify compilation
4. **Documentation**: Update architecture docs to reflect new structure

## Conclusion

This organization plan provides a clear, domain-driven structure for the diagnostic services folder. By grouping related services into 8 focused folders, we improve discoverability, reduce cognitive load, and set the foundation for future scalability.

The migration is low-risk if barrel exports are used consistently, and provides immediate benefits in code organization and maintainability.
