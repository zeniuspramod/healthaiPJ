# Design Document: Home Collection Management System

## Overview

This design document specifies the technical implementation for a comprehensive Home Collection Management System. The system extends existing infrastructure to provide complete operational workflows for scheduling, route planning, sample collection tracking, and lab submission.

**Design Philosophy:**

- **Reuse First:** Leverage all existing models, services, and UI components
- **Zero Technical Debt:** No new database models, extend existing schema fields
- **Service Layer Pattern:** Follow ADR-001 for all business logic
- **Mobile-First:** Phlebotomist interface optimized for field use
- **Real-Time Updates:** Status changes reflected immediately across all interfaces

**India-Specific Design Considerations:**

- **Pincode-Based Geography:** 6-digit Indian postal codes for area identification
- **WhatsApp-First Notifications:** Primary communication channel (90%+ penetration)
- **Google Maps Integration:** Navigation links for phlebotomists
- **Mobile-Optimized:** Android-first design (85%+ market share)
- **Offline Capability:** Works with intermittent 3G/4G connectivity
- **Rupee Currency:** All fees in ₹ (Indian Rupees)
- **Bilingual Support:** English and Hindi (extensible to regional languages)
- **Date Format:** DD/MM/YYYY (Indian standard)

**Extensibility:**
The system is designed with India as the primary market but uses:

- Configurable address formats (can support international addresses)
- Configurable postal code validation (can support ZIP, postal codes, etc.)
- Configurable currency display (stored as numeric)
- Configurable notification channels (WhatsApp, SMS, email)
- Configurable date/time formats (locale-based)
- Configurable navigation providers (Google Maps, Apple Maps, etc.)

**Existing Infrastructure to Extend:**

- **Models:** HomeCollectionSlot, ServiceableArea, Appointment, LabOrder, User, SampleTracking
- **Service:** HomeCollectionService (add new methods, don't replace)
- **UI Components:** Reuse home-slot-selection.tsx, address-confirmation.tsx patterns
- **API Pattern:** Follow /api/home-collection/check-availability structure

## ✅ Already Implemented Components

The following components are **already fully implemented** and operational in the system:

### 1. Serviceable Area Management (Requirement 9)

**Component:** `apps/diagnostic-center/components/capacity/serviceable-areas-tab.tsx`
**API Endpoints:**

- GET `/api/serviceable-areas` - List all areas
- POST `/api/serviceable-areas` - Create new area
- PUT `/api/serviceable-areas/:id` - Update area
- DELETE `/api/serviceable-areas/:id` - Delete area
- PATCH `/api/serviceable-areas/:id/toggle` - Activate/deactivate area

**Features:**

- Full CRUD operations for serviceable areas
- Pincode, area name, city, state, home collection fee management
- Activate/deactivate toggle with preservation of existing appointments
- Pincode uniqueness validation
- Stats display (total, active, inactive areas)
- Search and filtering

### 2. Home Collection Slot Bulk Creation (Requirement 8)

**Component:** `apps/diagnostic-center/components/capacity/create-home-collection-slots-dialog.tsx`
**View Component:** `apps/diagnostic-center/components/capacity/home-collection-tab.tsx`
**API Endpoint:** POST `/api/home-collection/slots/bulk`

**Features:**

- Date range selection (start and end date)
- Serviceable area selector (fetches active areas)
- Time window configuration (start hour, end hour - generates 2-hour windows)
- Max collections per slot input
- Skip holidays toggle
- Slot preview and validation
- Creation summary with success/error reporting
- View existing slots with date and area filters
- Capacity display (booked/max with percentage)
- Status badges (Available, Full, Inactive)

### 3. Existing Service Methods

**Service:** `packages/services/src/diagnostic/home-collection-service.ts`

**Methods:**

- `getAvailableSlots(tenantId, pincode, date)` - Get available slots for booking
- `checkAvailability(tenantId, pincode, date)` - Check if home collection available
- `bookSlot(tenantId, slotId)` - Book a slot (increment bookedCount)
- `releaseSlot(tenantId, slotId)` - Release a slot (decrement bookedCount)
- `createSlots(tenantId, input[])` - Create multiple slots with uniqueness validation
- `findById(tenantId, slotId)` - Get slot by ID
- `findSlots(tenantId, filters)` - Find slots with date/area filters

### 4. Existing Booking Interface

**Component:** `apps/diagnostic-center/app/dashboard/home-collection/page.tsx`
**Purpose:** Patient-facing booking workflow

**Features:**

- Pincode availability check
- Date selection
- Time slot selection with availability display
- Address entry (full address + landmark)
- Patient phone number collection
- Booking confirmation
- 3-step wizard interface

**Note:** This is the **booking interface** for creating new home collection appointments. The spec focuses on building the **operations interface** for managing and tracking scheduled appointments.

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Layer                           │
├─────────────────────────────────────────────────────────────┤
│  Front Desk Dashboard  │  Phlebotomist App  │  Lab Reception │
│  - Appointment List    │  - Route View      │  - Sample Scan │
│  - Route Management    │  - Status Update   │  - Reception   │
│  - Slot Creation       │  - Navigation      │  - Verification│
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API Layer (Next.js)                     │
├─────────────────────────────────────────────────────────────┤
│  /api/home-collection/appointments                           │
│  /api/home-collection/routes                                 │
│  /api/home-collection/status                                 │
│  /api/home-collection/samples                                │
│  /api/home-collection/slots/bulk-create                      │
│  /api/home-collection/metrics                                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                              │
├─────────────────────────────────────────────────────────────┤
│  HomeCollectionService (Extended)                            │
│  - getAppointments()                                         │
│  - assignPhlebotomist()                                      │
│  - createRoute()                                             │
│  - updateStatus()                                            │
│  - submitSamples()                                           │
│  - receiveSamples()                                          │
│  - bulkCreateSlots()                                         │
│  - getMetrics()                                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Database Layer (Prisma)                    │
├─────────────────────────────────────────────────────────────┤
│  Existing Models (NO NEW MODELS):                           │
│  - HomeCollectionSlot (routeId, phlebotomistId, routeStatus)│
│  - Appointment (homeCollectionSlotId, collectionAddress)    │
│  - LabOrder (phlebotomistId, routeId, barcodeNumber)       │
│  - SampleTracking (collectedAt, receivedAt, status)        │
│  - User (role: phlebotomist)                                │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

**Appointment Booking Flow:**

1. Front desk selects home collection → Address confirmation → Slot selection
2. System creates Appointment with homeCollectionSlotId
3. System creates LabOrder with collectionMode="home_collection"
4. System increments HomeCollectionSlot.bookedCount

**Route Planning Flow:**

1. Front desk views unassigned appointments for date/area
2. System groups by areaCode and timeWindow
3. Front desk assigns phlebotomist → System updates routeId, phlebotomistId
4. System sends WhatsApp notification to phlebotomist

**Collection Flow:**

1. Phlebotomist views assigned route → Updates status to "in_progress"
2. At each location → Updates appointment status to "collected"
3. System records sampleCollectedAt timestamp
4. Phlebotomist enters barcode → System updates LabOrder.barcodeNumber

**Sample Submission Flow:**

1. Phlebotomist returns → Views collected samples
2. Bulk submits samples → System updates LabOrder.status to "collected"
3. Lab staff scans barcode → System validates and updates SampleTracking
4. System updates LabOrder.sampleReceivedAt

## Components and Interfaces

### Service Layer Extensions

**HomeCollectionService (Extended)**

Location: `packages/services/src/diagnostic/home-collection-service.ts`

```typescript
// NEW METHODS TO ADD (keep all existing methods)

/**
 * Get home collection appointments with filters
 */
static async getAppointments(
    tenantId: string,
    filters: {
        date?: Date
        dateRange?: { start: Date; end: Date }
        areaCode?: string
        status?: string
        phlebotomistId?: string
        routeId?: string
    }
): Promise<AppointmentWithDetails[]>

/**
 * Assign phlebotomist to appointments
 */
static async assignPhlebotomist(
    tenantId: string,
    appointmentIds: string[],
    phlebotomistId: string
): Promise<void>

/**
 * Create a route from appointments
 */
static async createRoute(
    tenantId: string,
    appointmentIds: string[],
    phlebotomistId: string
): Promise<{ routeId: string; appointments: Appointment[] }>

/**
 * Update collection status
 */
static async updateCollectionStatus(
    tenantId: string,
    appointmentId: string,
    status: string,
    metadata?: {
        barcodeNumber?: string
        collectedAt?: Date
        cancellationReason?: string
    }
): Promise<Appointment>

/**
 * Submit samples to lab
 */
static async submitSamples(
    tenantId: string,
    labOrderIds: string[],
    submittedBy: string
): Promise<{ submissionId: string; count: number }>

/**
 * Receive samples at lab
 */
static async receiveSample(
    tenantId: string,
    barcodeNumber: string,
    receivedBy: string
): Promise<SampleTracking>

/**
 * Get collection metrics
 */
static async getMetrics(
    tenantId: string,
    filters: {
        dateRange: { start: Date; end: Date }
        areaCode?: string
        phlebotomistId?: string
    }
): Promise<CollectionMetrics>
```

### API Endpoints

**1. GET /api/home-collection/appointments**

Query Parameters:

- `date`: ISO date string (optional)
- `startDate`, `endDate`: Date range (optional)
- `areaCode`: Pincode filter (optional)
- `status`: Status filter (optional)
- `phlebotomistId`: Phlebotomist filter (optional)
- `routeId`: Route filter (optional)

Response:

```typescript
{
  appointments: Array<{
    id: string;
    appointmentNumber: string;
    appointmentDate: string;
    appointmentTime: string;
    patient: {
      id: string;
      firstName: string;
      lastName: string;
      phone: string;
    };
    collectionAddress: string;
    collectionPincode: string;
    collectionLandmark?: string;
    timeWindow: string;
    areaName: string;
    tests: Array<{ name: string }>;
    status: string;
    phlebotomist?: {
      id: string;
      firstName: string;
      lastName: string;
    };
    routeId?: string;
    labOrder: {
      id: string;
      orderNumber: string;
      barcodeNumber?: string;
    };
  }>;
}
```

**2. POST /api/home-collection/assign-phlebotomist**

Request Body:

```typescript
{
  appointmentIds: string[]
  phlebotomistId: string
}
```

Response:

```typescript
{
  success: boolean;
  message: string;
  updatedCount: number;
}
```

**3. POST /api/home-collection/routes**

Request Body:

```typescript
{
  appointmentIds: string[]
  phlebotomistId: string
}
```

Response:

```typescript
{
  routeId: string;
  appointments: Array<{
    id: string;
    sequenceNumber: number;
    estimatedArrival: string;
    navigationUrl: string;
  }>;
}
```

**4. PATCH /api/home-collection/status**

Request Body:

```typescript
{
  appointmentId: string
  status: 'scheduled' | 'en_route' | 'collected' | 'cancelled'
  barcodeNumber?: string
  cancellationReason?: string
}
```

Response:

```typescript
{
  success: boolean
  appointment: Appointment
  labOrder?: LabOrder
}
```

**5. POST /api/home-collection/samples/submit**

Request Body:

```typescript
{
  labOrderIds: string[]
}
```

Response:

```typescript
{
  submissionId: string;
  count: number;
  samples: Array<{
    orderNumber: string;
    barcodeNumber: string;
    patientName: string;
  }>;
}
```

**6. POST /api/home-collection/samples/receive**

Request Body:

```typescript
{
  barcodeNumber: string;
}
```

Response:

```typescript
{
  success: boolean
  sample: {
    barcodeNumber: string
    orderNumber: string
    patientName: string
    tests: string[]
    receivedAt: string
  }
}
```

**7. POST /api/home-collection/slots/bulk-create**

Request Body:

```typescript
{
  dateRange: { start: string; end: string }
  areaCodes: string[]
  timeWindows: string[]
  maxCollections: number
}
```

Response:

```typescript
{
  created: number;
  slots: Array<{
    date: string;
    areaCode: string;
    timeWindow: string;
  }>;
}
```

**8. GET /api/home-collection/metrics**

Query Parameters:

- `startDate`, `endDate`: Date range (required)
- `areaCode`: Area filter (optional)
- `phlebotomistId`: Phlebotomist filter (optional)

Response:

```typescript
{
  totalCollections: number;
  completedCollections: number;
  cancelledCollections: number;
  cancellationRate: number;
  averageCollectionsPerRoute: number;
  averageTimePerCollection: number;
  phlebotomistPerformance: Array<{
    phlebotomistId: string;
    name: string;
    collectionsCompleted: number;
    averageTime: number;
  }>;
  statusBreakdown: {
    scheduled: number;
    en_route: number;
    collected: number;
    cancelled: number;
  }
}
```

### UI Components

**1. HomeCollectionOperationsDashboard**

Location: `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx` (new)

**Note:** The existing `/dashboard/home-collection/page.tsx` is the **patient-facing booking interface**. This new operations dashboard is for **managing and tracking** scheduled home collections.

Features:

- Date range picker
- Area code filter dropdown
- Status filter (scheduled, en_route, collected, cancelled)
- Phlebotomist filter dropdown
- Appointment list with patient details, address, tests
- Bulk actions: Assign phlebotomist, Create route
- Real-time status updates
- Link to booking page for new bookings

**2. RouteManagementModal**

Location: `apps/diagnostic-center/components/home-collection/route-management-modal.tsx` (new)

Features:

- Selected appointments list
- Phlebotomist selector
- Geographic grouping visualization
- Estimated route time calculation
- Navigation link generation
- Route optimization suggestions

**3. PhlebotomistRouteView**

Location: `apps/diagnostic-center/app/phlebotomist/route/page.tsx` (new)

**India-Specific Implementation:**

- **Mobile-First:** Optimized for Android devices (320px-414px width)
- **Offline Support:** LocalStorage for queuing updates when offline
- **Google Maps:** Navigation links format: `https://www.google.com/maps/dir/?api=1&destination={address}`
- **Language:** Support English and Hindi UI (use i18n library)
- **Data Efficiency:** Minimize API calls, cache data locally
- **Touch Targets:** Minimum 44x44px buttons for easy tapping while traveling

Features:

- Mobile-responsive design (320px minimum width)
- Today's assigned appointments
- Route status indicator (pending, in_progress, completed)
- Per-appointment status update buttons
- Barcode entry field with camera scan support
- Google Maps navigation links
- Offline support with sync queue
- Hindi/English language toggle

**4. SampleSubmissionView**

Location: `apps/diagnostic-center/app/phlebotomist/submit-samples/page.tsx` (new)

Features:

- List of collected samples
- Bulk selection checkboxes
- Sample details (patient, tests, barcode)
- Submit button
- Submission receipt generation

**5. LabReceptionView**

Location: `apps/diagnostic-center/app/lab/sample-reception/page.tsx` (new)

Features:

- Barcode scanner input
- Pending samples list
- Sample verification display
- Rejection reason entry
- Reception confirmation
- Real-time updates

**6. SlotBulkCreateModal** ✅ ALREADY IMPLEMENTED

Location: `apps/diagnostic-center/components/capacity/create-home-collection-slots-dialog.tsx` (existing)

Features (already implemented):

- Date range picker (start and end date)
- Serviceable area selector (fetches from ServiceableArea)
- Time window configuration (start hour, end hour - generates 2-hour windows)
- Max collections input per slot
- Skip holidays toggle
- Validation and error handling
- Creation summary display

**7. ServiceableAreasManagement** ✅ ALREADY IMPLEMENTED

Location: `apps/diagnostic-center/components/capacity/serviceable-areas-tab.tsx` (existing)

Features (already implemented):

- Display all serviceable areas with pincode, area name, city, state, fee
- Add/Edit area dialog with form validation
- Activate/Deactivate toggle per area
- Delete area functionality
- Stats cards (total, active, inactive areas)
- Pincode uniqueness validation

**8. HomeCollectionSlotsView** ✅ ALREADY IMPLEMENTED

Location: `apps/diagnostic-center/components/capacity/home-collection-tab.tsx` (existing)

Features (already implemented):

- View existing slots with date filter
- Area filter dropdown
- Slot capacity display (booked/max with percentage)
- Status badges (Available, Full, Inactive)
- Integration with CreateHomeCollectionSlotsDialog

**9. MetricsDashboard**

Location: `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx` (new)

Features:

- Date range selector
- KPI cards (total, completed, cancelled, avg per route)
- Status breakdown chart
- Phlebotomist performance table
- Area-wise collection heatmap
- Export to CSV

## Data Models

**No New Models Required** - All requirements satisfied using existing schema fields.

### User Model & Role-Based Access

The system uses the existing **User** model with role-based filtering to identify phlebotomists:

**User Model (Existing):**

```prisma
model User {
  id       String @id @default(cuid())
  tenantId String

  // Authentication
  email String @unique

  // Personal
  firstName String
  lastName  String
  phone     String
  avatar    String?

  // Role & Status
  role     String  // "admin", "doctor", "radiologist", "technician", "phlebotomist", "receptionist"
  isActive Boolean @default(true)

  // Professional Details
  staffType      String?
  specialty      String?
  qualification  String?
  registrationNo String?

  // Relations
  schedules     UserSchedule[]
  assignedSlots AppointmentSlot[]
  sessions      UserSession[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Role Values:**

- `"admin"` - System administrators
- `"doctor"` - Medical doctors
- `"radiologist"` - Radiology specialists
- `"technician"` - Lab technicians
- `"phlebotomist"` - Sample collection staff (used for home collection)
- `"receptionist"` - Front desk staff

**Phlebotomist Identification:**

```typescript
// Filter users with role="phlebotomist"
const phlebotomists = await db.user.findMany({
  where: {
    tenantId,
    role: "phlebotomist",
    isActive: true,
  },
});
```

**Note:** The system does NOT create a separate "Phlebotomist" model. It uses the existing User model with role-based filtering. This follows the zero-technical-debt principle of reusing existing infrastructure.

### Existing Models Usage

**HomeCollectionSlot** (existing fields used):

- `routeId`: Links appointments to a route
- `phlebotomistId`: Assigned phlebotomist
- `routeStatus`: "pending" | "planned" | "in_progress" | "completed"
- `estimatedStartTime`: Route start time
- `estimatedEndTime`: Route end time (calculated)

**Appointment** (existing fields used):

- `homeCollectionSlotId`: Links to slot
- `collectionAddress`: Full address string
- `collectionPincode`: For filtering and routing
- `collectionLandmark`: Additional location info
- `status`: "scheduled" | "confirmed" | "in_progress" | "completed" | "cancelled"
- `appointmentDate`: Collection date
- `appointmentTime`: Time window

**LabOrder** (existing fields used):

- `phlebotomistId`: Assigned collector
- `routeId`: Route assignment
- `collectionDate`: Scheduled date
- `barcodeNumber`: Sample identifier
- `sampleCollectedAt`: Actual collection timestamp
- `sampleReceivedAt`: Lab reception timestamp
- `status`: "pending" | "collected" | "processing" | "completed"

**SampleTracking** (existing fields used):

- `barcodeNumber`: Sample identifier
- `collectedAt`: Collection timestamp
- `collectedBy`: Phlebotomist ID
- `receivedAt`: Lab reception timestamp
- `receivedBy`: Lab staff ID
- `status`: "collected" | "received" | "rejected" | "processed"
- `rejectionReason`: If rejected

**User** (existing fields used):

- `role`: String field with possible values: "admin", "doctor", "radiologist", "technician", "phlebotomist", "receptionist"
  - Filter for phlebotomists: `WHERE role = "phlebotomist"`
- `isActive`: Boolean - Only show active phlebotomists
- `firstName`, `lastName`: For display in UI
- `phone`: For contact information
- `email`: For notifications (optional)

**Phlebotomist Query Example:**

```typescript
// Get all active phlebotomists
db.user.findMany({
  where: {
    tenantId,
    role: "phlebotomist",
    isActive: true,
  },
  select: {
    id: true,
    firstName: true,
    lastName: true,
    phone: true,
    email: true,
  },
  orderBy: {
    firstName: "asc",
  },
});
```

### Status Transitions

**Appointment Status Flow:**

```
scheduled → confirmed → in_progress → completed
                              ↓
                         cancelled
```

**LabOrder Status Flow:**

```
pending → collected → processing → completed
```

**SampleTracking Status Flow:**

```
collected → received → processed
              ↓
          rejected
```

**Route Status Flow:**

```
pending → planned → in_progress → completed
```

### Database Queries

**Get Active Phlebotomists:**

```typescript
db.user.findMany({
  where: {
    tenantId,
    role: "phlebotomist",
    isActive: true,
  },
  select: {
    id: true,
    firstName: true,
    lastName: true,
    phone: true,
    email: true,
  },
  orderBy: {
    firstName: "asc",
  },
});
```

**Get Appointments for Dashboard:**

```typescript
db.appointment.findMany({
  where: {
    tenantId,
    bookingType: "home_collection",
    appointmentDate: { gte: startDate, lte: endDate },
    collectionPincode: areaCode, // optional
    status: statusFilter, // optional
  },
  include: {
    patient: { select: { firstName: true, lastName: true, phone: true } },
    homeCollectionSlot: true,
  },
  orderBy: [{ appointmentDate: "asc" }, { appointmentTime: "asc" }],
});
```

**Get Phlebotomist Route:**

```typescript
db.appointment.findMany({
  where: {
    tenantId,
    appointmentDate: today,
    homeCollectionSlot: {
      phlebotomistId: userId,
    },
  },
  include: {
    patient: true,
    homeCollectionSlot: true,
  },
  orderBy: { appointmentTime: "asc" },
});
```

**Get Pending Samples for Reception:**

```typescript
db.labOrder.findMany({
  where: {
    tenantId,
    collectionMode: "home_collection",
    status: "collected",
    sampleReceivedAt: null,
  },
  include: {
    patient: { select: { firstName: true, lastName: true } },
    items: { include: { test: { select: { name: true } } } },
  },
  orderBy: { sampleCollectedAt: "desc" },
});
```

## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Appointment Filtering Consistency

_For any_ set of home collection appointments and any filter criteria (date range, area code, status, phlebotomist ID, patient search), the filtered results should contain only appointments that match ALL specified criteria, and should contain ALL appointments that match the criteria.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

### Property 2: Response Data Completeness

_For any_ appointment retrieved by the system, the response should include all required fields: patient name, address, pincode, time window, tests ordered, and current status.

**Validates: Requirements 1.2, 4.2**

### Property 3: Assignment Propagation

_For any_ appointment assigned to a phlebotomist, the phlebotomist ID should be consistently updated across all related entities: the Appointment record, the associated LabOrder record, and the HomeCollectionSlot record.

**Validates: Requirements 2.3, 2.4**

### Property 4: Phlebotomist Filtering

_For any_ request to list available phlebotomists, the system should return only users where role="phlebotomist" AND isActive=true.

**Validates: Requirements 2.2**

### Property 5: Phlebotomist Reassignment

_For any_ appointment with an existing phlebotomist assignment, reassigning to a different phlebotomist should successfully update the phlebotomist ID to the new value.

**Validates: Requirements 2.5**

### Property 6: Route Grouping Consistency

_For any_ route created from appointments, all appointments in that route should share the same area code and time window.

**Validates: Requirements 3.1**

### Property 7: Route ID Uniqueness and Consistency

_For any_ route created, all appointments in the route should have the same routeId, and that routeId should be unique across all routes.

**Validates: Requirements 3.2**

### Property 8: Valid State Transitions

_For any_ appointment or lab order, status transitions should follow valid state machine rules:

- Appointment: scheduled → confirmed → in_progress → completed (or cancelled from any state)
- LabOrder: pending → collected → processing → completed
- Route: pending → planned → in_progress → completed

Invalid transitions (e.g., completed → scheduled) should be rejected.

**Validates: Requirements 5.1, 5.2, 5.3, 5.6, 6.3, 7.4**

### Property 9: Barcode Requirement for Collection

_For any_ attempt to mark an appointment as "collected", the operation should fail if no barcode number is provided.

**Validates: Requirements 5.4**

### Property 10: Timestamp Recording

_For any_ state transition that represents a physical action (collection, submission, reception), the system should record a timestamp for that action.

**Validates: Requirements 5.5, 6.4, 7.5**

### Property 11: Route Auto-Completion

_For any_ route where all appointments are in a terminal state (collected or cancelled), the route status should automatically transition to "completed".

**Validates: Requirements 5.7**

### Property 12: Pending Sample Filtering

_For any_ query for pending samples, the results should include only samples where status="collected" AND sampleReceivedAt is null.

**Validates: Requirements 6.1, 7.1**

### Property 13: Bulk Operation Atomicity

_For any_ bulk operation (sample submission, slot creation), either all items should succeed, or partial success should be clearly reported with specific error details for failed items.

**Validates: Requirements 6.2, 8.6**

### Property 14: Barcode Validation

_For any_ barcode scanned at lab reception, the system should validate it exists in the database and is associated with a submitted sample. Invalid barcodes should be rejected with an error message.

**Validates: Requirements 7.3, 14.3, 14.5**

### Property 15: Barcode Uniqueness

_For any_ lab order created for home collection, the generated barcode number should be unique across all lab orders in the system.

**Validates: Requirements 14.1, 14.2**

### Property 16: Barcode Idempotence

_For any_ barcode scanned multiple times, only the first scan should create a reception record. Subsequent scans should be rejected to prevent duplicate reception.

**Validates: Requirements 14.6**

### Property 17: Slot Uniqueness Validation

_For any_ attempt to create a home collection slot, the system should reject creation if a slot already exists for the same tenantId, areaCode, date, and timeWindow combination.

**Validates: Requirements 8.3**

### Property 18: Slot Initialization

_For any_ newly created home collection slot, the bookedCount should be initialized to zero.

**Validates: Requirements 8.4**

### Property 19: Serviceable Area Uniqueness

_For any_ attempt to add a serviceable area, the system should reject creation if a serviceable area already exists for the same tenantId and pincode combination.

**Validates: Requirements 9.3**

### Property 20: Deactivation Preservation

_For any_ serviceable area that is deactivated, existing appointments for that area should remain unchanged and accessible, while new booking attempts for that area should be rejected.

**Validates: Requirements 9.5**

### Property 21: Active Area Availability

_For any_ availability check for a pincode, the system should return available slots only if a serviceable area exists for that pincode with isActive=true.

**Validates: Requirements 9.6**

### Property 22: Metrics Calculation Accuracy

_For any_ date range and filter criteria, the calculated metrics should accurately reflect the underlying data:

- Total collections = count of all appointments in range
- Cancellation rate = (cancelled appointments / total appointments) \* 100
- Average collections per route = total collections / number of routes
- Average time per collection = sum of (receivedAt - collectedAt) / number of collections

**Validates: Requirements 10.1, 10.3, 10.4, 10.5**

### Property 23: Metrics Filtering Consistency

_For any_ metrics query with filters (date range, area, phlebotomist), the calculated metrics should include only data matching the specified filters.

**Validates: Requirements 10.7**

### Property 24: Audit Trail Completeness

_For any_ status change on an appointment or lab order, an audit record should be created containing the previous status, new status, timestamp, and user who made the change.

**Validates: Requirements 11.3**

### Property 25: Notification Fallback

_For any_ patient notification, if the patient has whatsappConsent=false, the system should send an SMS notification instead of a WhatsApp notification.

**Validates: Requirements 12.5**

### Property 26: Template Usage

_For any_ WhatsApp notification sent, the system should use a template from the WhatsAppTemplate table that matches the notification type.

**Validates: Requirements 12.6**

## Error Handling

### API Error Responses

All API endpoints follow consistent error response format:

```typescript
{
  error: string // Human-readable error message
  code?: string // Machine-readable error code
  details?: any // Additional error context
}
```

### Error Scenarios

**1. Authentication Errors (401)**

- User not authenticated
- Session expired
- Invalid token

**2. Authorization Errors (403)**

- User lacks required role
- Tenant mismatch
- Resource access denied

**3. Validation Errors (400)**

- Missing required fields
- Invalid data format
- Business rule violations (e.g., duplicate slot, invalid state transition)

**4. Not Found Errors (404)**

- Appointment not found
- Phlebotomist not found
- Barcode not found
- Route not found

**5. Conflict Errors (409)**

- Duplicate slot creation
- Duplicate barcode
- Concurrent status update conflict

**6. Server Errors (500)**

- Database connection failure
- External service failure (WhatsApp, SMS)
- Unexpected exceptions

### Error Handling Strategies

**Service Layer:**

- Validate inputs before database operations
- Use transactions for multi-step operations
- Throw descriptive errors with context
- Log errors with request context

**API Layer:**

- Catch service layer errors
- Map to appropriate HTTP status codes
- Return consistent error format
- Log errors with request ID

**UI Layer:**

- Display user-friendly error messages
- Provide actionable guidance
- Retry failed operations where appropriate
- Fallback to offline mode for mobile

### Retry Logic

**Idempotent Operations (safe to retry):**

- GET requests
- Status updates with idempotency key
- Barcode scanning (duplicate prevention)

**Non-Idempotent Operations (require caution):**

- Slot creation (check for duplicates)
- Route creation (generate unique ID)
- Sample submission (use submission ID)

### Offline Support (Phlebotomist Mobile)

**Queue Failed Operations:**

- Store failed status updates locally
- Retry when connection restored
- Show pending sync indicator
- Prevent data loss

**Conflict Resolution:**

- Server state wins for conflicts
- Notify user of overridden changes
- Allow manual conflict resolution

## Testing Strategy

### Dual Testing Approach

The system requires both unit tests and property-based tests for comprehensive coverage:

**Unit Tests:**

- Specific examples and edge cases
- Integration points between components
- Error conditions and validation
- UI component rendering
- API endpoint responses

**Property-Based Tests:**

- Universal properties across all inputs
- Comprehensive input coverage through randomization
- State machine transitions
- Data consistency across entities
- Filtering and calculation accuracy

### Property-Based Testing Configuration

**Library:** Use `fast-check` for TypeScript/JavaScript property-based testing

**Configuration:**

- Minimum 100 iterations per property test
- Each test must reference its design document property
- Tag format: `Feature: home-collection-management, Property {number}: {property_text}`

**Example Property Test:**

```typescript
import fc from "fast-check";
import { describe, it, expect } from "vitest";
import { HomeCollectionService } from "@healthai/services";

describe("Home Collection Management", () => {
  it("Property 1: Appointment Filtering Consistency", async () => {
    // Feature: home-collection-management, Property 1: Appointment Filtering Consistency

    await fc.assert(
      fc.asyncProperty(
        fc.array(appointmentArbitrary), // Generate random appointments
        fc.record({
          // Generate random filters
          areaCode: fc.option(fc.string()),
          status: fc.option(
            fc.constantFrom("scheduled", "collected", "cancelled"),
          ),
          dateRange: fc.option(
            fc.record({
              start: fc.date(),
              end: fc.date(),
            }),
          ),
        }),
        async (appointments, filters) => {
          // Setup: Insert appointments into test database
          await setupAppointments(appointments);

          // Execute: Apply filters
          const results = await HomeCollectionService.getAppointments(
            "test-tenant",
            filters,
          );

          // Verify: All results match filters
          for (const result of results) {
            if (filters.areaCode) {
              expect(result.collectionPincode).toBe(filters.areaCode);
            }
            if (filters.status) {
              expect(result.status).toBe(filters.status);
            }
            if (filters.dateRange) {
              const date = new Date(result.appointmentDate);
              expect(date >= filters.dateRange.start).toBe(true);
              expect(date <= filters.dateRange.end).toBe(true);
            }
          }

          // Verify: No matching appointments were excluded
          const allMatching = appointments.filter((apt) =>
            matchesFilters(apt, filters),
          );
          expect(results.length).toBe(allMatching.length);
        },
      ),
      { numRuns: 100 },
    );
  });
});
```

### Unit Test Coverage

**Service Layer Tests:**

- `HomeCollectionService.getAppointments()` - various filter combinations
- `HomeCollectionService.assignPhlebotomist()` - success and error cases
- `HomeCollectionService.createRoute()` - grouping and ID generation
- `HomeCollectionService.updateCollectionStatus()` - state transitions
- `HomeCollectionService.submitSamples()` - bulk operations
- `HomeCollectionService.receiveSample()` - barcode validation
- `HomeCollectionService.bulkCreateSlots()` - duplicate handling
- `HomeCollectionService.getMetrics()` - calculation accuracy

**API Endpoint Tests:**

- Authentication and authorization
- Request validation
- Error responses
- Response format

**UI Component Tests:**

- HomeCollectionDashboard - rendering and filtering
- RouteManagementModal - route creation flow
- PhlebotomistRouteView - mobile responsiveness
- SampleSubmissionView - bulk selection
- LabReceptionView - barcode scanning
- SlotBulkCreateModal - validation
- MetricsDashboard - data visualization

### Integration Tests

**End-to-End Workflows:**

1. Complete booking flow (patient → tests → address → slot → confirmation)
2. Route creation and assignment flow
3. Collection and status update flow
4. Sample submission and reception flow
5. Metrics calculation and display flow

### Test Data Generators

**Arbitraries for Property Tests:**

```typescript
// Generate random appointments
const appointmentArbitrary = fc.record({
  id: fc.uuid(),
  appointmentDate: fc.date(),
  appointmentTime: fc.constantFrom("09:00-11:00", "11:00-13:00", "14:00-16:00"),
  collectionPincode: fc.stringOf(fc.integer(0, 9), {
    minLength: 6,
    maxLength: 6,
  }),
  status: fc.constantFrom("scheduled", "confirmed", "collected", "cancelled"),
  patient: fc.record({
    firstName: fc.string(),
    lastName: fc.string(),
    phone: fc.stringOf(fc.integer(0, 9), { minLength: 10, maxLength: 10 }),
  }),
});

// Generate random lab orders
const labOrderArbitrary = fc.record({
  id: fc.uuid(),
  orderNumber: fc.string(),
  barcodeNumber: fc.option(fc.uuid()),
  status: fc.constantFrom("pending", "collected", "processing", "completed"),
  collectionDate: fc.date(),
  phlebotomistId: fc.option(fc.uuid()),
});

// Generate random routes
const routeArbitrary = fc.record({
  routeId: fc.uuid(),
  areaCode: fc.stringOf(fc.integer(0, 9), { minLength: 6, maxLength: 6 }),
  timeWindow: fc.constantFrom("09:00-11:00", "11:00-13:00", "14:00-16:00"),
  status: fc.constantFrom("pending", "planned", "in_progress", "completed"),
  appointments: fc.array(appointmentArbitrary, { minLength: 1, maxLength: 8 }),
});
```

### Performance Testing

**Load Testing Scenarios:**

- 100 concurrent appointment bookings
- 50 concurrent status updates
- 1000 appointments filtered and displayed
- 10,000 slots created in bulk
- Metrics calculation for 10,000 appointments

**Performance Targets:**

- API response time < 200ms (p95)
- Dashboard load time < 1s
- Bulk slot creation: 1000 slots < 5s
- Metrics calculation: 10,000 records < 2s

### Manual Testing Checklist

**Mobile Phlebotomist Interface:**

- [ ] Test on iOS Safari
- [ ] Test on Android Chrome
- [ ] Test offline mode
- [ ] Test barcode camera scanning
- [ ] Test navigation link opening
- [ ] Test touch targets (minimum 44x44px)

**WhatsApp Notifications:**

- [ ] Test notification delivery
- [ ] Test template rendering
- [ ] Test fallback to SMS
- [ ] Test notification timing

**Barcode Scanning:**

- [ ] Test various barcode formats
- [ ] Test duplicate scan prevention
- [ ] Test invalid barcode handling
- [ ] Test camera permissions
