# Requirements Document: Home Collection Management System

## Introduction

This document specifies the requirements for a comprehensive Home Collection Management System for the diagnostic-center portal. The system will enable efficient scheduling, route planning, sample collection tracking, and submission workflows for home-based diagnostic sample collection services.

**Reuse Strategy:** The system MUST build upon and extend existing infrastructure without introducing technical debt:

- **Existing Models:** HomeCollectionSlot, ServiceableArea, Appointment, LabOrder, User, SampleTracking
- **Existing Service:** HomeCollectionService (packages/services/src/diagnostic/home-collection-service.ts)
- **Existing UI Components:** home-slot-selection.tsx, address-confirmation.tsx, appointment-modal.tsx
- **Existing API:** /api/home-collection/check-availability
- **Platform Standards:** ADR-001 (Service Layer Pattern), multi-tenancy, authentication patterns

**No New Models Required:** All requirements can be satisfied using existing database schema fields (routeId, phlebotomistId, routeStatus, barcodeNumber, sampleCollectedAt, sampleReceivedAt, etc.)

**Documentation Location:** All user-facing documentation, guides, and operational procedures MUST be created in the `documentation/` folder, NOT in the spec folder.

## Glossary

- **Home_Collection_System**: The complete software system for managing home-based sample collection services
- **Phlebotomist**: A trained healthcare professional who collects blood and other biological samples from patients (also called "Sample Collector" in some Indian contexts)
- **Route**: A planned sequence of home collection appointments grouped by geographic area and time
- **Collection_Slot**: A time window (e.g., "09:00-11:00") during which home collections can be scheduled in a specific area
- **Sample_Barcode**: A unique identifier assigned to each collected biological sample for tracking
- **Lab_Order**: A request for laboratory tests associated with a patient
- **Appointment**: A scheduled visit for sample collection, either at the facility or at home
- **Front_Desk_Staff**: Staff members responsible for scheduling appointments and managing bookings
- **Lab_Staff**: Staff members responsible for receiving and processing samples at the laboratory
- **Manager**: Administrative staff with oversight of operations, metrics, and configuration
- **Serviceable_Area**: A geographic area (identified by pincode) where home collection services are available
- **Pincode**: 6-digit postal code used in India for geographic identification (e.g., 110001 for Delhi)
- **Route_Status**: The current state of a collection route (pending, planned, in_progress, completed)
- **Collection_Status**: The current state of a sample collection (scheduled, en_route, collected, submitted, received)
- **GRN**: Goods Receipt Note - documentation of samples received at the laboratory

## India-Specific Considerations

**Geographic:**

- **Pincode System**: India uses 6-digit pincodes for postal addressing
- **Address Format**: Flat/House No, Building/Society Name, Street/Road, Locality, City, State, Pincode
- **Navigation**: Google Maps is the primary navigation app in India

**Communication:**

- **WhatsApp**: Primary messaging platform in India (90%+ smartphone users)
- **SMS Fallback**: For users without WhatsApp or data connectivity
- **Language**: English and Hindi support (extensible to regional languages)

**Currency:**

- **Rupees (₹)**: All fees and charges in Indian Rupees
- **Home Collection Fee**: Typically ₹50-₹200 depending on area and distance

**Date/Time:**

- **Date Format**: DD/MM/YYYY (Indian standard)
- **Time Format**: 12-hour format with AM/PM
- **Time Windows**: Typically 2-hour slots (e.g., 7-9 AM, 9-11 AM)

**Extensibility Note:**
The system is designed with India as the primary market but uses configurable fields for:

- Address formats (can add country-specific fields)
- Postal code validation (can support different formats)
- Currency (stored as numeric, display format configurable)
- Date/time formats (configurable per locale)
- Notification channels (WhatsApp, SMS, email - priority configurable)

## Requirements

### Requirement 1: Home Collection Appointment Viewing

**User Story:** As front desk staff, I want to view all scheduled home collection appointments, so that I can monitor bookings and coordinate with phlebotomists.

#### Acceptance Criteria

1. WHEN front desk staff accesses the home collection dashboard, THE Home_Collection_System SHALL display all appointments for the selected date
2. WHEN displaying appointments, THE Home_Collection_System SHALL show patient name, address, pincode, time window, tests ordered, and current status
3. WHEN front desk staff filters by date range, THE Home_Collection_System SHALL return only appointments within that range
4. WHEN front desk staff filters by area code, THE Home_Collection_System SHALL return only appointments for that serviceable area
5. WHEN front desk staff filters by status, THE Home_Collection_System SHALL return only appointments matching that status
6. WHEN front desk staff searches by patient phone or name, THE Home_Collection_System SHALL return matching appointments

### Requirement 2: Phlebotomist Assignment

**User Story:** As front desk staff, I want to assign phlebotomists to home collection appointments, so that collections can be executed efficiently.

#### Acceptance Criteria

1. WHEN front desk staff selects one or more appointments, THE Home_Collection_System SHALL allow assignment of a phlebotomist
2. WHEN assigning a phlebotomist, THE Home_Collection_System SHALL display only active phlebotomists with role "phlebotomist"
3. WHEN a phlebotomist is assigned, THE Home_Collection_System SHALL update the appointment and associated lab order with the phlebotomist ID
4. WHEN a phlebotomist is assigned, THE Home_Collection_System SHALL update the home collection slot with the phlebotomist ID
5. IF an appointment already has a phlebotomist assigned, THEN THE Home_Collection_System SHALL allow reassignment to a different phlebotomist
6. WHEN a phlebotomist is assigned, THE Home_Collection_System SHALL send a WhatsApp notification to the phlebotomist with appointment details

### Requirement 3: Route Planning and Management

**User Story:** As front desk staff, I want to create and manage routes for home collections, so that phlebotomists can collect samples efficiently.

**India-Specific Context:**

- Routes are optimized for Indian traffic conditions and road networks
- Navigation links open Google Maps (most widely used in India)
- Time estimates account for typical Indian urban traffic patterns
- Routes grouped by pincode and locality for efficiency

#### Acceptance Criteria

1. WHEN front desk staff creates a route, THE Home_Collection_System SHALL group appointments by pincode and time window
2. WHEN creating a route, THE Home_Collection_System SHALL assign a unique route ID to all appointments in the route
3. WHEN creating a route, THE Home_Collection_System SHALL calculate estimated start and end times based on appointment count
4. WHEN displaying a route, THE Home_Collection_System SHALL show all appointments in geographic order
5. WHEN front desk staff modifies a route, THE Home_Collection_System SHALL allow adding or removing appointments
6. WHEN a route is finalized, THE Home_Collection_System SHALL update the route status to "planned"
7. WHEN a route is created, THE Home_Collection_System SHALL provide Google Maps navigation links for each address

### Requirement 4: Phlebotomist Route View

**User Story:** As a phlebotomist, I want to view my assigned home collections for the day, so that I can plan my work and navigate to patient locations.

**India-Specific Context:**

- Mobile-first design for field workers using Android smartphones (dominant in India)
- Works on 3G/4G networks with offline capability for areas with poor connectivity
- Navigation opens Google Maps with patient address pre-filled
- Supports Hindi and English interface (extensible to regional languages)

#### Acceptance Criteria

1. WHEN a phlebotomist logs in, THE Home_Collection_System SHALL display all appointments assigned to them for the current date
2. WHEN displaying appointments, THE Home_Collection_System SHALL show patient name, address, phone, time window, and tests ordered
3. WHEN a phlebotomist views an appointment, THE Home_Collection_System SHALL provide a Google Maps navigation link to the patient address
4. WHEN appointments are grouped by route, THE Home_Collection_System SHALL display them in optimal geographic sequence
5. WHEN a phlebotomist views their dashboard, THE Home_Collection_System SHALL show route status and estimated completion time
6. WHEN a phlebotomist has no assignments, THE Home_Collection_System SHALL display a message indicating no collections scheduled

### Requirement 5: Collection Status Tracking

**User Story:** As a phlebotomist, I want to update collection status as I progress through my route, so that the system reflects real-time progress.

#### Acceptance Criteria

1. WHEN a phlebotomist starts their route, THE Home_Collection_System SHALL allow marking the route status as "in_progress"
2. WHEN a phlebotomist arrives at a location, THE Home_Collection_System SHALL allow marking the appointment as "en_route"
3. WHEN a phlebotomist completes a collection, THE Home_Collection_System SHALL allow marking the appointment as "collected"
4. WHEN marking a collection as complete, THE Home_Collection_System SHALL require entry of sample barcode number
5. WHEN marking a collection as complete, THE Home_Collection_System SHALL record the actual collection timestamp
6. IF a collection cannot be completed, THEN THE Home_Collection_System SHALL allow marking it as "cancelled" with a reason
7. WHEN all appointments in a route are completed, THE Home_Collection_System SHALL automatically update route status to "completed"

### Requirement 6: Sample Submission Workflow

**User Story:** As a phlebotomist, I want to submit collected samples to the lab upon return, so that samples can be processed for testing.

#### Acceptance Criteria

1. WHEN a phlebotomist returns to the facility, THE Home_Collection_System SHALL display all collected samples pending submission
2. WHEN submitting samples, THE Home_Collection_System SHALL allow bulk selection of multiple samples
3. WHEN samples are submitted, THE Home_Collection_System SHALL update the lab order status to "collected"
4. WHEN samples are submitted, THE Home_Collection_System SHALL record the submission timestamp
5. WHEN samples are submitted, THE Home_Collection_System SHALL generate a submission receipt with all sample barcodes
6. WHEN samples are submitted, THE Home_Collection_System SHALL notify lab staff of incoming samples

### Requirement 7: Lab Sample Reception

**User Story:** As lab staff, I want to receive and verify home collection samples, so that I can begin processing tests.

#### Acceptance Criteria

1. WHEN lab staff accesses the sample reception interface, THE Home_Collection_System SHALL display all submitted samples pending reception
2. WHEN receiving samples, THE Home_Collection_System SHALL allow barcode scanning for verification
3. WHEN a barcode is scanned, THE Home_Collection_System SHALL validate it against submitted samples
4. WHEN a sample is received, THE Home_Collection_System SHALL update the lab order status to "processing"
5. WHEN a sample is received, THE Home_Collection_System SHALL record the reception timestamp and receiving staff member
6. IF a sample is damaged or rejected, THEN THE Home_Collection_System SHALL allow marking it with a rejection reason
7. WHEN all samples from a submission are received, THE Home_Collection_System SHALL mark the submission as complete

### Requirement 8: Bulk Slot Creation ✅ ALREADY IMPLEMENTED

**User Story:** As a manager, I want to create home collection slots in bulk, so that I can efficiently manage capacity across multiple areas and dates.

**Implementation Status:** This requirement is already fully implemented in the existing system:

- **UI Component:** `apps/diagnostic-center/components/capacity/create-home-collection-slots-dialog.tsx`
- **View Component:** `apps/diagnostic-center/components/capacity/home-collection-tab.tsx`
- **API Endpoint:** `/api/home-collection/slots/bulk` (POST)
- **Location:** Settings > Capacity Management > Home Collection tab

#### Acceptance Criteria

1. ✅ WHEN a manager accesses slot management, THE Home_Collection_System SHALL allow selection of date range, area codes, and time windows
2. ✅ WHEN creating slots in bulk, THE Home_Collection_System SHALL allow specification of max collections per slot
3. ✅ WHEN creating slots, THE Home_Collection_System SHALL validate that no duplicate slots exist for the same area, date, and time window
4. ✅ WHEN slots are created, THE Home_Collection_System SHALL initialize booked count to zero
5. ✅ WHEN bulk creation is complete, THE Home_Collection_System SHALL display a summary of created slots
6. ✅ IF any slot creation fails, THEN THE Home_Collection_System SHALL report the specific error without rolling back successful creations

### Requirement 9: Serviceable Area Management ✅ ALREADY IMPLEMENTED

**User Story:** As a manager, I want to manage serviceable areas and fees, so that I can control where home collection services are offered and at what cost.

**India-Specific Context:**

- Pincode-based service area definition (6-digit Indian postal codes)
- Home collection fees in Indian Rupees (₹)
- City and state fields for Indian geography
- Common fee range: ₹50-₹200 depending on distance and area

**Implementation Status:** This requirement is already fully implemented in the existing system:

- **UI Component:** `apps/diagnostic-center/components/capacity/serviceable-areas-tab.tsx`
- **API Endpoints:** `/api/serviceable-areas` (GET, POST, PUT, DELETE, PATCH for toggle)
- **Location:** Settings > Capacity Management > Serviceable Areas tab

#### Acceptance Criteria

1. ✅ WHEN a manager accesses area management, THE Home_Collection_System SHALL display all serviceable areas with pincode, area name, city, state, and fee in ₹
2. ✅ WHEN adding a serviceable area, THE Home_Collection_System SHALL require 6-digit pincode, area name, and home collection fee in ₹
3. ✅ WHEN adding a serviceable area, THE Home_Collection_System SHALL validate that the pincode is not already configured
4. ✅ WHEN updating a serviceable area, THE Home_Collection_System SHALL allow modification of area name and fee
5. ✅ WHEN deactivating a serviceable area, THE Home_Collection_System SHALL prevent new bookings but preserve existing appointments
6. ✅ WHEN a serviceable area is active, THE Home_Collection_System SHALL include it in availability checks for new bookings

### Requirement 10: Collection Efficiency Metrics

**User Story:** As a manager, I want to view collection efficiency metrics, so that I can monitor performance and identify improvement opportunities.

#### Acceptance Criteria

1. WHEN a manager accesses the metrics dashboard, THE Home_Collection_System SHALL display total collections for the selected period
2. WHEN displaying metrics, THE Home_Collection_System SHALL show collections grouped by status (scheduled, completed, cancelled)
3. WHEN displaying metrics, THE Home_Collection_System SHALL calculate average collections per route
4. WHEN displaying metrics, THE Home_Collection_System SHALL calculate average time per collection
5. WHEN displaying metrics, THE Home_Collection_System SHALL show cancellation rate with reasons
6. WHEN displaying metrics, THE Home_Collection_System SHALL show phlebotomist performance (collections completed, average time)
7. WHEN displaying metrics, THE Home_Collection_System SHALL allow filtering by date range, area, and phlebotomist

### Requirement 11: Real-Time Status Updates

**User Story:** As front desk staff, I want to see real-time status updates for home collections, so that I can provide accurate information to patients and coordinate operations.

#### Acceptance Criteria

1. WHEN a phlebotomist updates collection status, THE Home_Collection_System SHALL immediately reflect the change in the front desk dashboard
2. WHEN viewing an appointment, THE Home_Collection_System SHALL display the most recent status and timestamp
3. WHEN a status changes, THE Home_Collection_System SHALL record the change in an audit trail
4. WHEN viewing status history, THE Home_Collection_System SHALL show all status transitions with timestamps and user who made the change
5. WHEN multiple users view the same appointment, THE Home_Collection_System SHALL ensure all users see consistent status information

### Requirement 12: Patient Notifications

**User Story:** As a patient, I want to receive notifications about my home collection, so that I am informed of the phlebotomist's arrival and collection status.

**India-Specific Context:**

- WhatsApp is the primary notification channel (90%+ smartphone penetration)
- SMS fallback for feature phones or users without WhatsApp
- Notifications in English and Hindi (extensible to regional languages)
- Include phlebotomist name and phone for direct contact
- Typical notification times: Assignment (1 day before), En route (30 mins before), Completion (immediately)

#### Acceptance Criteria

1. WHEN a phlebotomist is assigned, THE Home_Collection_System SHALL send a WhatsApp notification to the patient with phlebotomist name, phone number, and estimated arrival time
2. WHEN a phlebotomist marks status as "en_route", THE Home_Collection_System SHALL send a WhatsApp notification to the patient with "On the way" message
3. WHEN a collection is completed, THE Home_Collection_System SHALL send a WhatsApp confirmation to the patient with sample barcode and expected report delivery time
4. WHEN a collection is cancelled, THE Home_Collection_System SHALL send a WhatsApp notification to the patient with reason and rebooking options
5. IF WhatsApp consent is not provided OR WhatsApp delivery fails, THEN THE Home_Collection_System SHALL send SMS notifications instead
6. WHEN sending notifications, THE Home_Collection_System SHALL use configured WhatsApp templates from the WhatsAppTemplate model with support for English and Hindi

### Requirement 13: Mobile-Responsive Phlebotomist Interface

**User Story:** As a phlebotomist, I want a mobile-friendly interface, so that I can easily update status and view appointments while in the field.

**India-Specific Context:**

- Optimized for Android devices (85%+ market share in India)
- Works on 3G/4G networks with offline capability
- Large touch targets for use while traveling
- Supports Hindi and English (extensible to regional languages)
- Minimal data usage for cost-conscious users
- Works in portrait mode (how most users hold phones)

#### Acceptance Criteria

1. WHEN a phlebotomist accesses the system on a mobile device, THE Home_Collection_System SHALL display a responsive layout optimized for screens as small as 320px width
2. WHEN viewing appointments on mobile, THE Home_Collection_System SHALL show essential information (patient name, address, phone) prominently with large, readable fonts
3. WHEN updating status on mobile, THE Home_Collection_System SHALL provide large, touch-friendly buttons (minimum 44x44px) suitable for use while traveling
4. WHEN entering barcode on mobile, THE Home_Collection_System SHALL support camera-based barcode scanning using the device camera
5. WHEN viewing navigation links on mobile, THE Home_Collection_System SHALL open Google Maps with the patient address pre-filled
6. WHEN the device is offline or has poor connectivity, THE Home_Collection_System SHALL queue status updates locally and sync when connection is restored

### Requirement 14: Barcode Generation and Scanning

**User Story:** As lab staff, I want to scan sample barcodes for quick verification, so that I can efficiently receive and track samples.

#### Acceptance Criteria

1. WHEN a lab order is created for home collection, THE Home_Collection_System SHALL generate a unique barcode number
2. WHEN generating a barcode, THE Home_Collection_System SHALL ensure uniqueness across all lab orders
3. WHEN lab staff scans a barcode, THE Home_Collection_System SHALL validate it against the database
4. WHEN a valid barcode is scanned, THE Home_Collection_System SHALL display the associated patient and test information
5. IF an invalid barcode is scanned, THEN THE Home_Collection_System SHALL display an error message
6. WHEN a barcode is scanned multiple times, THE Home_Collection_System SHALL prevent duplicate reception

### Requirement 15: Route Optimization Suggestions

**User Story:** As front desk staff, I want route optimization suggestions, so that I can create efficient routes that minimize travel time.

#### Acceptance Criteria

1. WHEN creating a route, THE Home_Collection_System SHALL suggest appointments grouped by proximity
2. WHEN displaying route suggestions, THE Home_Collection_System SHALL order appointments to minimize total travel distance
3. WHEN a route is suggested, THE Home_Collection_System SHALL calculate estimated total travel time
4. WHEN front desk staff accepts a suggestion, THE Home_Collection_System SHALL create the route with the suggested sequence
5. WHEN front desk staff modifies a suggested route, THE Home_Collection_System SHALL recalculate estimated travel time
6. WHEN no optimization is possible, THE Home_Collection_System SHALL create a route in chronological order by time window

### Requirement 16: Operational Documentation

**User Story:** As staff and managers, I want comprehensive operational documentation, so that I can understand how to use the home collection system effectively.

#### Acceptance Criteria

1. THE Home_Collection_System SHALL provide user guides in the documentation/ folder for each user role (front desk, phlebotomist, lab staff, manager)
2. THE documentation SHALL include step-by-step workflows for common tasks (scheduling, route creation, sample collection, sample reception)
3. THE documentation SHALL include troubleshooting guides for common issues
4. THE documentation SHALL include screenshots and visual aids for UI interactions
5. THE documentation SHALL be maintained in Markdown format for easy updates
6. THE documentation SHALL NOT be stored in the .kiro/specs/ folder
