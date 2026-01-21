# Home Collection Management - Implementation Status

## Summary

The Home Collection Management spec has been updated to reflect existing implementations discovered in the codebase. This document summarizes what's already built and what remains to be implemented.

## 🔧 Recent Fixes

### MessageQueueService Export Issue (Fixed)

**Issue:** MessageQueueService was commented out in `@healthai/services` exports, causing TypeScript errors in the assign-phlebotomist endpoint.

**Root Cause:** The service was incorrectly grouped with BullMQ-dependent code (queue-processor), but MessageQueueService itself only uses Prisma and is server-safe.

**Fix Applied:**

- Uncommented `MessageQueueService` and `ReminderService` exports in `packages/services/src/index.ts`
- Updated comment to clarify these are safe for Next.js API routes
- Kept `queue-processor` commented (uses BullMQ)
- Verified no client-side imports exist

**Status:** ✅ Resolved - TypeScript errors cleared

**Impact:**

- Phlebotomist assignment notifications can now be queued
- Messages are stored in MessageQueue table
- Actual WhatsApp sending requires future integration with provider

**Documentation:** `.kiro/specs/home-collection-management/MESSAGE_QUEUE_SERVICE_EXPORT_ISSUE.md`

---

## ✅ Already Implemented (No Work Needed)

### 1. Serviceable Area Management (Requirement 9)

**Status:** Fully operational in production

**Location:** Settings > Capacity Management > Serviceable Areas tab

**Components:**

- `apps/diagnostic-center/components/capacity/serviceable-areas-tab.tsx`

**API Endpoints:**

- `GET /api/serviceable-areas` - List all areas
- `POST /api/serviceable-areas` - Create new area
- `PUT /api/serviceable-areas/:id` - Update area
- `DELETE /api/serviceable-areas/:id` - Delete area
- `PATCH /api/serviceable-areas/:id/toggle` - Activate/deactivate

**Features:**

- ✅ Add/Edit/Delete serviceable areas
- ✅ Pincode, area name, city, state, fee management
- ✅ Activate/deactivate toggle
- ✅ Pincode uniqueness validation
- ✅ Stats display (total, active, inactive)
- ✅ Preservation of existing appointments on deactivation

**Tasks Completed:**

- Task 5.3: Add serviceable area CRUD methods
- Task 13.2: Create serviceable area management page

---

### 2. Home Collection Slot Bulk Creation (Requirement 8)

**Status:** Fully operational in production

**Location:** Settings > Capacity Management > Home Collection tab

**Components:**

- `apps/diagnostic-center/components/capacity/create-home-collection-slots-dialog.tsx` (creation dialog)
- `apps/diagnostic-center/components/capacity/home-collection-tab.tsx` (view/list)

**API Endpoints:**

- `POST /api/home-collection/slots/bulk` - Bulk create slots
- `GET /api/home-collection/slots` - List slots with filters

**Features:**

- ✅ Date range selection (start and end date)
- ✅ Serviceable area selector (fetches active areas)
- ✅ Time window configuration (start/end hour, generates 2-hour windows)
- ✅ Max collections per slot input
- ✅ Skip holidays toggle
- ✅ Slot uniqueness validation
- ✅ Creation summary with success/error reporting
- ✅ View existing slots with date and area filters
- ✅ Capacity display (booked/max with percentage)
- ✅ Status badges (Available, Full, Inactive)

**Tasks Completed:**

- Task 5.1: Add bulkCreateSlots() method
- Task 7.7: Create POST /api/home-collection/slots/bulk-create endpoint
- Task 13.1: Create SlotBulkCreateModal component

---

### 3. Existing Service Methods

**Service:** `packages/services/src/diagnostic/home-collection-service.ts`

**Methods Already Implemented:**

- ✅ `getAvailableSlots(tenantId, pincode, date)` - Get available slots for booking
- ✅ `checkAvailability(tenantId, pincode, date)` - Check if home collection available
- ✅ `bookSlot(tenantId, slotId)` - Book a slot (increment bookedCount)
- ✅ `releaseSlot(tenantId, slotId)` - Release a slot (decrement bookedCount)
- ✅ `createSlots(tenantId, input[])` - Create multiple slots with uniqueness validation
- ✅ `findById(tenantId, slotId)` - Get slot by ID
- ✅ `findSlots(tenantId, filters)` - Find slots with date/area filters

---

### 4. Home Collection Booking Flow (Integrated with Dashboard)

**Status:** Fully operational in production

**Location:** Dashboard > Book Appointment button (modal)

**Components:**

- `apps/diagnostic-center/components/front-desk/appointment-modal.tsx` (main booking modal)
- `apps/diagnostic-center/components/front-desk/booking-type-selector.tsx` (booking type selection)
- `apps/diagnostic-center/components/front-desk/address-confirmation.tsx` (address entry/confirmation)
- `apps/diagnostic-center/components/front-desk/home-slot-selection.tsx` (slot selection with calendar)

**API Endpoints:**

- `POST /api/appointments` - Create appointment (handles all booking types)
- `POST /api/home-collection/check-availability` - Check slot availability

**Features:**

- ✅ 5-step booking flow (Type → Patient → Tests → Address → Slot → Success)
- ✅ Address confirmation with patient data pre-fill
- ✅ Address preservation when navigating back
- ✅ Calendar date selection with proper focus handling
- ✅ Slot availability display with time windows
- ✅ Date normalization for slot queries (start/end of day)
- ✅ Success screen with appointment details
- ✅ Dynamic progress indicator (5 steps for home collection, 4 for others)
- ✅ Appointment type selection (scheduled/emergency/follow-up)
- ✅ Integration with existing appointment system

**Recent Fixes:**

- Fixed slot fetching with date normalization (removed time component)
- Fixed address preservation when navigating back
- Fixed calendar date selection (modal focus handling)
- Fixed success screen display for home collection (step 5)
- Fixed progress indicator to show correct number of steps

**Documentation:**

- `.kiro/specs/home-collection-management/BOOKING_FLOW_ANALYSIS.md`
- `.kiro/specs/home-collection-management/STANDALONE_FLOW_REMOVAL.md`
- `.kiro/specs/home-collection-management/TASK_5_COMPLETION.md`

---

## 🚧 Remaining Work (To Be Implemented)

The following features are **NOT yet implemented** and need to be built:

### Core Operational Workflows

#### 1. Appointment Viewing Dashboard (Requirement 1)

**Note:** The existing `/dashboard/home-collection/page.tsx` is for **booking** home collections. We need a separate **operations dashboard** for viewing and managing scheduled appointments.

**New Page:** `/dashboard/home-collection/operations/page.tsx`

Features needed:

- View all scheduled home collection appointments
- Filter by date range, area, status, phlebotomist
- Search by patient name/phone
- Real-time status updates

#### 2. Phlebotomist Assignment (Requirement 2)

- Assign phlebotomists to appointments
- Bulk assignment support
- WhatsApp notifications to phlebotomists

#### 3. Route Planning (Requirement 3)

- Create routes from appointments
- Group by area and time window
- Generate navigation links
- Route optimization suggestions

#### 4. Phlebotomist Mobile Interface (Requirements 4, 13)

- Mobile-responsive route view
- Status update buttons (en_route, collected, cancelled)
- Barcode entry with camera scanning
- Navigation integration
- Offline support with sync queue

#### 5. Collection Status Tracking (Requirement 5)

- Update appointment status through collection lifecycle
- Record timestamps (collected at, submitted at, received at)
- Barcode requirement for completion
- Auto-complete routes when all appointments done

#### 6. Sample Submission (Requirement 6)

- Phlebotomist submits collected samples
- Bulk submission support
- Generate submission receipt
- Notify lab staff

#### 7. Lab Sample Reception (Requirement 7)

- Barcode scanning interface
- Sample verification
- Reception confirmation
- Rejection handling with reasons
- Duplicate prevention

#### 8. Metrics Dashboard (Requirement 10)

- Collection efficiency metrics
- Status breakdown
- Phlebotomist performance
- Cancellation rates
- Area-wise analysis

#### 9. Patient Notifications (Requirement 12)

- WhatsApp/SMS notifications for:
  - Phlebotomist assignment
  - En route status
  - Collection completion
  - Cancellation
- Template-based messaging
- WhatsApp/SMS fallback

#### 10. Barcode Generation (Requirement 14)

- Auto-generate unique barcodes for lab orders
- Format: HC-{timestamp}-{random}
- Uniqueness validation

#### 11. Audit Trail (Requirement 11)

- Record all status changes
- Track user who made changes
- Timestamp all transitions
- Status history view

#### 12. Documentation (Requirement 16)

- Front desk staff guide
- Phlebotomist guide
- Lab staff guide
- Manager guide

---

## Task Summary

### Total Tasks: 60+

- **Completed:** 3 tasks (5.1, 5.3, 7.7, 13.1, 13.2)
- **Remaining:** 57+ tasks

### Task Breakdown by Category:

1. **Service Layer Extensions:** 15 tasks (including property tests)
2. **API Endpoints:** 8 tasks
3. **Front Desk UI:** 3 tasks
4. **Phlebotomist UI:** 3 tasks
5. **Lab Reception UI:** 2 tasks
6. **Metrics Dashboard:** 2 tasks
7. **Notifications:** 4 tasks
8. **Barcode System:** 2 tasks
9. **Audit Trail:** 2 tasks
10. **Documentation:** 4 tasks
11. **Testing & Integration:** 12+ tasks

---

## Next Steps

### Recommended Implementation Order:

1. **Phase 1: Core Service Layer** (Tasks 1-3)
   - Extend HomeCollectionService with appointment, route, and status methods
   - Write property tests for core logic
   - Estimated: 3-5 days

2. **Phase 2: API Layer** (Task 7)
   - Create all API endpoints
   - Add authentication and validation
   - Estimated: 2-3 days

3. **Phase 3: Front Desk Dashboard** (Tasks 9-10)
   - Build appointment viewing and management UI
   - Implement route planning interface
   - Estimated: 3-4 days

4. **Phase 4: Phlebotomist Mobile Interface** (Tasks 10-11)
   - Build mobile-responsive route view
   - Implement status updates and barcode entry
   - Add offline support
   - Estimated: 4-5 days

5. **Phase 5: Lab Reception** (Task 12)
   - Build barcode scanning interface
   - Implement sample reception workflow
   - Estimated: 2-3 days

6. **Phase 6: Metrics & Notifications** (Tasks 14-15)
   - Build metrics dashboard
   - Implement notification system
   - Estimated: 3-4 days

7. **Phase 7: Documentation & Testing** (Tasks 16-20)
   - Write user guides
   - Integration testing
   - Final validation
   - Estimated: 2-3 days

**Total Estimated Time:** 19-27 days (4-5 weeks)

---

## Files Updated

The following spec files have been updated to reflect existing implementations:

1. **requirements.md**
   - Marked Requirements 8 and 9 as "✅ ALREADY IMPLEMENTED"
   - Added implementation details and component locations

2. **design.md**
   - Added "✅ Already Implemented Components" section
   - Updated component descriptions to reference existing implementations
   - Marked SlotBulkCreateModal, ServiceableAreasManagement, and HomeCollectionSlotsView as implemented

3. **tasks.md**
   - Added "✅ Already Implemented Features" section at the top
   - Marked tasks 5.1, 5.3, 7.7, 13.1, and 13.2 as complete
   - Added implementation status notes with component locations

---

## How to Use This Spec

### For Implementation:

1. Start with Task 1 (Extend HomeCollectionService)
2. Follow the task order sequentially
3. Skip tasks marked with `[x]` (already implemented)
4. Optional tasks marked with `*` can be skipped for MVP

### For Testing:

1. Property tests validate universal correctness properties
2. Unit tests validate specific examples and edge cases
3. Integration tests validate end-to-end workflows

### For Documentation:

- All user guides go in `documentation/home-collection/` folder
- NOT in `.kiro/specs/` folder

---

## Questions or Issues?

If you have questions about:

- **Existing implementations:** Review the component files listed above
- **Remaining work:** Refer to the tasks.md file
- **Requirements:** See requirements.md for detailed acceptance criteria
- **Design decisions:** See design.md for technical specifications
