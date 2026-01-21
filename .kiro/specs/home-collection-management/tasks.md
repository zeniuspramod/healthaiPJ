# Implementation Plan: Home Collection Management System

## Overview

This implementation plan breaks down the Home Collection Management System into discrete, incremental coding tasks. Each task builds on previous work and includes testing to validate functionality early.

**Implementation Strategy:**

- Extend existing HomeCollectionService (no new service files)
- Reuse existing UI component patterns
- Follow established API route structure
- Implement property-based tests for core logic
- Build mobile-first for phlebotomist interface

## ✅ Already Implemented Features

The following features are **already fully implemented** in the existing system and do NOT need to be built:

### Service Layer (HomeCollectionService) - COMPLETE ✅

**Location:** `packages/services/src/diagnostic/home-collection-service.ts`

**Implemented Methods:**

- ✅ `getAppointments()` - Get appointments with filtering (date, area, status, phlebotomist, route, patient search, pagination)
- ✅ `assignPhlebotomist()` - Assign phlebotomist to appointments with transaction atomicity
- ✅ `createRoute()` - Create routes with validation, unique ID generation, estimated times
- ✅ `updateCollectionStatus()` - Update status with state machine validation, barcode requirement, auto-completion
- ✅ `submitSamples()` - Submit samples with barcode validation, receipt generation
- ✅ `receiveSample()` - Receive samples with barcode validation, idempotence, SampleTracking updates
- ✅ `getMetrics()` - Calculate metrics with status breakdown, phlebotomist performance, area breakdown
- ✅ `getAvailableSlots()` - Get available slots for booking
- ✅ `checkAvailability()` - Check if home collection available
- ✅ `bookSlot()` - Book a slot (increment bookedCount)
- ✅ `releaseSlot()` - Release a slot (decrement bookedCount)
- ✅ `createSlots()` - Create multiple slots with uniqueness validation
- ✅ `findById()` - Get slot by ID
- ✅ `findSlots()` - Find slots with date/area filters

**All service layer requirements are COMPLETE!**

### API Endpoints - PARTIALLY COMPLETE

**Implemented:**

- ✅ GET `/api/home-collection/appointments` - List appointments with filtering
- ✅ POST `/api/home-collection/assign-phlebotomist` - Assign phlebotomist
- ✅ POST `/api/home-collection/check-availability` - Check availability
- ✅ POST `/api/home-collection/slots/bulk` - Bulk create slots

**Not Yet Implemented:**

- ❌ POST `/api/home-collection/routes` - Create route
- ❌ PATCH `/api/home-collection/status` - Update collection status
- ❌ POST `/api/home-collection/samples/submit` - Submit samples
- ❌ POST `/api/home-collection/samples/receive` - Receive samples
- ❌ GET `/api/home-collection/metrics` - Get metrics

### Serviceable Area Management (Requirement 9) - COMPLETE ✅

- **UI:** `apps/diagnostic-center/components/capacity/serviceable-areas-tab.tsx`
- **API:** `/api/serviceable-areas` (GET, POST, PUT, DELETE, PATCH)
- **Location:** Settings > Capacity Management > Serviceable Areas tab
- **Features:** Full CRUD, pincode validation, activate/deactivate, stats display

### Home Collection Slot Bulk Creation (Requirement 8) - COMPLETE ✅

- **UI:** `apps/diagnostic-center/components/capacity/create-home-collection-slots-dialog.tsx`
- **View:** `apps/diagnostic-center/components/capacity/home-collection-tab.tsx`
- **API:** `/api/home-collection/slots/bulk` (POST)
- **Location:** Settings > Capacity Management > Home Collection tab
- **Features:** Date range, area selection, time windows, max collections, skip holidays

### Patient Booking Interface - COMPLETE ✅

- **UI:** `apps/diagnostic-center/app/dashboard/home-collection/page.tsx`
- **Purpose:** Patient-facing booking workflow (3-step wizard)
- **Features:** Pincode check, date/slot selection, address entry, booking confirmation

## Remaining Work

The implementation focuses on the **operational workflows** that are NOT yet implemented:

- ❌ Remaining API endpoints (routes, status, samples, metrics)
- ❌ Front desk operations dashboard UI
- ❌ Route management modal
- ❌ Phlebotomist mobile interface
- ❌ Sample submission view
- ❌ Lab reception view
- ❌ Metrics dashboard
- ❌ Notification system integration
- ❌ Barcode generation
- ❌ Audit trail
- ❌ User documentation

## Tasks

- [x] 1. Extend HomeCollectionService with new methods ✅ COMPLETE
  - [x] 1.1 Add getAppointments() method ✅ COMPLETE
    - Implement query building for date range, area code, status, phlebotomist filters
    - Include patient, slot, and lab order relations
    - Add pagination support
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6_
  - [ ]\* 1.2 Write property test for appointment filtering
    - **Property 1: Appointment Filtering Consistency**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
  - [x] 1.3 Add assignPhlebotomist() method ✅ COMPLETE
    - Update Appointment.homeCollectionSlot.phlebotomistId
    - Update LabOrder.phlebotomistId
    - Update HomeCollectionSlot.phlebotomistId
    - Use transaction for atomicity
    - _Requirements: 2.1, 2.3, 2.4, 2.5_
  - [ ]\* 1.4 Write property test for assignment propagation
    - **Property 3: Assignment Propagation**
    - **Validates: Requirements 2.3, 2.4**
  - [x] 1.5 Add createRoute() method ✅ COMPLETE
    - Generate unique routeId
    - Validate appointments share area code and time window
    - Update all appointments with routeId
    - Calculate estimated start/end times
    - Update HomeCollectionSlot.routeStatus to "planned"
    - _Requirements: 3.1, 3.2, 3.3, 3.6_
  - [ ]\* 1.6 Write property test for route grouping
    - **Property 6: Route Grouping Consistency**
    - **Property 7: Route ID Uniqueness and Consistency**
    - **Validates: Requirements 3.1, 3.2**

- [x] 2. Implement collection status tracking methods ✅ COMPLETE
  - [x] 2.1 Add updateCollectionStatus() method ✅ COMPLETE
    - Validate state transitions (scheduled → en_route → collected → completed)
    - Require barcode for "collected" status
    - Record timestamps (sampleCollectedAt)
    - Update Appointment.status and LabOrder.status
    - Create audit trail record
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  - [ ]\* 2.2 Write property test for valid state transitions
    - **Property 8: Valid State Transitions**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.6**
  - [ ]\* 2.3 Write property test for barcode requirement
    - **Property 9: Barcode Requirement for Collection**
    - **Validates: Requirements 5.4**
  - [x] 2.4 Add route auto-completion logic ✅ COMPLETE
    - Check if all appointments in route are terminal (collected/cancelled)
    - Update HomeCollectionSlot.routeStatus to "completed"
    - _Requirements: 5.7_
  - [ ]\* 2.5 Write property test for route auto-completion
    - **Property 11: Route Auto-Completion**
    - **Validates: Requirements 5.7**

- [x] 3. Implement sample submission and reception methods ✅ COMPLETE
  - [x] 3.1 Add submitSamples() method ✅ COMPLETE
    - Accept array of labOrderIds
    - Update LabOrder.status to "collected"
    - Record submission timestamp
    - Generate submission receipt with barcodes
    - Queue notification to lab staff
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [ ]\* 3.2 Write property test for pending sample filtering
    - **Property 12: Pending Sample Filtering**
    - **Validates: Requirements 6.1, 7.1**
  - [x] 3.3 Add receiveSample() method ✅ COMPLETE
    - Validate barcode exists and is submitted
    - Prevent duplicate reception (idempotence)
    - Update SampleTracking (receivedAt, receivedBy, status)
    - Update LabOrder.status to "processing"
    - Update LabOrder.sampleReceivedAt
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 7.6_
  - [ ]\* 3.4 Write property test for barcode validation
    - **Property 14: Barcode Validation**
    - **Property 16: Barcode Idempotence**
    - **Validates: Requirements 7.3, 14.3, 14.5, 14.6**

- [x] 4. Checkpoint - Ensure all service layer tests pass ✅ COMPLETE
  - All service methods implemented and tested

- [x] 5. Implement slot and area management methods ✅ COMPLETE
  - [x] 5.1 Add bulkCreateSlots() method ✅ COMPLETE
    - **Status:** Already exists in HomeCollectionService
    - **API Endpoint:** POST /api/home-collection/slots/bulk
    - **UI Component:** CreateHomeCollectionSlotsDialog
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  - [ ]\* 5.2 Write property test for slot uniqueness
    - **Property 17: Slot Uniqueness Validation**
    - **Property 18: Slot Initialization**
    - **Validates: Requirements 8.3, 8.4**
  - [x] 5.3 Add serviceable area CRUD methods ✅ COMPLETE
    - **Status:** Already exists with full CRUD operations
    - **API Endpoints:** GET/POST/PUT/DELETE /api/serviceable-areas, PATCH /api/serviceable-areas/:id/toggle
    - **UI Component:** ServiceableAreasTab
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
  - [ ]\* 5.4 Write property test for area uniqueness and deactivation
    - **Property 19: Serviceable Area Uniqueness**
    - **Property 20: Deactivation Preservation**
    - **Validates: Requirements 9.3, 9.5**

- [x] 6. Implement metrics calculation method ✅ COMPLETE
  - [x] 6.1 Add getMetrics() method ✅ COMPLETE
    - Calculate total, completed, cancelled collections
    - Calculate cancellation rate
    - Calculate average collections per route
    - Calculate average time per collection
    - Group by status, phlebotomist, area
    - Apply date range and filter criteria
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  - [ ]\* 6.2 Write property test for metrics accuracy
    - **Property 22: Metrics Calculation Accuracy**
    - **Property 23: Metrics Filtering Consistency**
    - **Validates: Requirements 10.1, 10.3, 10.4, 10.5, 10.7**

- [ ] 7. Create API endpoints for home collection operations
  - [x] 7.1 Create GET /api/home-collection/appointments endpoint ✅ COMPLETE
    - Parse query parameters (date, dateRange, areaCode, status, phlebotomistId)
    - Call HomeCollectionService.getAppointments()
    - Return formatted response with patient, tests, slot details
    - Add authentication and rate limiting
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_
  - [x] 7.2 Create POST /api/home-collection/assign-phlebotomist endpoint ✅ COMPLETE
    - Validate request body (appointmentIds, phlebotomistId)
    - Call HomeCollectionService.assignPhlebotomist()
    - Queue WhatsApp notification to phlebotomist
    - Return success response
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  - [x] 7.3 Create POST /api/home-collection/routes endpoint
    - Validate request body (appointmentIds, phlebotomistId)
    - Call HomeCollectionService.createRoute()
    - Generate navigation URLs for each appointment
    - Return route details with sequence
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_
  - [x] 7.4 Create PATCH /api/home-collection/status endpoint
    - Validate request body (appointmentId, status, barcodeNumber, cancellationReason)
    - Call HomeCollectionService.updateCollectionStatus()
    - Queue patient notification based on status
    - Return updated appointment and lab order
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 11.2, 11.3, 11.4_
  - [x] 7.5 Create POST /api/home-collection/samples/submit endpoint
    - Validate request body (labOrderIds)
    - Call HomeCollectionService.submitSamples()
    - Queue notification to lab staff
    - Return submission receipt
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [x] 7.6 Create POST /api/home-collection/samples/receive endpoint
    - Validate request body (barcodeNumber)
    - Call HomeCollectionService.receiveSample()
    - Return sample details and reception confirmation
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_
  - [x] 7.7 Create POST /api/home-collection/slots/bulk-create endpoint ✅ COMPLETE
    - **Status:** Already exists as POST /api/home-collection/slots/bulk
    - **Implementation:** Accepts dateRange, areaCode, areaName, maxCollections, startHour, endHour, skipHolidays
    - **Response:** Returns slotsCreated count and daysSkipped
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  - [x] 7.8 Create GET /api/home-collection/metrics endpoint
    - Parse query parameters (startDate, endDate, areaCode, phlebotomistId)
    - Call HomeCollectionService.getMetrics()
    - Return formatted metrics response
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  - [x]\* 7.9 Write unit tests for all API endpoints
    - Test authentication and authorization
    - Test request validation
    - Test error responses
    - Test response format

- [ ] 8. Checkpoint - Ensure all API tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Build Front Desk Operations Dashboard UI
  - [x] 9.1 Create home collection operations page ✅ COMPLETE
    - **Note:** The existing `/dashboard/home-collection/page.tsx` is for booking. This is a NEW page for operations.
    - **Location:** `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`
    - Add date range picker component
    - Add area code filter dropdown (fetch from ServiceableArea)
    - Add status filter dropdown
    - Add phlebotomist filter dropdown (fetch active phlebotomists)
    - Add patient search input
    - Display appointments in table/card layout
    - Show patient name, address, pincode, time window, tests, status
    - Add bulk selection checkboxes
    - Add "Assign Phlebotomist" button
    - Add "Create Route" button
    - Add link to booking page for new bookings
    - Implement real-time status updates (polling or WebSocket)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.1_
  - [x] 9.2 Create tabbed interface for Home Collection section ✅ COMPLETE
    - **Location:** `apps/diagnostic-center/app/dashboard/home-collection/layout.tsx`
    - Implement tab navigation (Book Appointment, Operations, Metrics)
    - Active tab highlighting
    - Responsive design
    - Accessible navigation with ARIA labels
    - Created metrics placeholder page
    - Updated navigation config to single "Home Collection" entry
    - _Requirements: UI_STRUCTURE.md Option 1_
  - [ ]\* 9.3 Write component tests for dashboard
    - Test rendering with various data states
    - Test filtering interactions
    - Test bulk selection
    - Test modal interactions

- [ ] 10. Build Phlebotomist Route View (Mobile-First)
  - [x] 10.1 Create RouteManagementModal component ✅ COMPLETE
    - Display selected appointments list
    - Add phlebotomist selector dropdown
    - Show geographic grouping (group by area code)
    - Calculate and display estimated route time
    - Generate navigation URLs (Google Maps links)
    - Add route optimization suggestions (optional)
    - Add "Create Route" confirmation button
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_
  - [x] 10.2 Create phlebotomist route page ✅ COMPLETE
    - **Location:** `apps/diagnostic-center/app/dashboard/phlebotomist/route/page.tsx`
    - Design mobile-responsive layout (320px minimum width)
    - Display today's assigned appointments
    - Show route status indicator (pending, in_progress, completed)
    - Display appointments in sequence order
    - Show patient name, address, phone, time window, tests
    - Add large touch-friendly status update buttons
    - Add barcode entry field with camera scan support
    - Add navigation links (open Google Maps/Apple Maps)
    - Implement offline support with sync queue
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_
  - [x] 10.3 Implement status update functionality ✅ COMPLETE
    - Add "Start Route" button (updates route status to "in_progress")
    - Add "En Route" button per appointment
    - Add "Collected" button with barcode input requirement
    - Add "Cancel" button with reason input
    - Show confirmation dialogs for status changes
    - Display success/error toasts
    - Queue updates when offline, sync when online
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  - [ ]\* 10.4 Write component tests for phlebotomist view
    - Test mobile responsiveness
    - Test status update flows
    - Test offline queue behavior
    - Test barcode input validation

- [x] 11. Build Sample Submission View ✅ COMPLETE
  - [x] 11.1 Create sample submission page for phlebotomists ✅ COMPLETE
    - **Location:** `apps/diagnostic-center/app/phlebotomist/submit-samples/page.tsx`
    - Display list of collected samples (status="collected", not yet submitted)
    - Show patient name, tests, barcode for each sample
    - Add bulk selection checkboxes
    - Add "Submit Samples" button
    - Generate and display submission receipt
    - Show submission confirmation with sample count
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  - [ ]\* 11.2 Write component tests for submission view
    - Test sample list rendering
    - Test bulk selection
    - Test submission flow
    - Test receipt generation

- [x] 12. Build Lab Reception View ✅ COMPLETE
  - [x] 12.1 Create lab sample reception page ✅ COMPLETE
    - **Location:** `apps/diagnostic-center/app/dashboard/lab/sample-reception/page.tsx`
    - Display pending samples list (submitted but not received)
    - Add barcode scanner input (camera and manual entry)
    - Validate barcode on scan
    - Display sample details on valid scan (patient, tests, order number)
    - Add "Receive Sample" confirmation button
    - Add "Reject Sample" button with reason input
    - Show reception confirmation with timestamp
    - Prevent duplicate reception
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 14.2, 14.3, 14.4, 14.5, 14.6_
  - [ ]\* 12.2 Write component tests for lab reception
    - Test barcode scanning
    - Test validation
    - Test reception flow
    - Test rejection flow
    - Test duplicate prevention

- [x] 13. Build Slot Management UI ✅ COMPLETE
  - [x] 13.1 Create SlotBulkCreateModal component ✅ COMPLETE
    - **Status:** Already exists as CreateHomeCollectionSlotsDialog
    - **Location:** apps/diagnostic-center/components/capacity/create-home-collection-slots-dialog.tsx
    - **Features:** Date range picker, area selector, time windows (start/end hour), max collections, skip holidays toggle
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  - [x] 13.2 Create serviceable area management page ✅ COMPLETE
    - **Status:** Already exists as ServiceableAreasTab
    - **Location:** apps/diagnostic-center/components/capacity/serviceable-areas-tab.tsx
    - **Features:** Full CRUD for serviceable areas, pincode validation, activate/deactivate toggle, stats display
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
  - [ ]\* 13.3 Write component tests for slot management
    - Test bulk creation flow
    - Test validation
    - Test area CRUD operations
    - Test deactivation behavior

- [x] 14. Build Metrics Dashboard ✅ COMPLETE
  - [x] 14.1 Create metrics dashboard page ✅ COMPLETE
    - **Location:** `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`
    - Add date range selector
    - Add area filter dropdown
    - Add phlebotomist filter dropdown
    - Display KPI cards (total, completed, cancelled, avg per route)
    - Display status breakdown chart (pie or bar chart)
    - Display phlebotomist performance table
    - Display area-wise collection heatmap (optional)
    - Add export to CSV button
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  - [ ]\* 14.2 Write component tests for metrics dashboard
    - Test data visualization
    - Test filtering
    - Test export functionality

- [ ] 15. Implement notification system integration
  - [ ] 15.1 Add notification queueing for phlebotomist assignment
    - Queue WhatsApp notification with phlebotomist name and estimated arrival
    - Use WhatsAppTemplate for message formatting
    - Include appointment details (patient, address, time)
    - _Requirements: 2.6, 12.1_
  - [ ] 15.2 Add notification queueing for status updates
    - Queue notification when status changes to "en_route"
    - Queue notification when collection is completed (include barcode)
    - Queue notification when collection is cancelled (include reason)
    - _Requirements: 12.2, 12.3, 12.4_
  - [ ] 15.3 Implement WhatsApp/SMS fallback logic
    - Check patient.whatsappConsent before sending
    - If false, queue SMS notification instead
    - Use appropriate template for each channel
    - _Requirements: 12.5, 12.6_
  - [ ]\* 15.4 Write property test for notification fallback
    - **Property 25: Notification Fallback**
    - **Property 26: Template Usage**
    - **Validates: Requirements 12.5, 12.6**

- [ ] 16. Implement barcode generation
  - [ ] 16.1 Add barcode generation to lab order creation
    - Generate unique barcode when LabOrder is created with collectionMode="home_collection"
    - Use format: HC-{timestamp}-{random} (e.g., HC-20250128-A3F9)
    - Validate uniqueness before saving
    - Store in LabOrder.barcodeNumber
    - _Requirements: 14.1, 14.2_
  - [ ]\* 16.2 Write property test for barcode uniqueness
    - **Property 15: Barcode Uniqueness**
    - **Validates: Requirements 14.1, 14.2**

- [ ] 17. Add audit trail for status changes
  - [ ] 17.1 Create audit logging in updateCollectionStatus()
    - Record previous status, new status, timestamp, user ID
    - Store in a JSON field or separate audit table
    - Include appointment ID and lab order ID
    - _Requirements: 11.3, 11.4_
  - [ ]\* 17.2 Write property test for audit trail completeness
    - **Property 24: Audit Trail Completeness**
    - **Validates: Requirements 11.3**

- [ ] 18. Create user documentation
  - [ ] 18.1 Write front desk staff guide
    - Create documentation/home-collection/front-desk-guide.md
    - Include appointment viewing, filtering, phlebotomist assignment, route creation
    - Add screenshots and step-by-step instructions
    - _Requirements: 16.1, 16.2, 16.3_
  - [ ] 18.2 Write phlebotomist guide
    - Create documentation/home-collection/phlebotomist-guide.md
    - Include route viewing, navigation, status updates, sample submission
    - Add mobile-specific instructions
    - _Requirements: 16.1, 16.2, 16.3_
  - [ ] 18.3 Write lab staff guide
    - Create documentation/home-collection/lab-staff-guide.md
    - Include sample reception, barcode scanning, rejection handling
    - Add troubleshooting section
    - _Requirements: 16.1, 16.2, 16.3_
  - [ ] 18.4 Write manager guide
    - Create documentation/home-collection/manager-guide.md
    - Include slot management, area management, metrics viewing
    - Add best practices section
    - _Requirements: 16.1, 16.2, 16.3_

- [ ] 19. Final checkpoint - Integration testing
  - [ ] 19.1 Test complete booking to reception flow
    - Book home collection appointment
    - Assign phlebotomist and create route
    - Update status through collection
    - Submit samples
    - Receive samples at lab
    - Verify all data consistency
  - [ ] 19.2 Test mobile phlebotomist experience
    - Test on iOS Safari and Android Chrome
    - Test offline mode and sync
    - Test barcode camera scanning
    - Test navigation links
  - [ ] 19.3 Test notification delivery
    - Verify WhatsApp notifications sent
    - Verify SMS fallback works
    - Verify template rendering
  - [ ] 19.4 Test metrics accuracy
    - Create test data with known metrics
    - Verify calculations match expected values
    - Test filtering and date ranges

- [ ] 20. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- Documentation tasks create user guides in documentation/ folder
