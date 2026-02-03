# Appointment Scheduling Enhancement - Implementation Tasks

## Task Status Legend

- `[ ]` Not started
- `[~]` Queued
- `[-]` In progress
- `[x]` Completed
- `[ ]*` Optional task

---

## Phase 1: Database Schema & Migrations

**IMPORTANT: All schema changes go to Application Database**

- Schema File: `packages/database/prisma/application/schema.prisma`
- Database: `healthai_shared` (or tenant-specific isolated DB)
- Environment Variable: `APPLICATION_DATABASE_URL`

### [x] 1. Create Database Schema

Create new Prisma models and update existing ones in the Application schema

#### [x] 1.1 Add DoctorSchedule model

- Add DoctorSchedule model to `packages/database/prisma/application/schema.prisma`
- Include all fields: dayOfWeek, startTime, endTime, slotDuration, bufferTime, breaks
- Add relations to User model
- Add indexes for performance

#### [x] 1.2 Add DoctorAvailability model

- Add DoctorAvailability model for date-specific overrides
- Include fields: date, isAvailable, startTime, endTime, reason
- Add relations to User model
- Add unique constraint on (doctorId, date)

#### [x] 1.3 Add AppointmentSlot model

- Add AppointmentSlot model for generated time slots
- Include fields: date, startTime, endTime, duration, status
- Add relations to User and Appointment models
- Add indexes on (doctorId, date, status)

#### [x] 1.4 Add AppointmentPayment model

- Add AppointmentPayment model for payment tracking
- Include fields: amount, paidAmount, balanceAmount, paymentMethod, paymentStatus
- Add transaction and refund fields
- Add relation to Appointment model

#### [x] 1.5 Add PaymentMethodConfig model

- Add PaymentMethodConfig model for payment method configuration
- Include fields: method, displayName, isEnabled, gatewayConfig
- Add policy fields for cancellation and refunds

#### [x] 1.6 Update User model

- Add consultationFee field
- Add slotDuration field (default 30)
- Add bufferTime field (default 0)
- Add maxDailyAppointments field
- Add relations: schedules, availabilities, slots

#### [x] 1.7 Update Appointment model

- Add slotId field (optional reference)
- Add paymentStatus field (default "pending")
- Add paymentRequired field (default true)
- Add bufferTimeAfter field
- Add relations: slot, payments

#### [x] 1.8 Generate and run migrations

- Generate Prisma migration files for Application database:
  ```bash
  npx prisma migrate dev --name appointment_scheduling_enhancement --schema=./packages/database/prisma/application/schema.prisma
  ```
- Review migration SQL in `packages/database/prisma/application/migrations/`
- Run migrations on development database
- Verify schema changes in Application database only
- **IMPORTANT**: Ensure no changes leak into Management or Diagnostic databases

---

## Phase 2: Service Layer Implementation

### [x] 2. Implement ScheduleService

Create service for managing doctor schedules

#### [x] 2.1 Create ScheduleService class

- Create file: `packages/services/src/schedule-service.ts`
- Implement upsertSchedule method
- Implement getSchedule method
- Implement setAvailability method
- Implement getAvailability method
- Implement isAvailable method
- Add error handling and validation

#### [x] 2.2 Write unit tests for ScheduleService

- Test schedule creation
- Test schedule updates
- Test availability overrides
- Test availability checks
- Test edge cases (invalid times, overlapping schedules)

### [x] 3. Implement SlotGenerationService

Create service for generating and managing appointment slots

#### [x] 3.1 Create SlotGenerationService class

- Create file: `packages/services/src/slot-generation-service.ts`
- Implement generateSlots method
- Implement getAvailableSlots method
- Implement blockSlot method
- Implement releaseSlot method
- Implement regenerateSlots method
- Add slot generation algorithm (respects breaks, buffer time)

#### [x] 3.2 Write unit tests for SlotGenerationService

- Test slot generation for various schedules
- Test break time exclusion
- Test buffer time application
- Test availability override handling
- Test slot blocking and releasing

### [x] 4. Implement BookingService

Create service for appointment booking with slot validation

#### [x] 4.1 Create BookingService class

- Create file: `packages/services/src/booking-service.ts`
- Implement bookAppointment method (with slot validation)
- Implement rescheduleAppointment method
- Implement cancelAppointment method
- Implement checkConflicts method
- Add transaction handling for atomic operations

#### [x] 4.2 Write unit tests for BookingService

- Test successful booking
- Test conflict detection
- Test double-booking prevention
- Test rescheduling
- Test cancellation and slot release

### [x] 5. Implement PaymentService

Create service for payment processing

#### [x] 5.1 Create PaymentService class

- Create file: `packages/services/src/payment-service.ts`
- Implement calculateFees method
- Implement recordPayment method
- Implement processRefund method
- Implement generateReceipt method
- Implement getPaymentStatus method

#### [x] 5.2 Write unit tests for PaymentService

- Test fee calculation
- Test payment recording
- Test partial payments
- Test refund processing
- Test receipt generation

---

## Phase 3: API Endpoints

### [x] 6. Doctor Schedule API

Create API endpoints for schedule management

#### [x] 6.1 Create POST /api/doctors/[id]/schedule

- Create route file: `apps/tenant/app/api/doctors/[id]/schedule/route.ts`
- Implement POST handler for creating/updating schedule
- Add request validation
- Add authorization (admin/doctor only)
- Return created/updated schedule

#### [x] 6.2 Create GET /api/doctors/[id]/schedule

- Implement GET handler for fetching schedule
- Add query parameters for date filtering
- Return schedule with breaks and availability

#### [x] 6.3 Write API tests for schedule endpoints

- Test schedule creation
- Test schedule retrieval
- Test authorization
- Test validation errors

### [x] 7. Availability API

Create API endpoints for availability management

#### [x] 7.1 Create POST /api/doctors/[id]/availability

- Create route file: `apps/tenant/app/api/doctors/[id]/availability/route.ts`
- Implement POST handler for setting availability overrides
- Add validation for date and time ranges
- Add authorization

#### [x] 7.2 Create GET /api/doctors/[id]/availability

- Implement GET handler for fetching availability
- Add date range query parameters
- Return availability overrides

#### [x] 7.3 Write API tests for availability endpoints

- Test availability override creation
- Test availability retrieval
- Test date range filtering

### [x] 8. Slot Management API

Create API endpoints for slot operations

#### [x] 8.1 Create GET /api/appointments/slots

- Create route file: `apps/tenant/app/api/appointments/slots/route.ts`
- Implement GET handler for fetching available slots
- Add query parameters: doctorId, date, duration
- Return available slots with status

#### [x] 8.2 Create POST /api/appointments/slots/generate

- Implement POST handler for generating slots (admin only)
- Add validation for date range
- Trigger slot generation service
- Return generation summary

#### [x] 8.3 Write API tests for slot endpoints

- Test slot retrieval
- Test slot filtering
- Test slot generation
- Test authorization

### [x] 9. Enhanced Appointment Booking API

Update appointment booking with slot and payment support

#### [x] 9.1 Create POST /api/appointments/book

- Create route file: `apps/tenant/app/api/appointments/book/route.ts`
- Add slotId to request body
- Add payment object to request body
- Implement slot validation
- Implement payment processing
- Return appointment with payment details

#### [x] 9.2 Create POST /api/appointments/[id]/reschedule

- Create route file: `apps/tenant/app/api/appointments/[id]/reschedule/route.ts`
- Implement reschedule handler
- Validate new slot availability
- Release old slot, book new slot
- Handle payment adjustments if needed

#### [x] 9.3 Update DELETE /api/appointments/[id]

- Update cancellation logic to release slot
- Handle refund processing
- Update appointment and payment status

#### [x] 9.4 Write API tests for booking endpoints

- Test booking with slot and payment
- Test rescheduling
- Test cancellation with refund
- Test validation errors

### [x] 10. Payment API

Create API endpoints for payment operations

#### [x] 10.1 Create POST /api/appointments/[id]/payment

- Create route file: `apps/tenant/app/api/appointments/[id]/payment/route.ts`
- Implement payment recording handler
- Add validation for payment method and amount
- Generate receipt number
- Return payment details with receipt

#### [x] 10.2 Create GET /api/appointments/[id]/payment

- Implement GET handler for payment details
- Return payment history and status
- Include receipt information

#### [x] 10.3 Create POST /api/appointments/[id]/payment/refund

- Implement refund handler
- Validate refund amount and reason
- Process refund through payment service
- Update payment status

#### [x] 10.4 Write API tests for payment endpoints

- Test payment recording
- Test payment retrieval
- Test refund processing
- Test validation

---

## Phase 4: Frontend Components

### [x] 11. Enhanced Appointment Booking Dialog

Update appointment booking with slot selection and payment

#### [x] 11.1 Create SlotSelectionStep component

- Create file: `apps/tenant/components/appointments/slot-selection-step.tsx`
- Display available slots in grid/list format
- Highlight selected slot
- Show slot status (available, booked, blocked)
- Add time filtering (morning, afternoon, evening)

#### [x] 11.2 Create PaymentStep component

- Create file: `apps/tenant/components/appointments/payment-step.tsx`
- Display fee breakdown
- Payment method selector
- Payment amount input
- Transaction ID input (for card/UPI)
- Receipt preview

#### [ ]\* 11.3 Update NewAppointmentDialog

- Update file: `apps/tenant/components/appointments/new-appointment-dialog.tsx`
- Add multi-step wizard (Doctor → Date → Slot → Details → Payment)
- Integrate SlotSelectionStep
- Integrate PaymentStep

#### [ ]\* 11.4 Create SlotCalendarView component

- Create file: `apps/tenant/components/appointments/slot-calendar-view.tsx`
- Display calendar with available slots
- Color-code slots by status
- Click to select slot
- Show slot details on hover

### [ ]\* 12. Doctor Schedule Management UI

Create interface for managing doctor schedules

#### [ ]\* 12.1 Create DoctorScheduleManager component

- Create file: `apps/tenant/components/appointments/doctor-schedule-manager.tsx`
- Weekly schedule editor
- Day-wise time configuration
- Break time configuration
- Slot duration and buffer time settings

#### [ ]\* 12.2 Create AvailabilityCalendar component

- Create file: `apps/tenant/components/appointments/availability-calendar.tsx`
- Calendar view for marking unavailable dates
- Click to toggle availability
- Add reason for unavailability
- View upcoming exceptions

#### [ ]\* 12.3 Create ScheduleExceptionsList component

- Create file: `apps/tenant/components/appointments/schedule-exceptions-list.tsx`
- List of upcoming unavailability
- Edit/delete exceptions
- Filter by date range

### [ ]\* 13. Payment Management UI

Create interface for payment operations

#### [ ]\* 13.1 Create PaymentForm component

- Create file: `apps/tenant/components/payments/payment-form.tsx`
- Fee breakdown display
- Payment method selector
- Amount input with validation
- Transaction details input
- Submit payment

#### [ ]\* 13.2 Create PaymentHistory component

- Create file: `apps/tenant/components/payments/payment-history.tsx`
- List of payments for appointment
- Payment status badges
- Receipt download links
- Refund actions

#### [ ]\* 13.3 Create ReceiptViewer component

- Create file: `apps/tenant/components/payments/receipt-viewer.tsx`
- Display receipt details
- Print functionality
- Download as PDF

### [ ]\* 14. Update Existing Components

Update existing appointment components

#### [ ]\* 14.1 Update AppointmentsTable

- Update file: `apps/tenant/components/appointments/appointments-table.tsx`
- Add payment status column
- Add slot information
- Add payment actions (view, refund)

#### [ ]\* 14.2 Update AppointmentDetailsDialog

- Update file: `apps/tenant/components/appointments/appointment-details-dialog.tsx`
- Display slot information
- Display payment details
- Add reschedule action
- Add payment actions

#### [ ]\* 14.3 Update AppointmentCalendar

- Update file: `apps/tenant/components/appointments/appointment-calendar.tsx`
- Show slot availability
- Color-code by payment status
- Click to view slot details

---

## Phase 5: Validation & Hooks

### [x] 15. Create Validation Schemas

Create Zod schemas for request validation

#### [x] 15.1 Create schedule validation schemas

- Implemented in API routes with Zod
- Schema for creating schedule
- Schema for updating schedule
- Schema for availability override

#### [x] 15.2 Create slot validation schemas

- Implemented in API routes with Zod
- Schema for slot generation
- Schema for slot filtering

#### [x] 15.3 Create payment validation schemas

- Implemented in API routes with Zod
- Schema for payment recording
- Schema for refund processing
- Validate payment amounts and methods

#### [x] 15.4 Update appointment validation schemas

- Implemented in API routes with Zod
- Add slotId validation
- Add payment validation
- Update booking schema

### [x] 16. Create React Hooks

Create custom hooks for data fetching

#### [x] 16.1 Create useSchedule hook

- Create file: `apps/tenant/lib/hooks/use-schedule.ts`
- Fetch doctor schedule
- Create/update schedule
- Handle loading and error states

#### [x] 16.2 Create useSlots hook

- Create file: `apps/tenant/lib/hooks/use-slots.ts`
- Fetch available slots
- Filter slots by criteria
- Handle real-time updates

#### [x] 16.3 Create usePayment hook

- Create file: `apps/tenant/lib/hooks/use-payment.ts`
- Fetch payment details
- Record payment
- Process refund
- Handle payment status
- Add step navigation
- Add form state management

#### [ ] 11.4 Create SlotCalendarView component

- Create file: `apps/tenant/components/appointments/slot-calendar-view.tsx`
- Display calendar with available slots
- Color-code slots by status
- Click to select slot
- Show slot details on hover

### [ ] 12. Doctor Schedule Management UI

Create interface for managing doctor schedules

#### [ ] 12.1 Create DoctorScheduleManager component

- Create file: `apps/tenant/components/appointments/doctor-schedule-manager.tsx`
- Weekly schedule editor
- Day-wise time configuration
- Break time configuration
- Slot duration and buffer time settings

#### [ ] 12.2 Create AvailabilityCalendar component

- Create file: `apps/tenant/components/appointments/availability-calendar.tsx`
- Calendar view for marking unavailable dates
- Click to toggle availability
- Add reason for unavailability
- View upcoming exceptions

#### [ ] 12.3 Create ScheduleExceptionsList component

- Create file: `apps/tenant/components/appointments/schedule-exceptions-list.tsx`
- List of upcoming unavailability
- Edit/delete exceptions
- Filter by date range

### [ ] 13. Payment Management UI

Create interface for payment operations

#### [ ] 13.1 Create PaymentForm component

- Create file: `apps/tenant/components/payments/payment-form.tsx`
- Fee breakdown display
- Payment method selector
- Amount input with validation
- Transaction details input
- Submit payment

#### [ ] 13.2 Create PaymentHistory component

- Create file: `apps/tenant/components/payments/payment-history.tsx`
- List of payments for appointment
- Payment status badges
- Receipt download links
- Refund actions

#### [ ] 13.3 Create ReceiptViewer component

- Create file: `apps/tenant/components/payments/receipt-viewer.tsx`
- Display receipt details
- Print functionality
- Download as PDF

### [ ] 14. Update Existing Components

Update existing appointment components

#### [ ] 14.1 Update AppointmentsTable

- Update file: `apps/tenant/components/appointments/appointments-table.tsx`
- Add payment status column
- Add slot information
- Add payment actions (view, refund)

#### [ ] 14.2 Update AppointmentDetailsDialog

- Update file: `apps/tenant/components/appointments/appointment-details-dialog.tsx`
- Display slot information
- Display payment details
- Add reschedule action
- Add payment actions

#### [ ] 14.3 Update AppointmentCalendar

- Update file: `apps/tenant/components/appointments/appointment-calendar.tsx`
- Show slot availability
- Color-code by payment status
- Click to view slot details

---

## Phase 5: Validation & Hooks

### [ ] 15. Create Validation Schemas

Create Zod schemas for request validation

#### [ ] 15.1 Create schedule validation schemas

- Create file: `apps/tenant/lib/validations/schedule.ts`
- Schema for creating schedule
- Schema for updating schedule
- Schema for availability override

#### [ ] 15.2 Create slot validation schemas

- Create file: `apps/tenant/lib/validations/slot.ts`
- Schema for slot generation
- Schema for slot filtering

#### [ ] 15.3 Create payment validation schemas

- Create file: `apps/tenant/lib/validations/payment.ts`
- Schema for payment recording
- Schema for refund processing
- Validate payment amounts and methods

#### [ ] 15.4 Update appointment validation schemas

- Update file: `apps/tenant/lib/validations/appointment.ts`
- Add slotId validation
- Add payment validation
- Update booking schema

### [ ] 16. Create React Hooks

Create custom hooks for data fetching

#### [ ] 16.1 Create useSchedule hook

- Create file: `apps/tenant/lib/hooks/use-schedule.ts`
- Fetch doctor schedule
- Create/update schedule
- Handle loading and error states

#### [ ] 16.2 Create useSlots hook

- Create file: `apps/tenant/lib/hooks/use-slots.ts`
- Fetch available slots
- Filter slots by criteria
- Handle real-time updates

#### [ ] 16.3 Create usePayment hook

- Create file: `apps/tenant/lib/hooks/use-payment.ts`
- Fetch payment details
- Record payment
- Process refund
- Handle payment status

---

## Phase 6: Seed Data & Utilities

### [ ] 17. Create Seed Scripts

Create scripts to populate initial data

#### [ ] 17.1 Create seed-schedules script

- Create file: `apps/tenant/scripts/seed-schedules.ts`
- Generate default schedules for existing doctors
- Set standard working hours (9 AM - 5 PM)
- Set default slot duration (30 minutes)

#### [ ] 17.2 Create seed-payment-methods script

- Create file: `apps/tenant/scripts/seed-payment-methods.ts`
- Create default payment methods (cash, card, UPI)
- Set default configurations
- Enable all methods

#### [ ] 17.3 Create generate-slots script

- Create file: `apps/tenant/scripts/generate-slots.ts`
- Generate slots for all doctors
- Generate for next 90 days
- Can be run as cron job

### [ ] 18. Create Utility Functions

Create helper functions

#### [ ] 18.1 Create time utilities

- Create file: `apps/tenant/lib/utils/time-utils.ts`
- parseTime function
- formatTime function
- addMinutes function
- isTimeInRange function

#### [ ] 18.2 Create slot utilities

- Create file: `apps/tenant/lib/utils/slot-utils.ts`
- generateSlotTimes function
- checkSlotOverlap function
- calculateSlotDuration function

#### [ ] 18.3 Create payment utilities

- Create file: `apps/tenant/lib/utils/payment-utils.ts`
- calculateFees function
- formatCurrency function
- generateReceiptNumber function

---

## Phase 7: Testing

### [ ] 19. Write Property-Based Tests

Implement correctness properties

#### [ ] 19.1 Property: No Double Booking

**Validates: Requirements 2.2**

- Test that a slot can only be booked once
- Test concurrent booking attempts
- Verify slot status after booking

#### [ ] 19.2 Property: Slot Availability Consistency

**Validates: Requirements 2.1**

- Test that slots respect schedule
- Test that slots exclude break times
- Test that slots respect availability overrides

#### [ ] 19.3 Property: Payment Amount Accuracy

**Validates: Requirements 3.1, 3.2**

- Test that payment amount matches calculated fees
- Test fee breakdown accuracy
- Test discount application

#### [ ] 19.4 Property: Buffer Time Enforcement

**Validates: Requirements 2.3**

- Test that buffer time is maintained between slots
- Test that buffer time is configurable
- Test slot generation with various buffer times

#### [ ] 19.5 Property: Slot Release on Cancellation

**Validates: Requirements 2.2**

- Test that cancelled appointments release slots
- Test that slot status is updated correctly
- Test that slot can be rebooked after release

### [ ] 20. Write Integration Tests

Test end-to-end workflows

#### [ ] 20.1 Test complete booking flow

- Test booking with slot selection and payment
- Verify slot is marked as booked
- Verify payment is recorded
- Verify appointment is created

#### [ ] 20.2 Test rescheduling flow

- Test rescheduling to new slot
- Verify old slot is released
- Verify new slot is booked
- Verify payment adjustment if needed

#### [ ] 20.3 Test cancellation flow

- Test appointment cancellation
- Verify slot is released
- Verify refund is processed
- Verify appointment status is updated

#### [ ] 20.4 Test schedule management flow

- Test creating doctor schedule
- Test generating slots from schedule
- Test updating schedule and regenerating slots
- Test availability overrides

---

## Phase 8: Documentation & Deployment

### [ ] 21. Create Documentation

Document the new features

#### [ ] 21.1 Create user guide

- Document how to manage doctor schedules
- Document how to book appointments with slots
- Document how to process payments
- Include screenshots and examples

#### [ ] 21.2 Create API documentation

- Document all new API endpoints
- Include request/response examples
- Document error codes
- Create Postman collection

#### [ ] 21.3 Create developer guide

- Document service layer architecture
- Document database schema
- Document slot generation algorithm
- Include code examples

### [ ] 22. Deployment Tasks

Deploy to production

#### [ ] 22.1 Run database migrations

- Backup production Application database (`healthai_shared`)
- Run migrations on Application database:
  ```bash
  npx prisma migrate deploy --schema=./packages/database/prisma/application/schema.prisma
  ```
- Verify schema changes in Application database
- **DO NOT** run migrations on Management or Diagnostic databases

#### [ ] 22.2 Seed initial data

- Run seed scripts for schedules
- Run seed scripts for payment methods
- Generate initial slots for all doctors

#### [ ] 22.3 Deploy backend changes

- Deploy service layer updates
- Deploy API endpoints
- Verify API functionality

#### [ ] 22.4 Deploy frontend changes

- Deploy updated components
- Deploy new UI features
- Verify UI functionality

#### [ ] 22.5 Monitor and verify

- Monitor error logs
- Monitor API performance
- Monitor booking success rates
- Gather user feedback

---

## Phase 9: Optional Enhancements

### [ ]\* 23. Advanced Features

Optional features for future implementation

#### [ ]\* 23.1 Automated slot generation cron job

- Create cron job to generate slots daily
- Generate slots for next 90 days
- Clean up old slots

#### [ ]\* 23.2 Waitlist management

- Allow patients to join waitlist for fully booked slots
- Notify waitlist patients when slot becomes available
- Auto-book from waitlist

#### [ ]\* 23.3 SMS/Email notifications

- Send booking confirmation
- Send payment receipt
- Send appointment reminders
- Send rescheduling notifications

#### [ ]\* 23.4 Online payment gateway integration

- Integrate Razorpay/Stripe
- Process online payments
- Handle payment webhooks
- Auto-generate receipts

#### [ ]\* 23.5 Analytics dashboard

- Track booking rates
- Track payment collection rates
- Track slot utilization
- Track no-show rates

#### [ ]\* 23.6 Mobile-responsive optimizations

- Optimize slot selection for mobile
- Optimize payment form for mobile
- Add touch gestures for calendar

---

## Summary

**Total Tasks:** 22 main tasks (+ 6 optional)
**Estimated Timeline:** 4-6 weeks
**Priority:** High (Core functionality enhancement)

**Dependencies:**

- Prisma ORM
- Payment gateway account (for online payments)
- Notification service (for SMS/Email)

**Risk Mitigation:**

- Implement in phases with testing at each phase
- Use feature flags for gradual rollout
- Maintain backward compatibility with existing appointments
- Provide migration path for existing data
