# Appointment Scheduling Enhancement - Requirements

## Feature Overview

Transform the basic tenant portal appointment system into a comprehensive scheduling solution with doctor availability management, time slot booking, and integrated payment processing.

## Problem Statement

The current appointment flow in the tenant portal is basic and lacks:

1. **Doctor Availability Management**: No way to define when doctors are available
2. **Time Slot System**: Appointments can be scheduled at any time without checking availability
3. **Payment Integration**: No payment collection during appointment booking
4. **Conflict Prevention**: No validation to prevent double-booking
5. **Professional UX**: Missing modern scheduling features like calendar views with available slots

## User Stories

### 1. Doctor Availability Management

#### 1.1 As a clinic administrator, I want to define doctor schedules

**Acceptance Criteria:**

- Can create weekly recurring schedules for each doctor
- Can specify working days (Monday-Sunday)
- Can set working hours for each day (start time, end time)
- Can define break times (lunch, tea breaks)
- Can set appointment slot duration (15, 30, 45, 60 minutes)
- Can mark specific dates as unavailable (holidays, leave)
- Can override weekly schedule for specific dates

#### 1.2 As a clinic administrator, I want to manage doctor availability exceptions

**Acceptance Criteria:**

- Can block specific time slots for meetings/emergencies
- Can mark doctor as unavailable for specific date ranges
- Can set different working hours for specific dates
- Can view all upcoming exceptions in a list

### 2. Slot-Based Appointment Booking

#### 2.1 As a receptionist, I want to see available time slots when booking appointments

**Acceptance Criteria:**

- When selecting a doctor, system shows only their available dates
- When selecting a date, system shows available time slots
- Slots are displayed in a clear, visual format (e.g., grid or list)
- Booked slots are clearly marked as unavailable
- Break times are not shown as available slots
- Can filter slots by time of day (morning, afternoon, evening)

#### 2.2 As a receptionist, I want the system to prevent double-booking

**Acceptance Criteria:**

- Cannot book two appointments in the same slot
- System validates slot availability before confirming
- Shows real-time updates if slot becomes unavailable
- Provides alternative slot suggestions if selected slot is taken

#### 2.3 As a receptionist, I want to book appointments with buffer time

**Acceptance Criteria:**

- Can configure buffer time between appointments (5, 10, 15 minutes)
- Buffer time is automatically blocked when appointment is booked
- Buffer time is configurable per doctor or globally

### 3. Payment Integration

#### 3.1 As a receptionist, I want to collect payment during appointment booking

**Acceptance Criteria:**

- Can view consultation fee for selected doctor
- Can add additional charges (registration fee, etc.)
- Can select payment method (cash, card, UPI, insurance)
- Can record partial payment with balance due
- Can generate receipt after payment
- Payment is linked to the appointment record

#### 3.2 As a receptionist, I want to manage appointment fees

**Acceptance Criteria:**

- Can set consultation fee per doctor
- Can set different fees for different appointment types (consultation, follow-up, procedure)
- Can apply discounts or promotional codes
- Can handle insurance co-payments
- Can view payment history for an appointment

#### 3.3 As a clinic administrator, I want to configure payment methods

**Acceptance Criteria:**

- Can enable/disable payment methods (cash, card, UPI, insurance)
- Can set payment gateway credentials for online payments
- Can configure payment terms (advance, full, partial allowed)
- Can set cancellation and refund policies

### 4. Enhanced Appointment Calendar

#### 4.1 As a receptionist, I want a visual calendar showing doctor availability

**Acceptance Criteria:**

- Calendar view shows all doctors' schedules
- Can filter by doctor, department, or appointment type
- Available slots are clearly distinguished from booked slots
- Can click on a slot to book appointment
- Shows appointment details on hover
- Color-coded by appointment status or type

#### 4.2 As a receptionist, I want to reschedule appointments easily

**Acceptance Criteria:**

- Can drag-and-drop appointments to new slots
- System validates new slot availability
- Sends notification to patient about reschedule
- Records reschedule history
- Can reschedule with or without payment adjustment

### 5. Patient Self-Booking (Future Enhancement)

#### 5.1 As a patient, I want to book appointments online

**Acceptance Criteria:**

- Can view available doctors and their specialties
- Can see available time slots for selected doctor
- Can book appointment by selecting a slot
- Can make payment online during booking
- Receives confirmation via SMS/email
- Can view/cancel/reschedule my appointments

## Technical Requirements

### Database Schema Changes

#### New Models Required:

1. **DoctorSchedule**: Weekly recurring schedule
2. **DoctorAvailability**: Specific date availability overrides
3. **DoctorUnavailability**: Blocked dates/times
4. **AppointmentSlot**: Generated time slots based on schedule
5. **AppointmentPayment**: Payment records linked to appointments
6. **PaymentMethod**: Configured payment methods

#### Existing Model Updates:

1. **Appointment**: Add payment status, slot reference, buffer time
2. **User (Doctor)**: Add consultation fee, slot duration, buffer time

### API Endpoints Required:

1. `GET /api/doctors/[id]/schedule` - Get doctor schedule
2. `POST /api/doctors/[id]/schedule` - Create/update schedule
3. `GET /api/doctors/[id]/availability` - Get available slots for date range
4. `POST /api/doctors/[id]/unavailability` - Block time slots
5. `GET /api/appointments/slots` - Get available slots (with filters)
6. `POST /api/appointments/book` - Book appointment with payment
7. `POST /api/appointments/[id]/payment` - Record payment
8. `GET /api/appointments/[id]/payment` - Get payment details
9. `POST /api/appointments/[id]/reschedule` - Reschedule with slot validation

### Business Rules

#### Slot Generation:

- Slots are generated based on doctor schedule and slot duration
- Slots respect break times and unavailability
- Slots are generated for next 90 days by default
- Slots are regenerated when schedule changes

#### Booking Rules:

- One appointment per slot per doctor
- Buffer time is automatically applied
- Payment is required for confirmed appointments (configurable)
- Cancellation within 24 hours may incur charges (configurable)

#### Payment Rules:

- Minimum advance payment can be configured
- Refunds follow cancellation policy
- Payment methods can be restricted by appointment type
- Insurance claims require additional documentation

## Non-Functional Requirements

### Performance:

- Slot availability check should complete within 500ms
- Calendar view should load within 1 second
- Support concurrent booking attempts with proper locking

### Security:

- Payment information must be encrypted
- PCI DSS compliance for card payments
- Audit trail for all payment transactions
- Role-based access for payment operations

### Usability:

- Intuitive slot selection interface
- Clear visual feedback for availability
- Mobile-responsive design
- Accessibility compliant (WCAG 2.1 AA)

## Success Metrics

- Reduce appointment booking time by 50%
- Eliminate double-booking incidents
- Increase payment collection rate to 95%
- Reduce no-shows by 30% (with payment requirement)
- Achieve 90% user satisfaction with new booking flow

## Out of Scope (Future Phases)

- Automated waitlist management
- AI-powered slot recommendations
- Multi-location scheduling
- Group appointments
- Video consultation integration (already exists separately)
- SMS/WhatsApp booking bot

## Dependencies

- Existing appointment system
- Payment gateway integration (Razorpay/Stripe)
- Notification system (SMS/Email)
- Calendar UI library (FullCalendar or similar)

## Assumptions

- Doctors work on fixed weekly schedules with occasional exceptions
- Clinic operates during standard business hours
- Payment gateway accounts are already set up
- Patients have valid contact information for notifications
