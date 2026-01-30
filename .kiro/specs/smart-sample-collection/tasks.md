# Implementation Tasks: Smart Sample Collection

## Overview

This document outlines the implementation tasks for the Smart Sample Collection feature. All tasks MUST follow the templates defined in `documentation/templates/` with ZERO deviations.

**Critical Rules:**

- ✅ Follow templates EXACTLY - no deviations
- ✅ Complete ALL sections - no skipping
- ✅ Use service layer - NO raw database queries in API routes
- ✅ Use @healthai/ui components - NO custom UI components
- ✅ Add rate limiting to ALL API routes
- ✅ Validate ALL inputs with Zod schemas
- ✅ Use types from Prisma schema - NO invented fields
- ✅ Handle errors gracefully with user-friendly messages
- ✅ Add proper JSDoc comments everywhere
- ✅ Test thoroughly - unit, integration, E2E

**Performance Targets:**

- < 1 second initial load time
- < 200ms API response time
- < 100ms button tap response time

**Quality Standards:**

- Zero TypeScript errors
- Zero ESLint warnings
- 90%+ test coverage
- WCAG AA accessibility compliance

---

## Phase 1: Backend Foundation (Weeks 1-2)

### Task 1.1: Create Sample Types Definition

**File:** `packages/services/src/diagnostic/sample-types.ts`

**Template:** `documentation/templates/types-template.ts`

**Description:** Define all TypeScript types for sample collection feature using types from Prisma schema.

**Requirements Covered:** All (foundation)

**Acceptance Criteria:**

- [ ] File follows types-template.ts structure exactly
- [ ] All types derived from Prisma schema (SampleTracking, LabTest, LabOrder)
- [ ] ConsolidatedSample interface defined with all required fields
- [ ] SampleRequirementsResponse interface defined
- [ ] CollectSampleInput interface defined
- [ ] GenerateBarcodeInput interface defined
- [ ] No invented fields (all fields exist in Prisma schema)
- [ ] Proper TypeScript exports
- [ ] JSDoc comments for all interfaces

**Implementation Steps:**

1. Read Prisma schema for SampleTracking, LabTest, LabOrder models
2. Create SampleTrackingFromSchema interface matching Prisma exactly
3. Create ConsolidatedSample interface for frontend/API
4. Create API response types (SampleRequirementsResponse)
5. Create service input types (CollectSampleInput, GenerateBarcodeInput)
6. Add JSDoc comments explaining each type
7. Export all types

**Testing:**

- [ ] TypeScript compiles without errors
- [ ] All types properly exported
- [ ] No unused types

### Task 1.2: Create Sample Validation Schemas

**File:** `packages/services/src/diagnostic/sample-validation.ts`

**Template:** `documentation/templates/validation-template.ts`

**Description:** Define Zod validation schemas for all sample collection API requests.

**Requirements Covered:** 1, 3, 6, 7, 14

**Acceptance Criteria:**

- [ ] File follows validation-template.ts structure exactly
- [ ] BarcodeSchema validates format: SMP-YYYY-NNNNNN-SS
- [ ] SampleTypeSchema validates non-empty string
- [ ] ContainerTypeSchema validates non-empty string
- [ ] CollectSampleSchema validates single sample collection
- [ ] CollectSamplesRequestSchema validates array of samples
- [ ] SampleRequirementsQuerySchema validates includeSamples parameter
- [ ] GenerateBarcodeSchema validates barcode generation request
- [ ] Clear error messages for all validation failures
- [ ] TypeScript types inferred from schemas

**Implementation Steps:**

1. Create field-level schemas (BarcodeSchema, SampleTypeSchema, ContainerTypeSchema)
2. Create CollectSampleSchema with all required fields
3. Create CollectSamplesRequestSchema wrapping array
4. Create SampleRequirementsQuerySchema for query parameters
5. Create GenerateBarcodeSchema for barcode generation
6. Add clear error messages to all validators
7. Export all schemas and inferred types

**Testing:**

- [ ] Valid inputs pass validation
- [ ] Invalid inputs fail with clear error messages
- [ ] Barcode format validation works correctly
- [ ] TypeScript types inferred correctly

---

### Task 1.3: Implement Sample Consolidation Service

**File:** `packages/services/src/diagnostic/sample-consolidation-service.ts`

**Template:** `documentation/templates/service-template.ts`

**Description:** Implement core sample consolidation logic that groups tests by sample type and container.

**Requirements Covered:** 1, 3, 5, 12

**Acceptance Criteria:**

- [ ] File follows service-template.ts structure exactly
- [ ] Uses getDiagnosticTenantContext(tenantId)
- [ ] All methods are static
- [ ] consolidateSamples() groups tests by sampleType + container
- [ ] calculateVolumes() uses max sampleVolume from group
- [ ] Adds 10% buffer to calculated volumes
- [ ] Uses default volumes when sampleVolume is null (3ml blood, 5ml other)
- [ ] generateBarcodes() creates unique sequential barcodes
- [ ] getContainerColor() maps container names to colors
- [ ] Proper JSDoc comments on all methods
- [ ] Error handling with descriptive messages
- [ ] Private helper methods for internal logic

**Implementation Steps:**

1. Create SampleConsolidationService class
2. Implement consolidateSamples(tests) method:
   - Group tests by sampleType + container key
   - Calculate max volume per group
   - Add 10% buffer
   - Map container to color
   - Return ConsolidatedSample[]
3. Implement generateBarcodes(tenantId, orderId, count) method:
   - Query last barcode from database
   - Generate sequential barcodes with format SMP-YYYY-NNNNNN-SS
   - Return string[]
4. Implement private helper methods:
   - parseVolume(volume: string): number
   - getDefaultVolume(sampleType: string): number
   - getContainerColor(container: string): string
5. Add comprehensive JSDoc comments
6. Add error handling

**Testing:**

- [ ] Unit test: consolidateSamples groups correctly
- [ ] Unit test: volume calculation with buffer
- [ ] Unit test: default volumes when null
- [ ] Unit test: barcode generation sequential
- [ ] Unit test: container color mapping
- [ ] Property test: consolidation is idempotent
- [ ] Property test: all tests appear in exactly one sample

### Task 1.4: Enhance LabOrderService with collectSamples Method

**File:** `packages/services/src/diagnostic/lab-order-service.ts` (ENHANCE EXISTING)

**Template:** `documentation/templates/service-template.ts`

**Description:** Add collectSamples method to existing LabOrderService for creating SampleTracking records.

**Requirements Covered:** 6, 10, 15, 16, 17, 18, 19, 20, 21, 22

**Acceptance Criteria:**

- [ ] Follows service-template.ts structure
- [ ] Uses getDiagnosticTenantContext(tenantId)
- [ ] collectSamples() method is static
- [ ] Uses database transaction for atomicity
- [ ] Creates SampleTracking records for each sample
- [ ] Updates LabOrder status to "collected"
- [ ] Sets sampleCollectedAt timestamp
- [ ] Records collectedBy user ID
- [ ] Supports priority field (STAT, URGENT, ROUTINE)
- [ ] Supports fasting status recording
- [ ] Supports rejection reason recording
- [ ] Supports actual volume recording
- [ ] Supports collection site recording
- [ ] Proper error handling
- [ ] JSDoc comments

**Implementation Steps:**

1. Add collectSamples method to LabOrderService
2. Implement transaction logic:
   - Create SampleTracking record for each sample
   - Set collectedAt, collectedBy, status fields
   - Update LabOrder status and sampleCollectedAt
3. Add support for optional fields:
   - fastingStatus
   - rejectionReason
   - actualVolume
   - collectionSite
4. Add error handling for not found, duplicate barcode
5. Add JSDoc comments
6. Return updated order with samples

**Testing:**

- [ ] Unit test: creates SampleTracking records
- [ ] Unit test: updates order status
- [ ] Unit test: transaction rollback on error
- [ ] Unit test: duplicate barcode detection
- [ ] Integration test: full collection workflow

---

## Phase 2: API Layer (Weeks 3-4)

### Task 2.1: Enhance GET /api/lab-orders/[id] with Sample Requirements

**File:** `apps/diagnostic-center/app/api/lab-orders/[id]/route.ts` (ENHANCE EXISTING)

**Template:** `documentation/templates/api-template.ts`

**Description:** Enhance existing GET endpoint to optionally include consolidated sample requirements.

**Requirements Covered:** 7

**Acceptance Criteria:**

- [ ] Follows api-template.ts structure exactly
- [ ] All 5 sections complete (validation, types, handler, export, rate limit)
- [ ] Authentication check present
- [ ] Query parameter validation (includeSamples)
- [ ] Calls LabOrderService.getLabOrderById()
- [ ] Calls SampleConsolidationService.consolidateSamples() when includeSamples=true
- [ ] Returns consolidatedSamples field only when requested
- [ ] Backward compatible (no breaking changes)
- [ ] Rate limiting with RateLimitPresets.general
- [ ] Error handling with user-friendly messages
- [ ] JSDoc comments complete

**Implementation Steps:**

1. Import required services and validation schemas
2. Add query parameter validation for includeSamples
3. Enhance handler function:
   - Get order from LabOrderService
   - If includeSamples=true:
     - Extract tests from order items
     - Call SampleConsolidationService.consolidateSamples()
     - Add consolidatedSamples to response
4. Add error handling
5. Export with rate limiting

**Testing:**

- [ ] API test: GET without includeSamples returns order only
- [ ] API test: GET with includeSamples=true returns samples
- [ ] API test: consolidatedSamples field correct
- [ ] API test: authentication required
- [ ] API test: rate limiting works
- [ ] API test: error handling

### Task 2.2: Create POST /api/lab-orders/[id]/collect-samples

**File:** `apps/diagnostic-center/app/api/lab-orders/[id]/collect-samples/route.ts` (NEW)

**Template:** `documentation/templates/api-template.ts`

**Description:** Create new API endpoint for collecting samples and creating SampleTracking records.

**Requirements Covered:** 6, 10, 14, 15, 16, 17, 18, 19, 20, 21, 22

**Acceptance Criteria:**

- [ ] Follows api-template.ts structure exactly
- [ ] All 5 sections complete
- [ ] Authentication check present
- [ ] Request body validation with CollectSamplesRequestSchema
- [ ] Calls LabOrderService.collectSamples()
- [ ] NO raw database queries (uses service layer)
- [ ] Rate limiting with RateLimitPresets.general
- [ ] Error handling (400, 401, 404, 500)
- [ ] JSDoc comments complete
- [ ] Returns created samples and updated order

**Implementation Steps:**

1. Create new route file
2. Import services and validation schemas
3. Define RouteContext type for dynamic route
4. Implement handler function:
   - Authenticate user
   - Extract and validate request body
   - Call LabOrderService.collectSamples()
   - Return success response
5. Add error handling
6. Export with rate limiting

**Testing:**

- [ ] API test: successful collection creates SampleTracking
- [ ] API test: updates order status
- [ ] API test: validation errors return 400
- [ ] API test: authentication required
- [ ] API test: order not found returns 404
- [ ] API test: rate limiting works

---

### Task 2.3: Create POST /api/lab-orders/[id]/generate-barcode

**File:** `apps/diagnostic-center/app/api/lab-orders/[id]/generate-barcode/route.ts` (NEW)

**Template:** `documentation/templates/api-template.ts`

**Description:** Create API endpoint for on-demand barcode generation (hybrid approach).

**Requirements Covered:** 3

**Acceptance Criteria:**

- [ ] Follows api-template.ts structure exactly
- [ ] All 5 sections complete
- [ ] Authentication check present
- [ ] Request body validation with GenerateBarcodeSchema
- [ ] Calls SampleConsolidationService.generateBarcodes()
- [ ] NO raw database queries
- [ ] Rate limiting with RateLimitPresets.general
- [ ] Error handling complete
- [ ] JSDoc comments complete
- [ ] Returns generated barcode

**Implementation Steps:**

1. Create new route file
2. Import services and validation schemas
3. Define RouteContext type
4. Implement handler function:
   - Authenticate user
   - Extract and validate request body (orderId, sampleId)
   - Call SampleConsolidationService.generateBarcodes(tenantId, orderId, 1)
   - Return barcode
5. Add error handling
6. Export with rate limiting

**Testing:**

- [ ] API test: generates valid barcode
- [ ] API test: barcode format correct
- [ ] API test: sequential barcodes
- [ ] API test: authentication required
- [ ] API test: validation errors
- [ ] API test: rate limiting works

---

## Phase 3: Frontend Core (Weeks 5-6)

### Task 3.1: Create TubeColorIndicator Component

**File:** `apps/diagnostic-center/components/technician/tube-color-indicator.tsx` (NEW)

**Template:** `documentation/templates/component-template.tsx`

**Description:** Create reusable component for displaying color-coded tube type indicators.

**Requirements Covered:** 5

**Acceptance Criteria:**

- [ ] Follows component-template.tsx structure exactly
- [ ] All 8 sections complete
- [ ] Uses @healthai/ui components (Badge, Tooltip)
- [ ] NO custom UI components
- [ ] Supports all tube colors (EDTA, Plain, Gel, Citrate, Heparin, Fluoride, ESR)
- [ ] Size variants (sm, md, lg)
- [ ] Accessible (ARIA labels)
- [ ] Responsive design
- [ ] TypeScript strict mode
- [ ] JSDoc comments

**Implementation Steps:**

1. Create component file
2. Define TubeColorIndicatorProps interface
3. Define TUBE_COLORS mapping object
4. Implement component:
   - Map container name to color
   - Render colored bar/badge
   - Add tooltip with container name
5. Add size variants
6. Add accessibility attributes
7. Export component

**Testing:**

- [ ] Component test: renders correctly
- [ ] Component test: all colors display
- [ ] Component test: size variants work
- [ ] Component test: tooltip shows
- [ ] Visual test: matches design specs

### Task 3.2: Create SampleRequirementCard Component

**File:** `apps/diagnostic-center/components/technician/sample-requirement-card.tsx` (NEW)

**Template:** `documentation/templates/component-template.tsx`

**Description:** Create component for displaying individual sample requirements with collection controls.

**Requirements Covered:** 2, 3, 4, 6, 20, 21, 22

**Acceptance Criteria:**

- [ ] Follows component-template.tsx structure exactly
- [ ] All 8 sections complete
- [ ] Uses @healthai/ui components (Card, Badge, Button, Input, Label)
- [ ] NO custom UI components
- [ ] Displays tube color indicator
- [ ] Displays sample type and volume
- [ ] Lists tests using this sample
- [ ] Shows barcode (or "Print to generate")
- [ ] Print Label button
- [ ] Scan Barcode input field
- [ ] Mark as Collected checkbox
- [ ] Collection time display
- [ ] Actual volume input (optional)
- [ ] Collection site dropdown (optional)
- [ ] Status indicator (Pending/Collected)
- [ ] Accessible (labels, ARIA)
- [ ] Responsive design
- [ ] Touch-friendly (60×60px buttons)

**Implementation Steps:**

1. Create component file
2. Define SampleRequirementCardProps interface
3. Define component state
4. Implement event handlers:
   - handlePrintLabel
   - handleBarcodeScanned
   - handleMarkCollected
   - handleActualVolumeChange
   - handleCollectionSiteChange
5. Implement render logic:
   - Tube color indicator at top
   - Sample details section
   - Tests list
   - Barcode section
   - Action buttons
   - Status indicator
6. Add accessibility attributes
7. Add responsive styles
8. Export component

**Testing:**

- [ ] Component test: renders correctly
- [ ] Component test: print label triggers callback
- [ ] Component test: barcode scan validates
- [ ] Component test: mark collected updates state
- [ ] Component test: optional fields work
- [ ] Visual test: matches design specs
- [ ] Accessibility test: keyboard navigation
- [ ] Accessibility test: screen reader support

---

### Task 3.3: Create BarcodeLabelPrinter Component

**File:** `apps/diagnostic-center/components/technician/barcode-label-printer.tsx` (NEW)

**Template:** `documentation/templates/component-template.tsx`

**Description:** Create component for generating printable barcode labels.

**Requirements Covered:** 4, 8, 11

**Acceptance Criteria:**

- [ ] Follows component-template.tsx structure exactly
- [ ] All 8 sections complete
- [ ] Uses @healthai/ui components
- [ ] Print-optimized CSS (@media print)
- [ ] Label size: 2" × 1" (50.8mm × 25.4mm)
- [ ] Includes patient name
- [ ] Includes MRN
- [ ] Includes test names
- [ ] Includes scannable barcode (Code 128)
- [ ] Includes collection timestamp
- [ ] Includes sample type and container
- [ ] Page breaks between labels
- [ ] Proper margins (2mm)
- [ ] Barcode rendering (SVG or font)

**Implementation Steps:**

1. Create component file
2. Define BarcodeLabelPrinterProps interface
3. Implement barcode rendering (use barcode library or font)
4. Implement print-optimized layout
5. Add @media print CSS rules
6. Implement print function (window.print())
7. Add page break CSS
8. Export component

**Testing:**

- [ ] Component test: renders correctly
- [ ] Component test: print dialog opens
- [ ] Print test: labels print correctly on 2"×1" sheets
- [ ] Print test: barcodes scannable
- [ ] Print test: page breaks work
- [ ] Visual test: matches design specs

### Task 3.4: Create PatientVerificationModal Component

**File:** `apps/diagnostic-center/components/technician/patient-verification-modal.tsx` (NEW)

**Template:** `documentation/templates/component-template.tsx`

**Description:** Create full-screen modal for patient identity verification before sample collection.

**Requirements Covered:** 19

**Acceptance Criteria:**

- [ ] Follows component-template.tsx structure exactly
- [ ] All 8 sections complete
- [ ] Uses @healthai/ui components (Dialog, Button, Checkbox, Card)
- [ ] NO custom UI components
- [ ] Full-screen modal (cannot dismiss without action)
- [ ] Large text (24px for patient name)
- [ ] Warning icon at top
- [ ] Clear instructions
- [ ] Patient name, DOB, MRN display
- [ ] "Patient identity verified" checkbox
- [ ] "Patient unable to verify" checkbox (unconscious/infant)
- [ ] Cancel Collection button
- [ ] Verified - Proceed button (disabled until checkbox)
- [ ] Logs verification timestamp and technician ID
- [ ] Accessible
- [ ] Touch-friendly buttons (60×60px)

**Implementation Steps:**

1. Create component file
2. Define PatientVerificationModalProps interface
3. Define component state (verified, unableToVerify)
4. Implement event handlers:
   - handleVerified
   - handleUnableToVerify
   - handleCancel
   - handleProceed
5. Implement render logic:
   - Full-screen overlay
   - Warning header
   - Instructions
   - Patient info card
   - Verification checkboxes
   - Action buttons
6. Add accessibility attributes
7. Add touch-friendly styles
8. Export component

**Testing:**

- [ ] Component test: renders correctly
- [ ] Component test: proceed disabled until verified
- [ ] Component test: cancel triggers callback
- [ ] Component test: proceed triggers callback with timestamp
- [ ] Visual test: matches design specs
- [ ] Accessibility test: keyboard navigation
- [ ] Accessibility test: focus management

---

### Task 3.5: Create SampleRejectionModal Component

**File:** `apps/diagnostic-center/components/technician/sample-rejection-modal.tsx` (NEW)

**Template:** `documentation/templates/component-template.tsx`

**Description:** Create modal for rejecting samples with reason selection and recollection option.

**Requirements Covered:** 16

**Acceptance Criteria:**

- [ ] Follows component-template.tsx structure exactly
- [ ] All 8 sections complete
- [ ] Uses @healthai/ui components (Dialog, Button, RadioGroup, Card)
- [ ] NO custom UI components
- [ ] Rejection reasons: Hemolyzed, Clotted, Insufficient Volume, Lipemic, Contaminated, Other
- [ ] Reason descriptions
- [ ] Other reason text input
- [ ] Reject Sample button (red)
- [ ] Recollect with New Barcode button (blue)
- [ ] Warning about quality review logging
- [ ] Updates SampleTracking status to "rejected"
- [ ] Records rejection reason and timestamp
- [ ] Accessible
- [ ] Touch-friendly

**Implementation Steps:**

1. Create component file
2. Define SampleRejectionModalProps interface
3. Define rejection reasons array
4. Define component state (selectedReason, otherReason)
5. Implement event handlers:
   - handleReasonSelect
   - handleReject
   - handleRecollect
6. Implement render logic:
   - Rejection header
   - Reason radio buttons with descriptions
   - Other reason text input
   - Action buttons
   - Warning message
7. Add accessibility attributes
8. Export component

**Testing:**

- [ ] Component test: renders correctly
- [ ] Component test: reason selection works
- [ ] Component test: other reason input shows
- [ ] Component test: reject triggers callback
- [ ] Component test: recollect triggers callback
- [ ] Visual test: matches design specs

### Task 3.6: Enhance SampleCollectionModal Component

**File:** `apps/diagnostic-center/components/technician/sample-collection-modal.tsx` (ENHANCE EXISTING)

**Template:** `documentation/templates/component-template.tsx`

**Description:** Enhance existing modal to display consolidated sample requirements and support multi-sample collection.

**Requirements Covered:** 2, 3, 4, 6, 9, 10, 14, 17, 18, 19, 20, 21, 22

**Acceptance Criteria:**

- [ ] Follows component-template.tsx structure exactly
- [ ] All 8 sections complete
- [ ] Uses @healthai/ui components ONLY
- [ ] NO custom UI components
- [ ] Fetches order with ?includeSamples=true
- [ ] Shows PatientVerificationModal first
- [ ] Displays priority badge (STAT/URGENT/ROUTINE)
- [ ] Shows "Required Samples" section
- [ ] Renders SampleRequirementCard for each sample
- [ ] Shows fasting status warning if required
- [ ] Print All Labels button
- [ ] Save Progress button
- [ ] Complete Collection button (disabled until all collected)
- [ ] Progress indicator (X/Y samples collected)
- [ ] Success screen after completion
- [ ] Error handling with user-friendly messages
- [ ] Loading states
- [ ] Accessible
- [ ] Responsive
- [ ] Touch-friendly

**Implementation Steps:**

1. Read existing SampleCollectionModal component
2. Add new state:
   - samples: ConsolidatedSample[]
   - verificationComplete: boolean
   - fastingStatus: Map<sampleId, status>
   - collectionProgress: number
3. Enhance fetchOrderWithSamples to use ?includeSamples=true
4. Add PatientVerificationModal as first step
5. Implement handlePrintAllLabels
6. Implement handleSaveProgress
7. Implement handleCompleteCollection
8. Add fasting status verification for required tests
9. Add progress indicator
10. Add priority badge display
11. Update render logic to show all samples
12. Add error handling
13. Add loading states

**Testing:**

- [ ] Component test: fetches samples correctly
- [ ] Component test: patient verification required first
- [ ] Component test: print all labels works
- [ ] Component test: save progress works
- [ ] Component test: complete collection validates all samples
- [ ] Component test: fasting status required
- [ ] Component test: priority badge displays
- [ ] Integration test: full collection workflow
- [ ] Visual test: matches design specs
- [ ] Accessibility test: complete

---

## Phase 4: Visual Design & Critical Features (Weeks 7-8)

### Task 4.1: Implement Priority-Based Visual Design

**Files:** Multiple component files

**Description:** Implement priority-based color coding and visual indicators for STAT/URGENT/ROUTINE orders.

**Requirements Covered:** 18

**Acceptance Criteria:**

- [ ] STAT orders: red background (#FEE2E2), red border (3px #DC2626)
- [ ] STAT orders: lightning bolt icon, red badge, pulsing animation
- [ ] URGENT orders: yellow background (#FEF3C7), yellow border (2px #F59E0B)
- [ ] URGENT orders: clock icon, yellow badge
- [ ] ROUTINE orders: white background, gray border (1px #E5E7EB)
- [ ] Orders sorted: STAT → URGENT → ROUTINE
- [ ] Priority badge on sample cards
- [ ] STAT labels include red "STAT" text
- [ ] CSS animations for pulsing
- [ ] Accessible (not relying on color alone)

**Implementation Steps:**

1. Create priority badge component
2. Add priority styles to order cards
3. Implement pulsing animation for STAT
4. Add priority sorting to orders list
5. Add priority badge to sample cards
6. Update label printer to include STAT indicator
7. Add accessibility attributes (aria-label)
8. Test color contrast (WCAG AA)

**Testing:**

- [ ] Visual test: STAT orders red with pulsing
- [ ] Visual test: URGENT orders yellow
- [ ] Visual test: ROUTINE orders white
- [ ] Visual test: sorting works correctly
- [ ] Accessibility test: color contrast
- [ ] Accessibility test: screen reader announces priority

### Task 4.2: Implement Fasting Status Verification UI

**Files:** SampleCollectionModal, SampleRequirementCard

**Description:** Add fasting status verification UI with warning indicators.

**Requirements Covered:** 17

**Acceptance Criteria:**

- [ ] Yellow warning bar for fasting-required tests
- [ ] Shows fasting duration (e.g., "12 hour fast required")
- [ ] Radio buttons: "Patient Fasted" / "Patient Did Not Fast"
- [ ] Warning message when patient did not fast
- [ ] Allows collection to proceed even if not fasted
- [ ] Flags sample with "Non-Fasting" indicator
- [ ] Stores fasting status in SampleTracking
- [ ] Displays on result reports
- [ ] Accessible
- [ ] Touch-friendly radio buttons

**Implementation Steps:**

1. Add fasting status to sample state
2. Check LabTest.requiresFasting field
3. Render yellow warning bar if required
4. Add radio button group for status
5. Show warning if "Did Not Fast" selected
6. Allow collection to proceed
7. Pass fasting status to collectSamples API
8. Update SampleTracking with fasting status
9. Add accessibility attributes

**Testing:**

- [ ] Component test: warning shows for fasting tests
- [ ] Component test: radio buttons work
- [ ] Component test: warning shows when not fasted
- [ ] Component test: collection proceeds
- [ ] API test: fasting status saved
- [ ] Visual test: matches design specs

---

### Task 4.3: Implement Sample Rejection Interface

**Files:** SampleRequirementCard, SampleRejectionModal

**Description:** Add sample rejection interface with reason selection.

**Requirements Covered:** 16

**Acceptance Criteria:**

- [ ] "Reject Sample" button on collected samples
- [ ] Opens SampleRejectionModal
- [ ] Rejection reasons with descriptions
- [ ] Other reason text input
- [ ] Reject Sample button (red)
- [ ] Recollect with New Barcode button (blue)
- [ ] Updates SampleTracking status to "rejected"
- [ ] Records rejection reason and timestamp
- [ ] Maintains audit trail
- [ ] Tracks rejection metrics
- [ ] Accessible
- [ ] Touch-friendly

**Implementation Steps:**

1. Add "Reject Sample" button to SampleRequirementCard
2. Integrate SampleRejectionModal
3. Implement handleReject:
   - Call API to update SampleTracking
   - Set status to "rejected"
   - Record reason and timestamp
4. Implement handleRecollect:
   - Generate new barcode
   - Reset sample state
   - Allow recollection
5. Add rejection display in sample card
6. Add audit trail logging

**Testing:**

- [ ] Component test: reject button shows
- [ ] Component test: modal opens
- [ ] Component test: rejection updates status
- [ ] Component test: recollection generates new barcode
- [ ] API test: rejection saved correctly
- [ ] Visual test: matches design specs

---

### Task 4.4: Implement Progress Indicator

**Files:** SampleCollectionModal

**Description:** Add visual progress indicator showing collection completion.

**Requirements Covered:** 10

**Acceptance Criteria:**

- [ ] Progress bar showing percentage
- [ ] Text: "X of Y samples collected (Z%)"
- [ ] List of samples with status icons
- [ ] ✅ for collected samples with timestamp
- [ ] ⚪ for pending samples
- [ ] Complete Collection button disabled until 100%
- [ ] Smooth progress bar animation
- [ ] Accessible (aria-valuenow, aria-valuemin, aria-valuemax)

**Implementation Steps:**

1. Calculate collection progress
2. Render progress bar with percentage
3. Render progress text
4. Render samples status list
5. Add status icons (✅ collected, ⚪ pending)
6. Show collection timestamps
7. Disable Complete Collection until 100%
8. Add smooth CSS animation
9. Add accessibility attributes

**Testing:**

- [ ] Component test: progress calculates correctly
- [ ] Component test: progress bar updates
- [ ] Component test: status icons show
- [ ] Component test: button disabled until complete
- [ ] Visual test: animation smooth
- [ ] Accessibility test: screen reader announces progress

### Task 4.5: Implement Touch-Friendly Design

**Files:** All component files

**Description:** Ensure all interactive elements are touch-friendly for glove use.

**Requirements Covered:** All (UX)

**Acceptance Criteria:**

- [ ] All buttons minimum 60×60px (glove-friendly)
- [ ] Minimum 16px spacing between touch targets
- [ ] Large text for critical info (24px patient name)
- [ ] Large checkboxes (24×24px)
- [ ] Large radio buttons (20×20px)
- [ ] Touch feedback (visual response < 100ms)
- [ ] No hover-only interactions
- [ ] Works with wet gloves
- [ ] Works with thick gloves
- [ ] Tested on tablets

**Implementation Steps:**

1. Audit all buttons for size
2. Update button styles to min 60×60px
3. Add spacing between touch targets
4. Increase text size for critical info
5. Increase checkbox/radio size
6. Add touch feedback animations
7. Remove hover-only interactions
8. Test on tablets with gloves

**Testing:**

- [ ] Visual test: all buttons 60×60px minimum
- [ ] Visual test: spacing adequate
- [ ] Touch test: works with latex gloves
- [ ] Touch test: works with nitrile gloves
- [ ] Touch test: works with wet gloves
- [ ] Touch test: works on iPad
- [ ] Touch test: works on Android tablet

---

### Task 4.6: Implement Mobile/Tablet Optimization

**Files:** All component files

**Description:** Optimize layout and interactions for mobile and tablet devices.

**Requirements Covered:** All (UX)

**Acceptance Criteria:**

- [ ] Responsive breakpoints (mobile < 640px, tablet 640-1024px, desktop > 1024px)
- [ ] Mobile: full-width cards, stacked buttons
- [ ] Tablet: centered cards (max-width 600px)
- [ ] Desktop: centered cards (max-width 800px)
- [ ] Landscape mode support
- [ ] Portrait mode support
- [ ] No horizontal scrolling
- [ ] Touch-optimized scrolling
- [ ] Works on iOS Safari
- [ ] Works on Android Chrome

**Implementation Steps:**

1. Add responsive breakpoints
2. Update card layouts for mobile
3. Stack buttons vertically on mobile
4. Center cards on tablet/desktop
5. Test landscape mode
6. Test portrait mode
7. Remove horizontal scroll
8. Test on iOS Safari
9. Test on Android Chrome

**Testing:**

- [ ] Visual test: mobile layout correct
- [ ] Visual test: tablet layout correct
- [ ] Visual test: desktop layout correct
- [ ] Visual test: landscape mode works
- [ ] Visual test: portrait mode works
- [ ] Device test: iPhone
- [ ] Device test: iPad
- [ ] Device test: Android phone
- [ ] Device test: Android tablet

---

## Phase 5: Additional Features (Weeks 9-10)

### Task 5.1: Implement Collection Time Tracking

**Files:** SampleRequirementCard, SampleCollectionModal

**Description:** Track and display exact collection time for each sample.

**Requirements Covered:** 20

**Acceptance Criteria:**

- [ ] Records collection timestamp when marked collected
- [ ] Displays "Collected at: HH:MM AM/PM"
- [ ] Calculates time elapsed since collection
- [ ] Shows warning if exceeds stability limit
- [ ] Stores in SampleTracking.collectedAt
- [ ] Precision to the minute
- [ ] Timezone aware
- [ ] Accessible

**Implementation Steps:**

1. Record timestamp when sample marked collected
2. Display collection time in sample card
3. Calculate time elapsed
4. Add stability limit warnings (configurable per test)
5. Store in SampleTracking.collectedAt
6. Format time display
7. Add timezone handling

**Testing:**

- [ ] Component test: timestamp recorded
- [ ] Component test: time display correct
- [ ] Component test: elapsed time calculates
- [ ] Component test: warning shows when exceeded
- [ ] API test: timestamp saved correctly

### Task 5.2: Implement Actual Volume Verification

**Files:** SampleRequirementCard

**Description:** Allow recording actual volume collected when different from required.

**Requirements Covered:** 21

**Acceptance Criteria:**

- [ ] Optional "Actual Volume" input field
- [ ] Warning when actual < required
- [ ] Warning message: "Insufficient volume - Lab may not be able to run all tests"
- [ ] Notes field for explanation
- [ ] Stores in SampleTracking
- [ ] Flags sample for lab supervisor review
- [ ] Accessible
- [ ] Touch-friendly input

**Implementation Steps:**

1. Add actual volume input field
2. Compare actual vs required
3. Show warning if insufficient
4. Add notes field
5. Pass to collectSamples API
6. Store in SampleTracking
7. Flag for supervisor review
8. Add accessibility attributes

**Testing:**

- [ ] Component test: input field works
- [ ] Component test: warning shows when insufficient
- [ ] Component test: notes field works
- [ ] API test: actual volume saved
- [ ] API test: flagged for review

---

### Task 5.3: Implement Collection Site Documentation

**Files:** SampleRequirementCard

**Description:** Allow documenting which arm/site was used for collection.

**Requirements Covered:** 22

**Acceptance Criteria:**

- [ ] Optional "Collection Site" dropdown
- [ ] Options: Left Arm, Right Arm, Left Hand, Right Hand, Foot, Other
- [ ] Text field when "Other" selected
- [ ] Stores in SampleTracking
- [ ] Displays in patient history
- [ ] Helps plan future collections
- [ ] Accessible
- [ ] Touch-friendly dropdown

**Implementation Steps:**

1. Add collection site dropdown
2. Add options list
3. Add "Other" text field
4. Pass to collectSamples API
5. Store in SampleTracking
6. Display in patient history view
7. Add accessibility attributes

**Testing:**

- [ ] Component test: dropdown works
- [ ] Component test: other field shows
- [ ] API test: collection site saved
- [ ] Component test: displays in history

---

### Task 5.4: Implement Visual Sample Summary in Orders List

**Files:** Lab orders list component

**Description:** Add sample summary badge to orders list for quick overview.

**Requirements Covered:** 9

**Acceptance Criteria:**

- [ ] Badge shows sample count and types
- [ ] Format: "2 samples: 1× EDTA, 1× Serum"
- [ ] Color-coded indicators
- [ ] Single sample: "1 sample: EDTA (Purple)"
- [ ] Multiple samples: abbreviated format
- [ ] Uses same consolidation logic
- [ ] Accessible
- [ ] Responsive

**Implementation Steps:**

1. Add consolidatedSamples to orders list query
2. Calculate sample summary
3. Render badge with count and types
4. Add color indicators
5. Format text appropriately
6. Add accessibility attributes

**Testing:**

- [ ] Component test: badge renders
- [ ] Component test: single sample format
- [ ] Component test: multiple samples format
- [ ] Component test: colors correct
- [ ] Visual test: matches design specs

---

## Phase 6: Testing & Quality (Weeks 11-12)

### Task 6.1: Write Unit Tests for Services

**Files:** `*.test.ts` files in packages/services

**Description:** Write comprehensive unit tests for all service methods.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] SampleConsolidationService tests
  - [ ] consolidateSamples groups correctly
  - [ ] volume calculation with buffer
  - [ ] default volumes
  - [ ] barcode generation
  - [ ] container color mapping
- [ ] LabOrderService.collectSamples tests
  - [ ] creates SampleTracking records
  - [ ] updates order status
  - [ ] transaction rollback on error
  - [ ] duplicate barcode detection
- [ ] 90%+ code coverage
- [ ] All edge cases covered
- [ ] Clear test descriptions

**Implementation Steps:**

1. Create test files
2. Write tests for SampleConsolidationService
3. Write tests for LabOrderService.collectSamples
4. Test edge cases
5. Test error handling
6. Run coverage report
7. Fix gaps

**Testing:**

- [ ] All tests pass
- [ ] Coverage > 90%
- [ ] No flaky tests

### Task 6.2: Write API Tests

**Files:** `*.test.ts` files in apps/diagnostic-center/**tests**/api

**Description:** Write comprehensive API tests for all endpoints.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] GET /api/lab-orders/[id] tests
  - [ ] Without includeSamples
  - [ ] With includeSamples=true
  - [ ] Authentication required
  - [ ] Rate limiting
  - [ ] Error handling
- [ ] POST /api/lab-orders/[id]/collect-samples tests
  - [ ] Successful collection
  - [ ] Validation errors
  - [ ] Authentication required
  - [ ] Order not found
  - [ ] Rate limiting
- [ ] POST /api/lab-orders/[id]/generate-barcode tests
  - [ ] Barcode generation
  - [ ] Format validation
  - [ ] Sequential barcodes
  - [ ] Authentication required
- [ ] All status codes tested
- [ ] All error cases tested

**Implementation Steps:**

1. Create API test files
2. Write tests for GET endpoint
3. Write tests for collect-samples endpoint
4. Write tests for generate-barcode endpoint
5. Test authentication
6. Test rate limiting
7. Test error handling
8. Run tests

**Testing:**

- [ ] All tests pass
- [ ] All endpoints covered
- [ ] All status codes tested

---

### Task 6.3: Write Component Tests

**Files:** `*.test.tsx` files in apps/diagnostic-center/**tests**/components

**Description:** Write comprehensive component tests.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] TubeColorIndicator tests
- [ ] SampleRequirementCard tests
- [ ] BarcodeLabelPrinter tests
- [ ] PatientVerificationModal tests
- [ ] SampleRejectionModal tests
- [ ] SampleCollectionModal tests
- [ ] All user interactions tested
- [ ] All state changes tested
- [ ] All callbacks tested
- [ ] Accessibility tested

**Implementation Steps:**

1. Create component test files
2. Write tests for each component
3. Test user interactions
4. Test state changes
5. Test callbacks
6. Test accessibility
7. Run tests

**Testing:**

- [ ] All tests pass
- [ ] All components covered
- [ ] All interactions tested

---

### Task 6.4: Write Integration Tests

**Files:** `*.integration.test.ts` files

**Description:** Write end-to-end integration tests for complete workflows.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] Full collection workflow test
  - [ ] Open modal
  - [ ] Verify patient
  - [ ] Print labels
  - [ ] Scan barcodes
  - [ ] Mark collected
  - [ ] Complete collection
- [ ] Rejection workflow test
- [ ] Fasting status workflow test
- [ ] STAT order workflow test
- [ ] All critical paths tested

**Implementation Steps:**

1. Create integration test files
2. Write full collection workflow test
3. Write rejection workflow test
4. Write fasting status test
5. Write STAT order test
6. Run tests

**Testing:**

- [ ] All tests pass
- [ ] All workflows covered

---

### Task 6.5: Write Property-Based Tests

**Files:** `*.property.test.ts` files

**Description:** Write property-based tests for core logic.

**Requirements Covered:** 1, 12

**Acceptance Criteria:**

- [ ] Property 1: Sample consolidation grouping
  - [ ] Tests with identical sampleType + container are grouped
  - [ ] Validates: Requirements 1.2
- [ ] Property 2: Maximum volume selection
  - [ ] Consolidated volume equals max from group
  - [ ] Validates: Requirements 1.3, 12.2
- [ ] Property 3: Barcode uniqueness
  - [ ] All generated barcodes are unique
- [ ] Property 4: Consolidation idempotence
  - [ ] Consolidating twice gives same result
- [ ] Uses fast-check or similar library
- [ ] Runs 100+ test cases per property

**Implementation Steps:**

1. Install fast-check library
2. Write property test for consolidation grouping
3. Write property test for volume selection
4. Write property test for barcode uniqueness
5. Write property test for idempotence
6. Run tests with 100+ cases

**Testing:**

- [ ] All property tests pass
- [ ] No counterexamples found
- [ ] 100+ cases per property

### Task 6.6: Performance Testing

**Description:** Verify performance meets targets.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] Initial load < 1 second
- [ ] API response < 200ms
- [ ] Button tap response < 100ms
- [ ] Smooth animations (60fps)
- [ ] No memory leaks
- [ ] Works with 50+ samples
- [ ] Works with 100+ orders in queue

**Implementation Steps:**

1. Set up performance monitoring
2. Test initial load time
3. Test API response times
4. Test button response times
5. Test animation frame rates
6. Test memory usage
7. Test with large datasets
8. Optimize if needed

**Testing:**

- [ ] Load time < 1s
- [ ] API < 200ms
- [ ] Buttons < 100ms
- [ ] Animations 60fps
- [ ] No memory leaks

---

### Task 6.7: Accessibility Testing

**Description:** Verify WCAG AA compliance.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] Color contrast WCAG AA
- [ ] Keyboard navigation works
- [ ] Screen reader support
- [ ] Focus indicators visible
- [ ] ARIA labels present
- [ ] Form labels associated
- [ ] Error messages announced
- [ ] Success messages announced
- [ ] No keyboard traps
- [ ] Skip links work

**Implementation Steps:**

1. Run axe accessibility checker
2. Test keyboard navigation
3. Test with screen reader (NVDA/JAWS)
4. Test color contrast
5. Test focus indicators
6. Fix issues
7. Re-test

**Testing:**

- [ ] axe: 0 violations
- [ ] Keyboard: all functions accessible
- [ ] Screen reader: all content announced
- [ ] Color contrast: WCAG AA
- [ ] Focus: always visible

---

### Task 6.8: Cross-Browser Testing

**Description:** Verify compatibility across browsers.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] iOS Safari
- [ ] Android Chrome
- [ ] All features work
- [ ] No visual bugs
- [ ] No console errors

**Implementation Steps:**

1. Test on Chrome
2. Test on Firefox
3. Test on Safari
4. Test on Edge
5. Test on iOS Safari
6. Test on Android Chrome
7. Fix browser-specific issues

**Testing:**

- [ ] Chrome: works
- [ ] Firefox: works
- [ ] Safari: works
- [ ] Edge: works
- [ ] iOS: works
- [ ] Android: works

---

### Task 6.9: User Acceptance Testing

**Description:** Conduct UAT with lab technicians.

**Requirements Covered:** All

**Acceptance Criteria:**

- [ ] 5+ lab technicians test
- [ ] Senior technician (20+ years) tests
- [ ] Junior technician (< 1 year) tests
- [ ] Test with real workflows
- [ ] Test with gloves
- [ ] Test on tablets
- [ ] Collect feedback
- [ ] 95%+ satisfaction score
- [ ] < 3 days training time

**Implementation Steps:**

1. Recruit 5+ lab technicians
2. Prepare test scenarios
3. Conduct UAT sessions
4. Observe workflows
5. Collect feedback
6. Measure satisfaction
7. Measure training time
8. Fix critical issues
9. Re-test

**Testing:**

- [ ] 5+ technicians tested
- [ ] Satisfaction > 95%
- [ ] Training < 3 days
- [ ] Critical issues fixed

---

## Phase 7: Documentation & Deployment (Week 12)

### Task 7.1: Write API Documentation

**File:** `documentation/smart-sample-collection/api-endpoints.md`

**Description:** Document all API endpoints.

**Acceptance Criteria:**

- [ ] GET /api/lab-orders/[id] documented
- [ ] POST /api/lab-orders/[id]/collect-samples documented
- [ ] POST /api/lab-orders/[id]/generate-barcode documented
- [ ] Request/response examples
- [ ] Error codes documented
- [ ] Authentication documented
- [ ] Rate limits documented

**Implementation Steps:**

1. Create documentation file
2. Document each endpoint
3. Add request examples
4. Add response examples
5. Document error codes
6. Document authentication
7. Document rate limits

---

### Task 7.2: Write User Guide

**File:** `documentation/smart-sample-collection/user-guide.md`

**Description:** Write user guide for lab technicians.

**Acceptance Criteria:**

- [ ] Overview of feature
- [ ] Step-by-step workflows
- [ ] Screenshots
- [ ] Troubleshooting section
- [ ] FAQ section
- [ ] Video tutorials (optional)
- [ ] Printable quick reference card

**Implementation Steps:**

1. Create user guide file
2. Write overview
3. Document workflows with screenshots
4. Add troubleshooting section
5. Add FAQ section
6. Create quick reference card
7. Record video tutorials (optional)

---

### Task 7.3: Create Training Materials

**Files:** Training documents and videos

**Description:** Create training materials for lab technicians.

**Acceptance Criteria:**

- [ ] Training presentation
- [ ] Hands-on exercises
- [ ] Practice scenarios
- [ ] Assessment quiz
- [ ] Video tutorials
- [ ] Quick reference card
- [ ] Estimated training time: < 3 days

**Implementation Steps:**

1. Create training presentation
2. Design hands-on exercises
3. Create practice scenarios
4. Write assessment quiz
5. Record video tutorials
6. Design quick reference card
7. Test with pilot group

### Task 7.4: Deployment Preparation

**Description:** Prepare for production deployment.

**Acceptance Criteria:**

- [ ] Database migrations ready (if needed)
- [ ] Environment variables documented
- [ ] Deployment checklist created
- [ ] Rollback plan documented
- [ ] Monitoring configured
- [ ] Error tracking configured
- [ ] Performance monitoring configured
- [ ] Backup plan ready

**Implementation Steps:**

1. Review database schema changes
2. Create migrations (if needed)
3. Document environment variables
4. Create deployment checklist
5. Document rollback plan
6. Configure monitoring
7. Configure error tracking
8. Test deployment process

---

### Task 7.5: Soft Launch (1 Location)

**Description:** Deploy to one diagnostic center for pilot testing.

**Acceptance Criteria:**

- [ ] Deploy to production (1 location)
- [ ] Monitor for 1 week
- [ ] Collect user feedback
- [ ] Track metrics:
  - [ ] Sample rejection rate
  - [ ] Collection time
  - [ ] User satisfaction
  - [ ] Error rate
- [ ] Fix critical issues
- [ ] Validate ROI assumptions

**Implementation Steps:**

1. Select pilot location
2. Deploy to production
3. Train staff
4. Monitor usage
5. Collect feedback
6. Track metrics
7. Fix issues
8. Validate ROI

---

### Task 7.6: Full Launch (All Locations)

**Description:** Deploy to all diagnostic centers.

**Acceptance Criteria:**

- [ ] Deploy to all locations
- [ ] Train all staff
- [ ] Monitor for 2 weeks
- [ ] Collect feedback
- [ ] Track metrics
- [ ] Achieve success criteria:
  - [ ] 95%+ user satisfaction
  - [ ] < 5% sample rejection rate
  - [ ] 60%+ faster STAT processing
  - [ ] 30%+ faster morning rush
  - [ ] Zero wrong-patient incidents

**Implementation Steps:**

1. Schedule deployments
2. Deploy to all locations
3. Train all staff
4. Monitor usage
5. Collect feedback
6. Track metrics
7. Celebrate success!

---

## Success Criteria Summary

### Technical Success

- [ ] All 22 requirements implemented
- [ ] All templates followed exactly
- [ ] < 1 second initial load time
- [ ] < 200ms API response time
- [ ] < 100ms button tap response
- [ ] Zero TypeScript errors
- [ ] Zero ESLint warnings
- [ ] 90%+ test coverage
- [ ] WCAG AA accessibility compliance

### User Success

- [ ] 95%+ user satisfaction score
- [ ] < 3 days training time for new techs
- [ ] < 5% sample rejection rate (down from 8-12%)
- [ ] Zero wrong-patient incidents
- [ ] 60%+ faster STAT processing
- [ ] 30%+ faster morning rush

### Business Success

- [ ] Payback period < 18 months
- [ ] ROI > 100% in 3 years
- [ ] 50%+ reduction in sample rejections
- [ ] 70%+ reduction in training costs
- [ ] Positive doctor feedback
- [ ] Positive patient feedback

---

## Risk Mitigation

### Technical Risks

**Risk 1: Barcode Scanner Compatibility**

- **Mitigation:** Test with 5+ scanner models before launch
- **Fallback:** Manual barcode entry always available
- **Owner:** Tech Lead

**Risk 2: Performance on Older Tablets**

- **Mitigation:** Test on 3-year-old devices
- **Fallback:** Optimize bundle size, lazy loading
- **Owner:** Frontend Lead

**Risk 3: Offline Functionality**

- **Mitigation:** Implement PWA with service worker
- **Fallback:** Queue operations, sync when online
- **Owner:** Frontend Lead

### User Adoption Risks

**Risk 1: Resistance to Change**

- **Mitigation:** Involve senior techs in testing
- **Fallback:** Gradual rollout, keep old system available
- **Owner:** Product Manager

**Risk 2: Training Challenges**

- **Mitigation:** Video tutorials, practice mode
- **Fallback:** On-site training support
- **Owner:** Training Lead

**Risk 3: Workflow Disruption**

- **Mitigation:** Launch during low-volume period
- **Fallback:** Rollback plan ready
- **Owner:** Operations Manager

---

## Dependencies

### External Dependencies

- [ ] Barcode scanner hardware (USB/Bluetooth)
- [ ] Label printer (2" × 1" labels)
- [ ] Tablets (iOS/Android)
- [ ] Internet connectivity
- [ ] Barcode font or library

### Internal Dependencies

- [ ] @healthai/ui package (shared components)
- [ ] @healthai/services package (service layer)
- [ ] @healthai/database package (Prisma client)
- [ ] Existing LabOrderService
- [ ] Existing SampleTracking model
- [ ] Existing authentication system

### Team Dependencies

- [ ] Backend developer (service layer, APIs)
- [ ] Frontend developer (components, UI)
- [ ] QA engineer (testing)
- [ ] Designer (visual design review)
- [ ] Product manager (requirements, UAT)
- [ ] Lab technicians (UAT, feedback)

---

## Timeline

### Week 1-2: Backend Foundation

- Task 1.1: Sample Types
- Task 1.2: Validation Schemas
- Task 1.3: Sample Consolidation Service
- Task 1.4: LabOrderService Enhancement

### Week 3-4: API Layer

- Task 2.1: Enhanced GET endpoint
- Task 2.2: POST collect-samples
- Task 2.3: POST generate-barcode

### Week 5-6: Frontend Core

- Task 3.1: TubeColorIndicator
- Task 3.2: SampleRequirementCard
- Task 3.3: BarcodeLabelPrinter
- Task 3.4: PatientVerificationModal
- Task 3.5: SampleRejectionModal
- Task 3.6: Enhanced SampleCollectionModal

### Week 7-8: Visual Design & Critical Features

- Task 4.1: Priority-Based Visual Design
- Task 4.2: Fasting Status Verification
- Task 4.3: Sample Rejection Interface
- Task 4.4: Progress Indicator
- Task 4.5: Touch-Friendly Design
- Task 4.6: Mobile/Tablet Optimization

### Week 9-10: Additional Features

- Task 5.1: Collection Time Tracking
- Task 5.2: Actual Volume Verification
- Task 5.3: Collection Site Documentation
- Task 5.4: Visual Sample Summary

### Week 11-12: Testing & Quality

- Task 6.1: Unit Tests
- Task 6.2: API Tests
- Task 6.3: Component Tests
- Task 6.4: Integration Tests
- Task 6.5: Property-Based Tests
- Task 6.6: Performance Testing
- Task 6.7: Accessibility Testing
- Task 6.8: Cross-Browser Testing
- Task 6.9: User Acceptance Testing

### Week 12: Documentation & Deployment

- Task 7.1: API Documentation
- Task 7.2: User Guide
- Task 7.3: Training Materials
- Task 7.4: Deployment Preparation
- Task 7.5: Soft Launch
- Task 7.6: Full Launch

---

## Notes

### Template Compliance

This implementation MUST follow the templates exactly:

- `documentation/templates/api-template.ts` for all API routes
- `documentation/templates/service-template.ts` for all services
- `documentation/templates/component-template.tsx` for all components
- `documentation/templates/validation-template.ts` for all validation
- `documentation/templates/types-template.ts` for all types

### Code Quality

- Zero technical debt
- Senior engineer level quality (20+ years experience)
- Production-ready code
- Clean, efficient, secure
- Excellent performance

### Testing

- User will perform manual testing after development complete
- Include unit tests, API tests, component tests
- Property-based tests where applicable
- 90%+ test coverage

---

**This task list is complete and ready for implementation!** 🎉

**Total Tasks:** 35 tasks across 7 phases
**Estimated Timeline:** 12 weeks from start to full launch
**Estimated Cost:** ₹6,50,000 (development + training)
**Expected ROI:** 177% over 3 years
**Expected Impact:** Game-changer for diagnostic center operations
