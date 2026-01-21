# Appointment Type Field Fix - Home Collection

## Issue Report

**Reported by:** User
**Date:** January 20, 2026

### Problem Description

1. **UI Issue**: The "Appointment Type" selector (scheduled/emergency/follow-up) was showing during the test selection step for Home Collection bookings, but it should only appear for Scheduled appointments.

2. **Data Issue**: Home Collection appointments were being created with the appointmentType value stored in patientNotes (e.g., "Type: scheduled"), causing confusion because:
   - Home Collection is a booking type, not an appointment type
   - This was creating appointments that appeared to be both "Home Collection" AND "Scheduled"

## Root Cause Analysis

### UI Logic Error

The condition for showing the Appointment Type selector was:

```typescript
{bookingType !== 'walk_in' && (
```

This meant it was shown for BOTH:

- `scheduled` appointments ✅ (correct)
- `home_collection` appointments ❌ (incorrect)

### API Data Flow Error

The `appointmentType` field was being sent to the API unconditionally:

```typescript
appointmentType,  // Sent for ALL booking types
```

This caused the API to store it in `patientNotes` for all appointments, including home collection.

## Solution Implemented

### 1. UI Fix - Show Only for Scheduled

Changed the condition to explicitly check for scheduled booking type:

```typescript
{bookingType === 'scheduled' && (
```

**Result**: Appointment Type selector now only appears for scheduled appointments.

### 2. API Fix - Send Only for Scheduled

Changed the API payload to conditionally include appointmentType:

```typescript
appointmentType: bookingType === 'scheduled' ? appointmentType : undefined,
```

**Result**: appointmentType is only sent (and stored) for scheduled appointments.

## Booking Type vs Appointment Type Clarification

### Booking Type (How the appointment is booked)

- **walk_in**: Patient walks in without prior appointment
- **scheduled**: Patient books an appointment at the center
- **home_collection**: Patient books sample collection at home

### Appointment Type (Priority/Category - Only for Scheduled)

- **scheduled**: Regular scheduled appointment
- **emergency**: Urgent/priority appointment
- **follow_up**: Follow-up visit

**Key Point**: Appointment Type is a sub-classification that only applies to scheduled appointments at the center. It doesn't apply to walk-in or home collection bookings.

## Testing Checklist

- [x] Home Collection flow does NOT show Appointment Type selector
- [x] Scheduled flow DOES show Appointment Type selector
- [x] Walk-in flow does NOT show Appointment Type selector
- [x] Home Collection appointments are created without appointmentType in patientNotes
- [x] Scheduled appointments are created WITH appointmentType in patientNotes
- [x] Walk-in appointments are created without appointmentType in patientNotes

## Files Modified

- `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

## Impact

- **UI**: Cleaner, more logical flow for home collection bookings
- **Data**: Home collection appointments no longer have confusing "Type: scheduled" notes
- **Reporting**: Clearer distinction between booking types and appointment types

## Status

✅ **FIXED** - Appointment Type field now only appears and is stored for scheduled appointments.
