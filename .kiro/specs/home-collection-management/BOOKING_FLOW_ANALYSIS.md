# Home Collection Booking Flow Analysis

## Overview

This document explains the home collection booking flow in the diagnostic center system.

## Booking Flow

There is **ONE centralized booking flow** for all appointment types including home collection:

### **Integrated Booking Flow** (Dashboard → Book Appointment)

**Location:** `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`
**Entry Point:** Dashboard "Book Appointment" button
**Status:** ✅ **FULLY FUNCTIONAL** - Creates real appointments with backend integration

---

## Integrated Booking Flow (Functional)

### User Journey

When a user clicks "Book Appointment" from the Dashboard, they go through this multi-step wizard:

#### **Step 0: Select Booking Type**

- Component: `BookingTypeSelector`
- Options:
  - Walk-in (immediate service)
  - Scheduled (future appointment at facility)
  - **Home Collection** (sample collection at patient's home)

#### **Step 1: Select Patient**

- Component: `PatientLookup`
- Search existing patients or create new patient
- Captures: Name, phone, gender, DOB, email, address

#### **Step 2: Select Tests**

- Component: `TestSelection`
- Choose lab tests to be performed
- Shows test prices and calculates total
- For non-walk-in: Select appointment type (Scheduled/Emergency/Follow-up)

#### **Step 3: Address Confirmation** (Home Collection Only)

- Component: `AddressConfirmation`
- Captures:
  - Address Line 1 (Flat/House No, Building, Street)
  - City
  - State
  - Pincode (6-digit Indian postal code)
  - Landmark (optional)
- Uses patient's existing address or allows new entry

#### **Step 4: Slot Selection** (Home Collection)

- Component: `HomeSlotSelection`
- Fetches available slots via `/api/home-collection/check-availability`
- Shows:
  - Date picker (future dates only)
  - Time windows (e.g., "09:00-11:00", "11:00-13:00")
  - Available slots count
  - Area name
  - "Full" badge if no slots available
- User selects date and time window

#### **Step 5: Confirmation**

- Submits booking to `/api/appointments` (POST)
- Shows success screen with:
  - Appointment number
  - Patient name
  - Date & time
  - Total amount
  - Payment note (collected at check-in)

---

## Backend Integration

### API Endpoint: POST `/api/appointments`

**Request Body:**

```json
{
  "patient": {
    "id": "existing-patient-id",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "9876543210",
    "gender": "male",
    "dateOfBirth": "1990-01-01",
    "email": "john@example.com",
    "address": "123 Main St"
  },
  "tests": [
    {
      "id": "test-id-1",
      "name": "Complete Blood Count",
      "price": 500
    }
  ],
  "slot": {
    "date": "2026-01-25T00:00:00.000Z",
    "slotId": "home-slot-id",
    "timeWindow": "09:00-11:00"
  },
  "bookingType": "home_collection",
  "collectionAddress": "Flat 101, Building A, Street Name, City, State",
  "collectionPincode": "110001",
  "collectionLandmark": "Near City Mall",
  "homeCollectionSlotId": "home-slot-id",
  "appointmentType": "scheduled"
}
```

**Processing Steps:**

1. **Patient Handling**
   - If `patient.id` exists: Use existing patient
   - If no ID: Create new patient via `PatientService.createPatient()`
   - Generates MRN (Medical Record Number)

2. **Appointment Creation**
   - Calls `UnifiedAppointmentService.createAppointment()`
   - Creates `Appointment` record with:
     - `bookingType: "home_collection"`
     - `appointmentDate`: Selected date
     - `appointmentTime`: Time window (e.g., "09:00-11:00")
     - `homeCollectionSlotId`: Links to slot
     - `collectionAddress`: Full address
     - `collectionPincode`: Pincode
     - `collectionLandmark`: Landmark
     - `status: "scheduled"`
     - `serviceType: "lab"`

3. **Slot Booking**
   - Increments `HomeCollectionSlot.bookedCount`
   - Validates slot is not fully booked
   - Atomic operation to prevent overbooking

4. **Lab Order Creation**
   - Creates `LabOrder` record with:
     - `sourceType: "home_collection"`
     - `status: "pending"`
     - Links test items
     - Calculates total amount

5. **Real-time Notifications**
   - Emits Socket.IO events:
     - `appointmentCreated` - Updates operations dashboard
     - `patientCreated` - Updates patient list

**Response:**

```json
{
  "success": true,
  "appointmentId": "apt-123",
  "appointmentNumber": "APT-2026-001234",
  "patientId": "pat-456"
}
```

---

## Slot Availability Check

### API Endpoint: POST `/api/home-collection/check-availability`

**Request:**

```json
{
  "pincode": "110001",
  "date": "2026-01-25T00:00:00.000Z"
}
```

**Response:**

```json
{
  "available": true,
  "slots": [
    {
      "id": "slot-1",
      "areaCode": "110001",
      "areaName": "Connaught Place",
      "timeWindow": "09:00-11:00",
      "maxCollections": 10,
      "bookedCount": 3,
      "availableSlots": 7,
      "isAvailable": true
    },
    {
      "id": "slot-2",
      "areaCode": "110001",
      "areaName": "Connaught Place",
      "timeWindow": "11:00-13:00",
      "maxCollections": 10,
      "bookedCount": 10,
      "availableSlots": 0,
      "isAvailable": false
    }
  ]
}
```

**Service Method:**

- `HomeCollectionService.getAvailableSlots(tenantId, pincode, date)`
- Queries `HomeCollectionSlot` table
- Filters by:
  - `tenantId`
  - `areaCode` (pincode)
  - `date`
  - `isActive: true`
- Calculates `availableSlots = maxCollections - bookedCount`
- Returns only active slots ordered by time window

---

## Database Operations

### Tables Involved

1. **Patient**
   - Created if new patient
   - Stores: firstName, lastName, phone, gender, DOB, email, address, MRN

2. **Appointment**
   - `bookingType: "home_collection"`
   - `homeCollectionSlotId`: Links to slot
   - `collectionAddress`, `collectionPincode`, `collectionLandmark`
   - `appointmentDate`, `appointmentTime`
   - `status: "scheduled"`

3. **HomeCollectionSlot**
   - `bookedCount` incremented atomically
   - Validates `bookedCount < maxCollections`
   - Stores: areaCode, areaName, date, timeWindow, maxCollections

4. **LabOrder**
   - `sourceType: "home_collection"`
   - `status: "pending"`
   - Links to appointment and patient
   - Stores test items and total amount

5. **LabOrderItem**
   - Links tests to lab order
   - Stores: testId, testName, price

---

## Summary

**When you click "Book Appointment" on the Dashboard:**

1. Opens `AppointmentModal` component
2. Select "Home Collection" as booking type
3. Choose patient (existing or new)
4. Select lab tests to perform
5. Enter/confirm collection address with pincode
6. Select date and time slot (fetches available slots from backend)
7. Confirm booking
8. **Backend creates:**
   - Patient record (if new)
   - Appointment with home collection details
   - Lab order with test items
   - Increments slot's bookedCount
   - Emits real-time events
9. Shows confirmation with appointment number

**This flow is fully functional and production-ready.**

## Home Collection Section

The Home Collection section in the navigation (`/dashboard/home-collection`) provides:

- **Operations Tab:** Manage scheduled home collections, assign phlebotomists, create routes
- **Metrics Tab:** View collection efficiency metrics and performance analytics

For booking new home collection appointments, users should use the main "Book Appointment" button on the Dashboard.
