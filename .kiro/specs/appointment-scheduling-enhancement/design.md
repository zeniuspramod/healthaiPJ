# Appointment Scheduling Enhancement - Design Document

## 1. Architecture Overview

### 1.1 System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Layer                           │
├─────────────────────────────────────────────────────────────┤
│  - Appointment Booking Dialog (Enhanced)                     │
│  - Doctor Schedule Management UI                             │
│  - Slot Selection Calendar                                   │
│  - Payment Collection Form                                   │
│  - Availability Calendar View                                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      API Layer                               │
├─────────────────────────────────────────────────────────────┤
│  - Doctor Schedule API                                       │
│  - Slot Availability API                                     │
│  - Appointment Booking API (Enhanced)                        │
│  - Payment Processing API                                    │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                             │
├─────────────────────────────────────────────────────────────┤
│  - ScheduleService: Manage doctor schedules                  │
│  - SlotGenerationService: Generate available slots           │
│  - BookingService: Handle appointment booking                │
│  - PaymentService: Process payments                          │
│  - ConflictDetectionService: Prevent double-booking          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Database Layer                            │
├─────────────────────────────────────────────────────────────┤
│  - DoctorSchedule, DoctorAvailability                        │
│  - AppointmentSlot, Appointment (Enhanced)                   │
│  - AppointmentPayment, PaymentMethod                         │
└─────────────────────────────────────────────────────────────┘
```

## 2. Database Schema Design

### 2.0 Database Location

**All schema changes will be made to the Application Database**

- **Schema File**: `packages/database/prisma/application/schema.prisma`
- **Database**: `healthai_shared` (shared deployment) or tenant-specific isolated database
- **Environment Variable**: `APPLICATION_DATABASE_URL`
- **Migration Command**:
  ```bash
  npx prisma migrate dev --name appointment_scheduling_enhancement --schema=./prisma/application/schema.prisma
  ```

**Why Application Database?**

- Appointments are tenant-specific clinical data
- Doctor schedules are tenant-specific operational data
- Payment records are tenant-specific financial data
- All related to hospital/clinic operations (not platform management or diagnostic center)

### 2.1 New Models

#### DoctorSchedule

```prisma
model DoctorSchedule {
  id                String   @id @default(cuid())
  tenantId          String
  doctorId          String

  // Weekly Schedule
  dayOfWeek         Int      // 0=Sunday, 1=Monday, ..., 6=Saturday
  startTime         String   // "09:00"
  endTime           String   // "17:00"
  slotDuration      Int      // minutes (15, 30, 45, 60)
  bufferTime        Int      @default(0) // minutes between appointments

  // Break Times
  breakStartTime    String?  // "13:00"
  breakEndTime      String?  // "14:00"

  // Status
  isActive          Boolean  @default(true)
  effectiveFrom     DateTime @default(now())
  effectiveUntil    DateTime?

  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  doctor            User     @relation("DoctorSchedules", fields: [doctorId], references: [id], onDelete: Cascade)

  @@unique([doctorId, dayOfWeek, effectiveFrom])
  @@index([tenantId])
  @@index([doctorId])
  @@index([dayOfWeek])
  @@map("doctor_schedules")
}
```

#### DoctorAvailability

```prisma
model DoctorAvailability {
  id                String   @id @default(cuid())
  tenantId          String
  doctorId          String

  // Specific Date Override
  date              DateTime @db.Date
  isAvailable       Boolean  @default(true)

  // Custom Hours (overrides schedule)
  startTime         String?  // "10:00"
  endTime           String?  // "15:00"

  // Reason
  reason            String?  // "Holiday", "Conference", "Emergency Leave"
  notes             String?  @db.Text

  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  doctor            User     @relation("DoctorAvailabilities", fields: [doctorId], references: [id], onDelete: Cascade)

  @@unique([doctorId, date])
  @@index([tenantId])
  @@index([doctorId])
  @@index([date])
  @@map("doctor_availabilities")
}
```

#### AppointmentSlot

```prisma
model AppointmentSlot {
  id                String    @id @default(cuid())
  tenantId          String
  doctorId          String

  // Slot Details
  date              DateTime  @db.Date
  startTime         String    // "09:00"
  endTime           String    // "09:30"
  duration          Int       // minutes

  // Status
  status            String    @default("available") // available, booked, blocked, buffer

  // Booking Reference
  appointmentId     String?   @unique

  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  doctor            User        @relation("DoctorSlots", fields: [doctorId], references: [id], onDelete: Cascade)
  appointment       Appointment? @relation("SlotAppointment", fields: [appointmentId], references: [id])

  @@unique([doctorId, date, startTime])
  @@index([tenantId])
  @@index([doctorId, date])
  @@index([status])
  @@map("appointment_slots")
}
```

#### AppointmentPayment

```prisma
model AppointmentPayment {
  id                String    @id @default(cuid())
  tenantId          String
  appointmentId     String

  // Payment Details
  amount            Float
  paidAmount        Float     @default(0)
  balanceAmount     Float     @default(0)

  // Payment Method
  paymentMethod     String    // cash, card, upi, insurance, online
  paymentStatus     String    @default("pending") // pending, partial, paid, refunded

  // Transaction Details
  transactionId     String?
  transactionDate   DateTime?

  // Additional Charges
  consultationFee   Float
  registrationFee   Float     @default(0)
  additionalCharges Float     @default(0)
  discount          Float     @default(0)

  // Insurance
  insuranceClaimed  Boolean   @default(false)
  insuranceAmount   Float     @default(0)

  // Refund
  refundAmount      Float     @default(0)
  refundDate        DateTime?
  refundReason      String?

  // Metadata
  notes             String?   @db.Text
  receiptNumber     String?   @unique

  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  createdBy         String

  appointment       Appointment @relation("AppointmentPayments", fields: [appointmentId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@index([appointmentId])
  @@index([paymentStatus])
  @@index([transactionDate])
  @@map("appointment_payments")
}
```

#### PaymentMethodConfig

```prisma
model PaymentMethodConfig {
  id                String   @id @default(cuid())
  tenantId          String

  // Method Details
  method            String   @unique // cash, card, upi, insurance, online
  displayName       String
  isEnabled         Boolean  @default(true)

  // Configuration
  requiresAdvance   Boolean  @default(false)
  minAdvancePercent Int      @default(0)

  // Gateway Config (for online payments)
  gatewayProvider   String?  // razorpay, stripe
  gatewayKey        String?  // Encrypted
  gatewaySecret     String?  // Encrypted

  // Policies
  allowPartialPayment Boolean @default(true)
  cancellationPolicy  Json?
  refundPolicy        Json?

  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@index([tenantId])
  @@map("payment_method_configs")
}
```

### 2.2 Updated Models

#### User (Doctor) - Add Fields

```prisma
// Add to existing User model
consultationFee   Float?   // Default consultation fee
slotDuration      Int      @default(30) // Default slot duration
bufferTime        Int      @default(0)  // Default buffer between appointments
maxDailyAppointments Int?  // Optional limit

// Add relations
schedules         DoctorSchedule[]     @relation("DoctorSchedules")
availabilities    DoctorAvailability[] @relation("DoctorAvailabilities")
slots             AppointmentSlot[]    @relation("DoctorSlots")
```

#### Appointment - Add Fields

```prisma
// Add to existing Appointment model
slotId            String?  // Reference to booked slot
paymentStatus     String   @default("pending") // pending, partial, paid
paymentRequired   Boolean  @default(true)
bufferTimeAfter   Int      @default(0) // Buffer time in minutes

// Add relations
slot              AppointmentSlot? @relation("SlotAppointment")
payments          AppointmentPayment[] @relation("AppointmentPayments")
```

## 3. API Design

### 3.1 Doctor Schedule Management

#### POST /api/doctors/[id]/schedule

Create or update doctor schedule

```typescript
Request:
{
  schedules: [
    {
      dayOfWeek: 1, // Monday
      startTime: "09:00",
      endTime: "17:00",
      slotDuration: 30,
      bufferTime: 5,
      breakStartTime: "13:00",
      breakEndTime: "14:00"
    }
  ]
}

Response:
{
  success: true,
  schedules: [...],
  message: "Schedule updated successfully"
}
```

#### GET /api/doctors/[id]/schedule

Get doctor schedule

```typescript
Response:
{
  doctorId: "...",
  schedules: [
    {
      dayOfWeek: 1,
      startTime: "09:00",
      endTime: "17:00",
      slotDuration: 30,
      bufferTime: 5,
      breaks: [{ start: "13:00", end: "14:00" }]
    }
  ]
}
```

### 3.2 Availability Management

#### POST /api/doctors/[id]/availability

Set availability override for specific dates

```typescript
Request:
{
  date: "2026-02-15",
  isAvailable: false,
  reason: "Conference",
  notes: "Attending medical conference"
}

Response:
{
  success: true,
  availability: {...}
}
```

#### GET /api/doctors/[id]/availability

Get availability overrides

```typescript
Query: ?startDate=2026-02-01&endDate=2026-02-28

Response:
{
  availabilities: [
    {
      date: "2026-02-15",
      isAvailable: false,
      reason: "Conference"
    }
  ]
}
```

### 3.3 Slot Management

#### GET /api/appointments/slots

Get available slots

```typescript
Query:
?doctorId=xxx
&date=2026-02-15
&duration=30

Response:
{
  date: "2026-02-15",
  doctor: {...},
  slots: [
    {
      id: "slot_1",
      startTime: "09:00",
      endTime: "09:30",
      status: "available"
    },
    {
      id: "slot_2",
      startTime: "09:30",
      endTime: "10:00",
      status: "booked"
    }
  ]
}
```

#### POST /api/appointments/slots/generate

Generate slots for date range (admin only)

```typescript
Request:
{
  doctorId: "xxx",
  startDate: "2026-02-01",
  endDate: "2026-02-28"
}

Response:
{
  success: true,
  slotsGenerated: 240,
  message: "Slots generated successfully"
}
```

### 3.4 Enhanced Appointment Booking

#### POST /api/appointments/book

Book appointment with payment

```typescript
Request:
{
  patientId: "xxx",
  doctorId: "xxx",
  slotId: "xxx",
  type: "consultation",
  reasonForVisit: "Annual checkup",
  notes: "...",
  payment: {
    method: "card",
    amount: 500,
    paidAmount: 500,
    transactionId: "txn_123"
  }
}

Response:
{
  success: true,
  appointment: {...},
  payment: {...},
  receiptNumber: "RCP-2026-001"
}
```

#### POST /api/appointments/[id]/reschedule

Reschedule appointment

```typescript
Request:
{
  newSlotId: "xxx",
  reason: "Patient request",
  adjustPayment: false
}

Response:
{
  success: true,
  appointment: {...},
  oldSlot: {...},
  newSlot: {...}
}
```

### 3.5 Payment Management

#### POST /api/appointments/[id]/payment

Record payment for appointment

```typescript
Request:
{
  amount: 500,
  method: "cash",
  transactionId: "txn_123",
  notes: "Full payment received"
}

Response:
{
  success: true,
  payment: {...},
  receiptNumber: "RCP-2026-001"
}
```

#### GET /api/appointments/[id]/payment

Get payment details

```typescript
Response:
{
  appointmentId: "xxx",
  totalAmount: 500,
  paidAmount: 500,
  balanceAmount: 0,
  status: "paid",
  payments: [
    {
      amount: 500,
      method: "cash",
      date: "2026-02-15T10:00:00Z"
    }
  ]
}
```

## 4. Service Layer Design

### 4.1 ScheduleService

```typescript
class ScheduleService {
  // Create/update doctor schedule
  async upsertSchedule(
    doctorId: string,
    schedules: ScheduleInput[],
  ): Promise<DoctorSchedule[]>;

  // Get doctor schedule
  async getSchedule(doctorId: string): Promise<DoctorSchedule[]>;

  // Set availability override
  async setAvailability(
    doctorId: string,
    date: Date,
    availability: AvailabilityInput,
  ): Promise<DoctorAvailability>;

  // Get availability for date range
  async getAvailability(
    doctorId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<DoctorAvailability[]>;

  // Check if doctor is available on specific date/time
  async isAvailable(
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string,
  ): Promise<boolean>;
}
```

### 4.2 SlotGenerationService

```typescript
class SlotGenerationService {
  // Generate slots for doctor for date range
  async generateSlots(
    doctorId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<AppointmentSlot[]>;

  // Get available slots for doctor on date
  async getAvailableSlots(
    doctorId: string,
    date: Date,
    duration?: number,
  ): Promise<AppointmentSlot[]>;

  // Block slot
  async blockSlot(slotId: string, reason: string): Promise<AppointmentSlot>;

  // Release slot
  async releaseSlot(slotId: string): Promise<AppointmentSlot>;

  // Regenerate slots (when schedule changes)
  async regenerateSlots(
    doctorId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<void>;
}
```

### 4.3 BookingService

```typescript
class BookingService {
  // Book appointment with slot validation
  async bookAppointment(
    data: BookingInput,
  ): Promise<{ appointment: Appointment; slot: AppointmentSlot }>;

  // Reschedule appointment
  async rescheduleAppointment(
    appointmentId: string,
    newSlotId: string,
  ): Promise<Appointment>;

  // Cancel appointment and release slot
  async cancelAppointment(appointmentId: string, reason: string): Promise<void>;

  // Check for conflicts
  async checkConflicts(
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string,
  ): Promise<boolean>;
}
```

### 4.4 PaymentService

```typescript
class PaymentService {
  // Calculate appointment fees
  async calculateFees(
    doctorId: string,
    appointmentType: string,
  ): Promise<FeeBreakdown>;

  // Record payment
  async recordPayment(
    appointmentId: string,
    payment: PaymentInput,
  ): Promise<AppointmentPayment>;

  // Process refund
  async processRefund(
    paymentId: string,
    amount: number,
    reason: string,
  ): Promise<AppointmentPayment>;

  // Generate receipt
  async generateReceipt(paymentId: string): Promise<string>;

  // Get payment status
  async getPaymentStatus(appointmentId: string): Promise<PaymentStatus>;
}
```

## 5. Frontend Components

### 5.1 Enhanced Appointment Booking Dialog

```typescript
<EnhancedAppointmentDialog>
  <Step1_SelectDoctor />
  <Step2_SelectDate />
  <Step3_SelectSlot />
  <Step4_PatientDetails />
  <Step5_Payment />
  <Step6_Confirmation />
</EnhancedAppointmentDialog>
```

### 5.2 Doctor Schedule Manager

```typescript
<DoctorScheduleManager doctorId={doctorId}>
  <WeeklyScheduleEditor />
  <AvailabilityCalendar />
  <ExceptionsList />
</DoctorScheduleManager>
```

### 5.3 Slot Selection Calendar

```typescript
<SlotSelectionCalendar
  doctorId={doctorId}
  date={selectedDate}
  onSlotSelect={handleSlotSelect}
>
  <TimeSlotGrid />
  <AvailabilityLegend />
</SlotSelectionCalendar>
```

### 5.4 Payment Collection Form

```typescript
<PaymentForm
  amount={totalAmount}
  onPaymentComplete={handlePayment}
>
  <FeeBreakdown />
  <PaymentMethodSelector />
  <PaymentInput />
  <ReceiptPreview />
</PaymentForm>
```

## 6. Business Logic

### 6.1 Slot Generation Algorithm

```typescript
function generateSlots(
  schedule: DoctorSchedule,
  date: Date,
): AppointmentSlot[] {
  const slots: AppointmentSlot[] = [];

  // 1. Get schedule for day of week
  const daySchedule = schedule.find((s) => s.dayOfWeek === date.getDay());
  if (!daySchedule) return slots;

  // 2. Check availability override
  const availability = getAvailability(doctorId, date);
  if (availability && !availability.isAvailable) return slots;

  // 3. Use override hours if available
  const startTime = availability?.startTime || daySchedule.startTime;
  const endTime = availability?.endTime || daySchedule.endTime;

  // 4. Generate slots
  let currentTime = parseTime(startTime);
  const end = parseTime(endTime);

  while (currentTime < end) {
    // Skip break time
    if (isBreakTime(currentTime, daySchedule)) {
      currentTime = addMinutes(currentTime, daySchedule.slotDuration);
      continue;
    }

    // Create slot
    const slot = {
      date,
      startTime: formatTime(currentTime),
      endTime: formatTime(addMinutes(currentTime, daySchedule.slotDuration)),
      duration: daySchedule.slotDuration,
      status: "available",
    };
    slots.push(slot);

    // Add buffer time
    currentTime = addMinutes(
      currentTime,
      daySchedule.slotDuration + daySchedule.bufferTime,
    );
  }

  return slots;
}
```

### 6.2 Conflict Detection

```typescript
async function checkConflicts(
  doctorId: string,
  slotId: string,
): Promise<boolean> {
  // 1. Check if slot is already booked
  const slot = await getSlot(slotId);
  if (slot.status !== "available") return true;

  // 2. Check for overlapping appointments
  const overlapping = await prisma.appointment.findFirst({
    where: {
      doctorId,
      appointmentDate: slot.date,
      OR: [
        {
          AND: [
            { appointmentDate: { gte: slot.startTime } },
            { appointmentDate: { lt: slot.endTime } },
          ],
        },
      ],
    },
  });

  return !!overlapping;
}
```

### 6.3 Payment Calculation

```typescript
function calculateFees(doctor: User, appointmentType: string): FeeBreakdown {
  const consultationFee = doctor.consultationFee || 500;
  const registrationFee = appointmentType === "first-visit" ? 100 : 0;
  const additionalCharges = 0;
  const discount = 0;

  const subtotal = consultationFee + registrationFee + additionalCharges;
  const total = subtotal - discount;

  return {
    consultationFee,
    registrationFee,
    additionalCharges,
    discount,
    subtotal,
    total,
  };
}
```

## 7. Correctness Properties

### Property 1: No Double Booking

**Validates: Requirements 2.2**

```typescript
// Property: A slot can only be booked by one appointment at a time
property("no_double_booking", async () => {
  const slot = await generateSlot();
  const appointment1 = await bookAppointment(slot.id);
  const appointment2 = await bookAppointment(slot.id);

  // Second booking should fail
  expect(appointment2).toBeNull();

  // Slot should be marked as booked
  const updatedSlot = await getSlot(slot.id);
  expect(updatedSlot.status).toBe("booked");
  expect(updatedSlot.appointmentId).toBe(appointment1.id);
});
```

### Property 2: Slot Availability Consistency

**Validates: Requirements 2.1**

```typescript
// Property: Available slots must respect doctor schedule and availability
property("slot_availability_consistency", async () => {
  const doctor = await createDoctor();
  const schedule = await createSchedule(doctor.id, {
    dayOfWeek: 1, // Monday
    startTime: "09:00",
    endTime: "17:00",
    slotDuration: 30,
  });

  const monday = getNextMonday();
  const slots = await getAvailableSlots(doctor.id, monday);

  // All slots should be within working hours
  slots.forEach((slot) => {
    expect(slot.startTime).toBeGreaterThanOrEqual("09:00");
    expect(slot.endTime).toBeLessThanOrEqual("17:00");
  });

  // Slots should not overlap break times
  const breakSlots = slots.filter(
    (s) =>
      s.startTime >= schedule.breakStartTime &&
      s.endTime <= schedule.breakEndTime,
  );
  expect(breakSlots).toHaveLength(0);
});
```

### Property 3: Payment Amount Accuracy

**Validates: Requirements 3.1, 3.2**

```typescript
// Property: Payment amount must match calculated fees
property("payment_amount_accuracy", async () => {
  const doctor = await createDoctor({ consultationFee: 500 });
  const appointment = await createAppointment(doctor.id);

  const fees = await calculateFees(doctor.id, appointment.type);
  const payment = await recordPayment(appointment.id, {
    amount: fees.total,
    method: "cash",
  });

  expect(payment.amount).toBe(fees.total);
  expect(payment.consultationFee).toBe(500);
});
```

### Property 4: Buffer Time Enforcement

**Validates: Requirements 2.3**

```typescript
// Property: Buffer time must be maintained between appointments
property("buffer_time_enforcement", async () => {
  const doctor = await createDoctor();
  const schedule = await createSchedule(doctor.id, {
    slotDuration: 30,
    bufferTime: 10,
  });

  const slots = await generateSlots(doctor.id, new Date());

  // Check that consecutive slots have buffer time
  for (let i = 0; i < slots.length - 1; i++) {
    const currentEnd = parseTime(slots[i].endTime);
    const nextStart = parseTime(slots[i + 1].startTime);
    const gap = nextStart - currentEnd;

    expect(gap).toBeGreaterThanOrEqual(schedule.bufferTime);
  }
});
```

### Property 5: Slot Release on Cancellation

**Validates: Requirements 2.2**

```typescript
// Property: Cancelled appointments must release their slots
property("slot_release_on_cancellation", async () => {
  const slot = await generateSlot();
  const appointment = await bookAppointment(slot.id);

  // Slot should be booked
  expect(slot.status).toBe("booked");

  // Cancel appointment
  await cancelAppointment(appointment.id);

  // Slot should be available again
  const releasedSlot = await getSlot(slot.id);
  expect(releasedSlot.status).toBe("available");
  expect(releasedSlot.appointmentId).toBeNull();
});
```

## 8. Migration Strategy

### Phase 1: Database Schema

1. Create new tables (DoctorSchedule, DoctorAvailability, AppointmentSlot, AppointmentPayment, PaymentMethodConfig)
2. Add new fields to User and Appointment tables
3. Run migrations

### Phase 2: Seed Initial Data

1. Create default schedules for existing doctors
2. Generate slots for next 90 days
3. Configure default payment methods

### Phase 3: Backend Implementation

1. Implement service layer
2. Create API endpoints
3. Add validation and error handling

### Phase 4: Frontend Implementation

1. Update appointment booking dialog
2. Create schedule management UI
3. Implement slot selection calendar
4. Add payment collection form

### Phase 5: Testing & Deployment

1. Unit tests for services
2. Integration tests for APIs
3. Property-based tests
4. User acceptance testing
5. Gradual rollout

## 9. Security Considerations

- Payment information encryption at rest
- PCI DSS compliance for card payments
- Role-based access control for schedule management
- Audit logging for all payment transactions
- Rate limiting on booking endpoints
- CSRF protection on payment forms
- Input validation and sanitization

## 10. Performance Optimization

- Cache generated slots for 24 hours
- Index on (doctorId, date, status) for slot queries
- Batch slot generation for multiple doctors
- Lazy load appointment details in calendar
- Debounce slot availability checks
- Use database transactions for booking to prevent race conditions

## 11. Monitoring & Alerts

- Track booking success/failure rates
- Monitor payment processing times
- Alert on double-booking attempts
- Track slot utilization rates
- Monitor API response times
- Alert on payment gateway failures
