# Dental-Specific Workflows

**Purpose:** Document dental practice workflows and how they map to software features

**Last Updated:** 2026-02-01

---

## Overview

This document describes common dental practice workflows and how they should be implemented in the dental portal. Understanding these workflows is critical for building features that match real-world dental practice operations.

---

## Patient Registration Workflow

### Real-World Process

1. Patient calls or walks in
2. Front desk collects basic information
3. Patient fills out medical/dental history form
4. Insurance information collected (if applicable)
5. Patient record created in system
6. First appointment scheduled

### Software Implementation

```typescript
// Step 1: Create patient record
const patient = await DentalPatientService.create(tenantId, {
  firstName: "John",
  lastName: "Doe",
  dateOfBirth: new Date("1990-01-01"),
  phone: "+1234567890",
  email: "john.doe@example.com",
  gender: "male",
});

// Step 2: Add medical history
await MedicalHistoryService.create(tenantId, {
  patientId: patient.id,
  allergies: ["Penicillin"],
  medications: ["Aspirin 81mg daily"],
  conditions: ["Hypertension"],
  lastDentalVisit: new Date("2025-01-15"),
});

// Step 3: Add insurance (if applicable)
if (hasInsurance) {
  await InsuranceService.create(tenantId, {
    patientId: patient.id,
    provider: "Delta Dental",
    policyNumber: "DD123456",
    groupNumber: "GRP789",
    coveragePercentage: {
      preventive: 1.0, // 100%
      basic: 0.8, // 80%
      major: 0.5, // 50%
    },
    annualMaximum: 2000,
    deductible: 50,
  });
}

// Step 4: Schedule first appointment
await DentalAppointmentService.create(tenantId, {
  patientId: patient.id,
  providerId: dentistId,
  appointmentType: "new_patient_exam",
  startTime: new Date("2026-02-15T10:00:00Z"),
  duration: 60,
  operatoryId: "op-1",
  notes: "New patient - comprehensive exam and cleaning",
});
```

### UI Flow

1. **Patient Registration Form** - Basic demographics
2. **Medical History Form** - Health questionnaire
3. **Insurance Form** - Insurance details (optional)
4. **Appointment Scheduler** - Book first visit
5. **Confirmation** - Print/email appointment card

---

## Appointment Scheduling Workflow

### Real-World Process

1. Patient requests appointment (phone/online)
2. Front desk checks provider availability
3. Check operatory availability
4. Verify no scheduling conflicts
5. Book appointment
6. Send confirmation (SMS/email)
7. Add to provider's schedule
8. Block operatory time

### Software Implementation

```typescript
// Step 1: Check availability
const availability = await DentalAppointmentService.checkAvailability(
  tenantId,
  {
    providerId: dentistId,
    date: new Date("2026-02-15"),
    duration: 60,
  },
);

// Step 2: Find available operatory
const operatory = await OperatoryService.findAvailable(tenantId, {
  startTime: new Date("2026-02-15T10:00:00Z"),
  duration: 60,
});

// Step 3: Create appointment
const appointment = await DentalAppointmentService.create(tenantId, {
  patientId: patient.id,
  providerId: dentistId,
  appointmentType: "cleaning",
  startTime: new Date("2026-02-15T10:00:00Z"),
  duration: 60,
  operatoryId: operatory.id,
  procedureCodes: ["D1110"], // Adult prophylaxis
  notes: "Regular cleaning",
});

// Step 4: Send confirmation
await NotificationService.sendAppointmentConfirmation(tenantId, appointment.id);

// Step 5: Send reminder (24 hours before)
await ReminderService.schedule(tenantId, {
  appointmentId: appointment.id,
  type: "sms",
  scheduledFor: new Date(appointment.startTime.getTime() - 24 * 60 * 60 * 1000),
});
```

### Business Rules

- **Buffer Time**: 10-15 minutes between appointments for cleanup
- **Operatory Assignment**: Match procedure type to operatory capabilities
- **Provider Availability**: Check lunch breaks, meetings, time off
- **Overbooking**: Some practices allow 10% overbooking
- **Emergency Slots**: Reserve 1-2 slots per day for emergencies

---

## Patient Check-In Workflow

### Real-World Process

1. Patient arrives at office
2. Front desk verifies identity
3. Update contact information if changed
4. Verify insurance (if applicable)
5. Collect copay/payment
6. Patient waits in waiting room
7. Hygienist/assistant calls patient back

### Software Implementation

```typescript
// Step 1: Mark patient as arrived
await DentalAppointmentService.updateStatus(
  tenantId,
  appointmentId,
  "checked_in",
  {
    checkedInAt: new Date(),
    checkedInBy: frontDeskUserId,
  },
);

// Step 2: Verify/update contact info
if (contactInfoChanged) {
  await DentalPatientService.update(tenantId, patientId, {
    phone: newPhone,
    email: newEmail,
    address: newAddress,
  });
}

// Step 3: Verify insurance
if (hasInsurance) {
  const verification = await InsuranceService.verifyEligibility(
    tenantId,
    patientId,
  );

  if (!verification.isActive) {
    // Alert front desk
    await NotificationService.alertStaff(
      tenantId,
      "Insurance verification failed",
      { patientId, appointmentId },
    );
  }
}

// Step 4: Collect payment
if (copayAmount > 0) {
  await PaymentService.create(tenantId, {
    patientId,
    appointmentId,
    amount: copayAmount,
    type: "copay",
    method: "card",
    status: "completed",
  });
}

// Step 5: Notify clinical staff
await NotificationService.notifyProvider(
  tenantId,
  providerId,
  `Patient ${patient.firstName} ${patient.lastName} checked in`,
);
```

---

## Clinical Examination Workflow

### Real-World Process

1. Hygienist takes patient to operatory
2. Review medical history updates
3. Take vital signs (blood pressure)
4. Perform initial examination
5. Take X-rays (if needed)
6. Perform cleaning (if scheduled)
7. Dentist examination
8. Diagnosis and treatment planning
9. Document findings in chart
10. Schedule follow-up if needed

### Software Implementation

```typescript
// Step 1: Start clinical session
const session = await ClinicalSessionService.start(tenantId, {
  appointmentId,
  providerId: hygienistId,
  operatoryId,
});

// Step 2: Record vital signs
await VitalSignsService.record(tenantId, {
  patientId,
  sessionId: session.id,
  bloodPressure: { systolic: 120, diastolic: 80 },
  pulse: 72,
  temperature: 98.6,
});

// Step 3: Update tooth chart
await ToothChartService.update(tenantId, patientId, {
  toothNumber: 8,
  surfaces: ["O", "D"],
  condition: "caries",
  severity: "moderate",
});

// Step 4: Order X-rays
const xrayOrder = await ImagingService.createOrder(tenantId, {
  patientId,
  sessionId: session.id,
  type: "bitewing",
  teeth: [3, 14, 19, 30],
  reason: "Routine examination",
});

// Step 5: Dentist examination
await ClinicalNoteService.create(tenantId, {
  patientId,
  sessionId: session.id,
  providerId: dentistId,
  type: "soap",
  subjective: "Patient reports sensitivity to cold on upper right",
  objective: "Caries observed on tooth #8 occlusal and distal surfaces",
  assessment: "Moderate caries tooth #8",
  plan: "Composite restoration tooth #8 DO",
});

// Step 6: Create treatment plan
const treatmentPlan = await TreatmentPlanService.create(tenantId, {
  patientId,
  providerId: dentistId,
  procedures: [
    {
      code: "D2392", // Composite restoration 2 surfaces
      toothNumber: 8,
      surfaces: ["O", "D"],
      fee: 250,
      priority: "high",
      notes: "Moderate caries",
    },
  ],
  totalFee: 250,
  estimatedInsuranceCoverage: 200, // 80% coverage
  patientResponsibility: 50,
});

// Step 7: Complete session
await ClinicalSessionService.complete(tenantId, session.id, {
  completedAt: new Date(),
  proceduresPerformed: ["D1110"], // Prophylaxis
  nextVisitRecommended: new Date("2026-08-15"), // 6 months
});
```

---

## Treatment Planning Workflow

### Real-World Process

1. Dentist identifies needed treatments
2. Prioritize treatments (urgent, recommended, optional)
3. Calculate costs
4. Check insurance coverage
5. Present treatment plan to patient
6. Patient accepts/declines/modifies plan
7. Schedule treatment appointments
8. Submit pre-authorization to insurance (if needed)

### Software Implementation

```typescript
// Step 1: Create treatment plan
const plan = await TreatmentPlanService.create(tenantId, {
  patientId,
  providerId: dentistId,
  procedures: [
    {
      code: "D2392",
      toothNumber: 8,
      surfaces: ["O", "D"],
      fee: 250,
      priority: "high",
      category: "restorative",
    },
    {
      code: "D0274",
      toothNumber: null,
      surfaces: null,
      fee: 150,
      priority: "high",
      category: "diagnostic",
    },
  ],
});

// Step 2: Calculate insurance coverage
const coverage = await InsuranceService.estimateCoverage(
  tenantId,
  patientId,
  plan.procedures,
);

// Step 3: Update plan with estimates
await TreatmentPlanService.update(tenantId, plan.id, {
  totalFee: 400,
  estimatedInsuranceCoverage: 320, // 80% for restorative
  patientResponsibility: 80,
  insuranceBreakdown: coverage,
});

// Step 4: Present to patient
await TreatmentPlanService.updateStatus(tenantId, plan.id, "presented", {
  presentedAt: new Date(),
  presentedBy: dentistId,
});

// Step 5: Patient accepts
await TreatmentPlanService.updateStatus(tenantId, plan.id, "accepted", {
  acceptedAt: new Date(),
  patientSignature: signatureData,
});

// Step 6: Schedule treatment appointments
for (const procedure of plan.procedures) {
  await DentalAppointmentService.create(tenantId, {
    patientId,
    providerId: dentistId,
    appointmentType: "treatment",
    procedureCodes: [procedure.code],
    toothNumbers: procedure.toothNumber ? [procedure.toothNumber] : [],
    duration: getProcedureDuration(procedure.code),
    startTime: findNextAvailableSlot(),
    operatoryId: findSuitableOperatory(procedure.code),
  });
}
```

---

## Treatment Execution Workflow

### Real-World Process

1. Patient arrives for treatment appointment
2. Review treatment plan
3. Administer anesthesia (if needed)
4. Perform procedure
5. Document procedure details
6. Take post-treatment photos/X-rays
7. Provide post-op instructions
8. Schedule follow-up if needed
9. Update billing

### Software Implementation

```typescript
// Step 1: Start treatment session
const session = await TreatmentSessionService.start(tenantId, {
  appointmentId,
  treatmentPlanId,
  providerId: dentistId,
  operatoryId,
});

// Step 2: Record anesthesia
await AnesthesiaService.record(tenantId, {
  sessionId: session.id,
  patientId,
  type: "local",
  agent: "Lidocaine 2% with epinephrine",
  amount: "1.8ml",
  location: "Inferior alveolar nerve block",
  administeredBy: dentistId,
});

// Step 3: Perform procedure
await ProcedureService.record(tenantId, {
  sessionId: session.id,
  patientId,
  code: "D2392",
  toothNumber: 8,
  surfaces: ["O", "D"],
  materials: [
    { name: "Composite resin", shade: "A2" },
    { name: "Bonding agent", brand: "3M" },
  ],
  startTime: new Date(),
  endTime: new Date(Date.now() + 45 * 60 * 1000), // 45 minutes
  providerId: dentistId,
  assistantId: assistantId,
  notes: "Composite restoration completed without complications",
});

// Step 4: Update tooth chart
await ToothChartService.update(tenantId, patientId, {
  toothNumber: 8,
  surfaces: ["O", "D"],
  condition: "restoration",
  material: "composite",
  date: new Date(),
});

// Step 5: Take post-treatment photos
await ImagingService.upload(tenantId, {
  patientId,
  sessionId: session.id,
  type: "intraoral_photo",
  toothNumber: 8,
  view: "occlusal",
  file: photoFile,
  notes: "Post-restoration photo",
});

// Step 6: Provide post-op instructions
await PostOpInstructionsService.send(tenantId, {
  patientId,
  sessionId: session.id,
  instructions: [
    "Avoid eating for 2 hours",
    "Avoid hard foods for 24 hours",
    "Sensitivity is normal for 1-2 days",
    "Call if pain persists beyond 48 hours",
  ],
  deliveryMethod: ["sms", "email"],
});

// Step 7: Complete session and update billing
await TreatmentSessionService.complete(tenantId, session.id, {
  completedAt: new Date(),
  proceduresCompleted: ["D2392"],
  complications: null,
  followUpNeeded: false,
});

// Step 8: Create billing record
await BillingService.createCharge(tenantId, {
  patientId,
  sessionId: session.id,
  procedureCode: "D2392",
  fee: 250,
  insuranceClaim: {
    submit: true,
    estimatedCoverage: 200,
  },
  patientResponsibility: 50,
});
```

---

## Recall/Recare Workflow

### Real-World Process

1. System identifies patients due for recall
2. Send recall notices (mail/email/SMS)
3. Patient calls to schedule
4. Book recall appointment
5. Send appointment confirmation
6. Send reminder before appointment

### Software Implementation

```typescript
// Step 1: Identify patients due for recall
const duePatients = await RecallService.findDuePatients(tenantId, {
  recallType: "prophylaxis", // 6-month cleaning
  dueDate: new Date("2026-02-01"),
  status: "active",
});

// Step 2: Send recall notices
for (const patient of duePatients) {
  await RecallService.sendNotice(tenantId, {
    patientId: patient.id,
    recallType: "prophylaxis",
    dueDate: patient.nextRecallDate,
    methods: ["email", "sms"],
    message: "It's time for your 6-month cleaning and checkup!",
  });
}

// Step 3: Patient schedules (via phone or online)
const appointment = await DentalAppointmentService.create(tenantId, {
  patientId: patient.id,
  providerId: hygienistId,
  appointmentType: "recall",
  procedureCodes: ["D1110", "D0120"], // Cleaning + exam
  startTime: new Date("2026-02-15T10:00:00Z"),
  duration: 60,
  operatoryId: "op-1",
  source: "recall_notice",
});

// Step 4: Mark recall as scheduled
await RecallService.updateStatus(tenantId, patient.id, "scheduled", {
  appointmentId: appointment.id,
  scheduledDate: appointment.startTime,
});

// Step 5: Send confirmation
await NotificationService.sendAppointmentConfirmation(tenantId, appointment.id);

// Step 6: Schedule reminder
await ReminderService.schedule(tenantId, {
  appointmentId: appointment.id,
  type: "sms",
  scheduledFor: new Date(appointment.startTime.getTime() - 24 * 60 * 60 * 1000),
  message: "Reminder: You have a dental appointment tomorrow at 10:00 AM",
});
```

---

## Insurance Claim Workflow

### Real-World Process

1. Treatment completed
2. Verify insurance eligibility
3. Prepare claim with procedure codes
4. Submit claim electronically
5. Track claim status
6. Receive payment/denial
7. Post payment to patient account
8. Bill patient for remaining balance

### Software Implementation

```typescript
// Step 1: Create claim after treatment
const claim = await InsuranceClaimService.create(tenantId, {
  patientId,
  insuranceId: patient.primaryInsurance.id,
  providerId: dentistId,
  serviceDate: new Date(),
  procedures: [
    {
      code: "D2392",
      toothNumber: 8,
      surfaces: ["O", "D"],
      fee: 250,
      diagnosisCode: "K02.51", // Dental caries
    },
  ],
  totalCharged: 250,
  claimType: "primary",
});

// Step 2: Validate claim
const validation = await InsuranceClaimService.validate(tenantId, claim.id);
if (!validation.isValid) {
  // Fix errors before submission
  await InsuranceClaimService.update(tenantId, claim.id, {
    status: "error",
    errors: validation.errors,
  });
  return;
}

// Step 3: Submit claim electronically
await InsuranceClaimService.submit(tenantId, claim.id);

// Step 4: Track claim status
// (Automated polling or webhook from clearinghouse)
await InsuranceClaimService.updateStatus(tenantId, claim.id, "submitted", {
  submittedAt: new Date(),
  claimNumber: "CLM123456",
});

// Step 5: Receive payment
await InsuranceClaimService.recordPayment(tenantId, claim.id, {
  paidAmount: 200,
  paidDate: new Date(),
  checkNumber: "CHK789",
  eobReceived: true,
  adjustments: [
    { code: "CO-45", amount: 50, reason: "Charge exceeds fee schedule" },
  ],
});

// Step 6: Post payment to patient account
await PaymentService.create(tenantId, {
  patientId,
  amount: 200,
  type: "insurance_payment",
  method: "check",
  claimId: claim.id,
  status: "completed",
});

// Step 7: Bill patient for remaining balance
const remainingBalance = 250 - 200; // $50
await BillingService.createStatement(tenantId, {
  patientId,
  charges: [
    {
      date: new Date(),
      description: "Composite restoration tooth #8",
      amount: 250,
      insurancePayment: -200,
      patientResponsibility: 50,
    },
  ],
  totalDue: remainingBalance,
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
});
```

---

## Emergency Appointment Workflow

### Real-World Process

1. Patient calls with dental emergency
2. Assess urgency (pain level, trauma, infection)
3. Find emergency slot (same day)
4. Bump non-urgent appointment if needed
5. Patient arrives
6. Immediate triage
7. Emergency treatment
8. Schedule follow-up if needed

### Software Implementation

```typescript
// Step 1: Create emergency appointment request
const request = await EmergencyService.createRequest(tenantId, {
  patientId,
  chiefComplaint: "Severe toothache",
  painLevel: 9,
  symptoms: ["pain", "swelling"],
  duration: "2 days",
  requestedDate: new Date(), // Today
  contactPhone: patient.phone,
});

// Step 2: Find emergency slot
const slot = await DentalAppointmentService.findEmergencySlot(tenantId, {
  date: new Date(),
  duration: 30,
  providerId: dentistId,
});

if (!slot) {
  // No emergency slot available - check if we can bump
  const bumpable = await DentalAppointmentService.findBumpableAppointments(
    tenantId,
    {
      date: new Date(),
      minDuration: 30,
    },
  );

  if (bumpable.length > 0) {
    // Reschedule non-urgent appointment
    await DentalAppointmentService.reschedule(tenantId, bumpable[0].id, {
      reason: "Emergency patient",
      newStartTime: findNextAvailableSlot(),
    });
  }
}

// Step 3: Create emergency appointment
const appointment = await DentalAppointmentService.create(tenantId, {
  patientId,
  providerId: dentistId,
  appointmentType: "emergency",
  startTime: slot.startTime,
  duration: 30,
  operatoryId: slot.operatoryId,
  priority: "urgent",
  chiefComplaint: request.chiefComplaint,
  notes: `Emergency: ${request.symptoms.join(", ")}`,
});

// Step 4: Notify staff
await NotificationService.alertStaff(tenantId, {
  type: "emergency_appointment",
  message: `Emergency patient scheduled: ${patient.firstName} ${patient.lastName}`,
  appointmentId: appointment.id,
  urgency: "high",
});

// Step 5: Send confirmation to patient
await NotificationService.send(tenantId, {
  patientId,
  type: "sms",
  message: `Emergency appointment confirmed for today at ${formatTime(slot.startTime)}. Please arrive 10 minutes early.`,
});
```

---

## Workflow Best Practices

### 1. Always Enforce Tenant Isolation

```typescript
// ✅ CORRECT: Always pass tenantId
await DentalPatientService.findMany(user.tenantId, filters);

// ❌ INCORRECT: Missing tenant isolation
await DentalPatientService.findMany(filters);
```

### 2. Use Transactions for Multi-Step Operations

```typescript
// ✅ CORRECT: Use transaction
const { db } = await getDentalTenantContext(tenantId);
return db.$transaction(async (tx) => {
  const appointment = await tx.appointment.create({ data });
  await tx.reminder.create({ data: { appointmentId: appointment.id } });
  return appointment;
});
```

### 3. Validate Business Rules

```typescript
// ✅ CORRECT: Validate before creating
async function createAppointment(tenantId: string, data: IAppointmentData) {
  // Check for conflicts
  const conflicts = await checkConflicts(tenantId, data);
  if (conflicts.length > 0) {
    throw new ConflictError("Time slot already booked");
  }

  // Check provider availability
  const isAvailable = await checkProviderAvailability(tenantId, data);
  if (!isAvailable) {
    throw new ValidationError("Provider not available");
  }

  // Proceed with creation
  return createAppointmentRecord(tenantId, data);
}
```

### 4. Send Notifications Asynchronously

```typescript
// ✅ CORRECT: Don't wait for notifications
const appointment = await DentalAppointmentService.create(tenantId, data);

// Send notifications in background
NotificationService.sendConfirmation(tenantId, appointment.id).catch((err) => {
  console.error("Failed to send confirmation:", err);
});

return appointment;
```

### 5. Log Important Actions

```typescript
// ✅ CORRECT: Log for audit trail
await AuditLogService.log(tenantId, {
  action: "appointment_created",
  userId: user.id,
  resourceType: "appointment",
  resourceId: appointment.id,
  details: {
    patientId: appointment.patientId,
    providerId: appointment.providerId,
    startTime: appointment.startTime,
  },
});
```

---

## Updates Log

- **2026-02-01:** Initial version created
- **Next Review:** After implementing first 3 workflows
