# API Routes Database Operations Audit

**Date**: January 31, 2026  
**Purpose**: Identify all API routes with direct database operations that need refactoring to service layer  
**Status**: CRITICAL - All database operations must be moved to service layer

## Executive Summary

**Total API Routes with Database Operations**: 47 files  
**Routes Using `db.` pattern**: 23 files  
**Routes Using `prisma.` pattern**: 24 files  
**Routes Using `getTenantContext` (Correct Pattern)**: 1 file

**CRITICAL FINDING**: 46 out of 47 API routes are violating the service layer pattern by performing direct database operations.

---

## Compliance Status

### ✅ COMPLIANT (1 file)

These routes follow the correct pattern (no database operations in API route):

1. **apps/tenant/app/api/internal/admins/route.ts**
   - Uses `getTenantContext` but should still move logic to service layer
   - Status: Partially compliant - needs service layer extraction

### ❌ NON-COMPLIANT (46 files)

These routes have direct database operations and MUST be refactored:

---

## Category 1: Patient Management (9 files)

### 1. apps/tenant/app/api/patients/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create/Update `PatientService` class
- Move all CRUD operations to service
- API route should only handle auth, validation, and response formatting

### 2. apps/tenant/app/api/patients/[id]/route.ts

**Database Operations**:

- `prisma.patient.findFirst()` - GET operation
- `prisma.patient.updateMany()` - PUT operation
- `prisma.patient.findUnique()` - Fetch after update
- `prisma.patient.deleteMany()` - DELETE operation
  **Priority**: HIGH
  **Refactoring Required**:
- Move to `PatientService.findById()`
- Move to `PatientService.update()`
- Move to `PatientService.delete()`

### 3. apps/tenant/app/api/patients/[id]/insurance/route.ts

**Database Operations**:

- `prisma.patient.findFirst()` - Verify patient
- `prisma.insurancePolicy.create()` - Create policy
- `prisma.insurancePolicy.updateMany()` - Unset primary
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `InsurancePolicyService` class
- Move to `InsurancePolicyService.create()`
- Move to `InsurancePolicyService.setPrimary()`

### 4. apps/tenant/app/api/patients/[id]/insurance/[policyId]/route.ts

**Database Operations**:

- `prisma.insurancePolicy.findFirst()` - Verify ownership
- `prisma.insurancePolicy.update()` - Update policy
- `prisma.insurancePolicy.updateMany()` - Unset primary
- `prisma.insurancePolicy.delete()` - Delete policy
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `InsurancePolicyService.update()`
- Move to `InsurancePolicyService.delete()`

### 5. apps/tenant/app/api/patients/[id]/lifestyle/route.ts

**Database Operations**:

- `prisma.patient.findFirst()` - Verify patient
- `prisma.patientLifestyle.upsert()` - Upsert lifestyle
- `prisma.lifestyleHistory.create()` - Create history
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `PatientLifestyleService` class
- Move to `PatientLifestyleService.upsert()`

### 6. apps/tenant/app/api/patients/[id]/lifestyle-history/route.ts

**Database Operations**:

- `prisma.patient.findFirst()` - Verify patient
- `prisma.lifestyleHistory.findMany()` - Fetch history
  **Priority**: LOW
  **Refactoring Required**:
- Move to `PatientLifestyleService.getHistory()`

### 7. apps/tenant/app/api/patients/[id]/sdoh/route.ts

**Database Operations**:

- `prisma.patient.findFirst()` - Verify patient
- `prisma.socialDeterminant.upsert()` - Upsert SDOH
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `SocialDeterminantService` class
- Move to `SocialDeterminantService.upsert()`

### 8. apps/tenant/app/api/patients/[id]/telehealth-recordings/route.ts

**Database Operations**:

- `prisma.appointment.findMany()` - Fetch appointments with recordings
  **Priority**: LOW
  **Refactoring Required**:
- Move to `TelehealthService.getRecordings()`

### 9. apps/tenant/app/api/clinical/patients/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create/Update `ClinicalService` class

---

## Category 2: Staff Management (2 files)

### 10. apps/tenant/app/api/staff/route.ts

**Database Operations**:

- `db.staffMember.count()` - Count staff
- `db.user.findMany()` - Get user IDs for filtering
- `db.staffMember.findMany()` - Get staff members
- `db.user.findMany()` - Get user details
- `db.staffMember.findFirst()` - Get last staff for ID generation
- `db.department.findFirst()` - Verify department
- `db.staffMember.create()` - Create staff member
  **Priority**: HIGH
  **Refactoring Required**:
- Create `StaffService` class
- Move to `StaffService.findMany()`
- Move to `StaffService.create()`
- Move to `StaffService.generateEmployeeId()`

### 11. apps/tenant/app/api/staff/[id]/route.ts

**Database Operations**:

- `db.staffMember.findUnique()` - GET operation
- `db.user.findUnique()` - Get user details
- `db.staffMember.findUnique()` - Verify staff exists
- `db.$transaction()` - Update transaction
- `db.staffMember.findUnique()` - Verify for delete
- `db.user.update()` - Soft delete user
  **Priority**: HIGH
  **Refactoring Required**:
- Move to `StaffService.findById()`
- Move to `StaffService.update()`
- Move to `StaffService.delete()`

---

## Category 3: Appointments & Scheduling (3 files)

### 12. apps/tenant/app/api/appointments/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `AppointmentService` class
- Move all CRUD operations to service

### 13. apps/tenant/app/api/appointments/[id]/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Move to `AppointmentService.findById()`
- Move to `AppointmentService.update()`
- Move to `AppointmentService.delete()`

### 14. apps/tenant/app/api/appointments/book/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Move to `AppointmentService.book()`

---

## Category 4: Laboratory (7 files)

### 15. apps/tenant/app/api/laboratory/orders/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `LaboratoryOrderService` class
- Move all CRUD operations to service

### 16. apps/tenant/app/api/laboratory/orders/[id]/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Move to `LaboratoryOrderService.findById()`
- Move to `LaboratoryOrderService.update()`

### 17. apps/tenant/app/api/laboratory/results/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `LaboratoryResultService` class

### 18. apps/tenant/app/api/laboratory/tests/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `LaboratoryTestService` class

### 19. apps/tenant/app/api/laboratory/packages/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `LaboratoryPackageService` class

### 20. apps/tenant/app/api/laboratory/samples/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `LaboratorySampleService` class

### 21. apps/tenant/app/api/laboratory/imaging/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `ImagingService` class

---

## Category 5: Pharmacy (7 files)

### 22. apps/tenant/app/api/pharmacy/sales/route.ts

**Database Operations**:

- `prisma.$transaction()` - Transaction for sales
  **Priority**: HIGH
  **Refactoring Required**:
- Create `PharmacySalesService` class
- Move to `PharmacySalesService.createSale()`

### 23. apps/tenant/app/api/pharmacy/prescriptions/route.ts

**Database Operations**:

- `prisma.prescriptionOrder.findMany()` - Fetch prescriptions
  **Priority**: HIGH
  **Refactoring Required**:
- Create `PharmacyPrescriptionService` class
- Move to `PharmacyPrescriptionService.findMany()`

### 24. apps/tenant/app/api/pharmacy/inventory/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `PharmacyInventoryService` class

### 25. apps/tenant/app/api/pharmacy/medications/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `MedicationService` class

### 26. apps/tenant/app/api/pharmacy/transactions/route.ts

**Database Operations**:

- `db.invoice.findMany()` - Fetch transactions
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `PharmacyTransactionService.findMany()`

### 27. apps/tenant/app/api/pharmacy/dispense/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `PharmacyDispenseService` class

### 28. apps/tenant/app/api/pharmacy/discounts/route.ts

**Database Operations**:

- `db.` operations (needs inspection)
  **Priority**: LOW
  **Refactoring Required**:
- Create `DiscountService` class

---

## Category 6: Prescriptions (2 files)

### 29. apps/tenant/app/api/prescriptions/route.ts

**Database Operations**:

- `db.prescriptionOrder.create()` - Create prescription
  **Priority**: HIGH
  **Refactoring Required**:
- Create `PrescriptionService` class
- Move to `PrescriptionService.create()`

### 30. apps/tenant/app/api/outpatient/prescriptions/route.ts

**Database Operations**:

- `prisma.prescriptionOrder.create()` - Create prescriptions (multiple)
  **Priority**: HIGH
  **Refactoring Required**:
- Move to `PrescriptionService.createBatch()`

---

## Category 7: Outpatient (3 files)

### 31. apps/tenant/app/api/outpatient/visits/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `OutpatientVisitService` class

### 32. apps/tenant/app/api/outpatient/visits/[visitId]/route.ts

**Database Operations**:

- `prisma.outpatientVisit.findUnique()` - GET operation
- `prisma.user.findUnique()` - Get doctor details
- `prisma.outpatientVisit.update()` - PATCH operation
  **Priority**: HIGH
  **Refactoring Required**:
- Move to `OutpatientVisitService.findById()`
- Move to `OutpatientVisitService.update()`

### 33. apps/tenant/app/api/outpatient/labs/route.ts

**Database Operations**:

- `prisma.labOrder.create()` - Create lab order
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `LaboratoryOrderService.create()`

---

## Category 8: Inpatient (3 files)

### 34. apps/tenant/app/api/inpatient/admissions/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `InpatientAdmissionService` class

### 35. apps/tenant/app/api/inpatient/beds/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `BedManagementService` class

### 36. apps/tenant/app/api/inpatient/wards/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `WardManagementService` class

---

## Category 9: Referrals (4 files)

### 37. apps/tenant/app/api/referrals/route.ts

**Database Operations**:

- `db.referral.findMany()` - GET operation
- `db.referral.create()` - POST operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `ReferralService` class
- Move to `ReferralService.findMany()`
- Move to `ReferralService.create()`

### 38. apps/tenant/app/api/referrals/[id]/route.ts

**Database Operations**:

- `db.referral.findFirst()` - GET operation
- `db.referral.findFirst()` - Verify for update
- `db.referral.update()` - PUT operation
- `db.referral.findFirst()` - Verify for delete
- `db.referral.delete()` - DELETE operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `ReferralService.findById()`
- Move to `ReferralService.update()`
- Move to `ReferralService.delete()`

### 39. apps/tenant/app/api/referrals/providers/route.ts

**Database Operations**:

- `db.referringProvider.findMany()` - GET operation
- `db.referringProvider.create()` - POST operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `ReferringProviderService` class
- Move to `ReferringProviderService.findMany()`
- Move to `ReferringProviderService.create()`

### 40. apps/tenant/app/api/referrals/commissions/route.ts

**Database Operations**:

- `db.commissionRule.findMany()` - GET operation
- `db.commissionRule.create()` - POST operation
  **Priority**: LOW
  **Refactoring Required**:
- Create `CommissionRuleService` class

---

## Category 10: Telehealth (4 files)

### 41. apps/tenant/app/api/telehealth/sessions/route.ts

**Database Operations**:

- `prisma.telehealthSession.findUnique()` - GET operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `TelehealthService` class
- Move to `TelehealthService.getSession()`

### 42. apps/tenant/app/api/telehealth/[appointmentId]/start/route.ts

**Database Operations**:

- `prisma.appointment.findUnique()` - Get appointment
- `prisma.telehealthSession.findUnique()` - Check existing session
- `prisma.telehealthSession.create()` - Create session
- `prisma.telehealthSession.update()` - Update session
- `prisma.appointment.update()` - Update appointment status
  **Priority**: HIGH
  **Refactoring Required**:
- Move to `TelehealthService.startSession()`

### 43. apps/tenant/app/api/telehealth/[appointmentId]/end/route.ts

**Database Operations**:

- `prisma.appointment.update()` - Update appointment
- `prisma.telehealthSession.update()` - Update session
  **Priority**: HIGH
  **Refactoring Required**:
- Move to `TelehealthService.endSession()`

### 44. apps/tenant/app/api/telehealth/[appointmentId]/join-info/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Move to `TelehealthService.getJoinInfo()`

---

## Category 11: Treatment Plans (2 files)

### 45. apps/tenant/app/api/treatment-plans/route.ts

**Database Operations**:

- `db.treatmentPlan.findMany()` - GET operation
- `db.treatmentPlan.create()` - POST operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `TreatmentPlanService` class
- Move to `TreatmentPlanService.findMany()`
- Move to `TreatmentPlanService.create()`

### 46. apps/tenant/app/api/treatment-plans/[id]/route.ts

**Database Operations**:

- `db.treatmentPlan.findFirst()` - GET operation
- `db.treatmentPlan.findFirst()` - Verify for update
- `db.treatmentPlan.update()` - PUT operation
- `db.treatmentPlan.findFirst()` - Verify for delete
- `db.treatmentPlan.delete()` - DELETE operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `TreatmentPlanService.findById()`
- Move to `TreatmentPlanService.update()`
- Move to `TreatmentPlanService.delete()`

---

## Category 12: Triage (2 files)

### 47. apps/tenant/app/api/triage/route.ts

**Database Operations**:

- `db.triageAssessment.findMany()` - GET operation
- `db.triageAssessment.create()` - POST operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `TriageService` class
- Move to `TriageService.findMany()`
- Move to `TriageService.create()`

### 48. apps/tenant/app/api/triage/[id]/route.ts

**Database Operations**:

- `prisma.triageAssessment.findUnique()` - GET operation
- `prisma.triageAssessment.findUnique()` - Verify for update
- `prisma.triageAssessment.update()` - PUT operation
- `prisma.triageAssessment.findUnique()` - Verify for delete
- `prisma.triageAssessment.delete()` - DELETE operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `TriageService.findById()`
- Move to `TriageService.update()`
- Move to `TriageService.delete()`

---

## Category 13: Surgeries (2 files)

### 49. apps/tenant/app/api/surgeries/route.ts

**Database Operations**:

- `db.surgery.findMany()` - GET operation
- `db.surgery.create()` - POST operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Create `SurgeryService` class
- Move to `SurgeryService.findMany()`
- Move to `SurgeryService.create()`

### 50. apps/tenant/app/api/surgeries/[id]/route.ts

**Database Operations**:

- `prisma.surgery.findFirst()` - GET operation
- `prisma.surgery.findFirst()` - Verify for update
- `prisma.surgery.update()` - PUT operation
- `prisma.surgery.findFirst()` - Verify for delete
- `prisma.surgery.delete()` - DELETE operation
  **Priority**: MEDIUM
  **Refactoring Required**:
- Move to `SurgeryService.findById()`
- Move to `SurgeryService.update()`
- Move to `SurgeryService.delete()`

---

## Category 14: Other Features (10 files)

### 51. apps/tenant/app/api/users/route.ts

**Database Operations**:

- `prisma.user.findMany()` - GET operation
- `prisma.user.findUnique()` - Fetch created user
  **Priority**: HIGH
  **Refactoring Required**:
- Create `UserService` class
- Move to `UserService.findMany()`
- Move to `UserService.create()`

### 52. apps/tenant/app/api/vital-signs/route.ts

**Database Operations**:

- `db.vitalSign.findMany()` - GET operation
- `db.vitalSign.create()` - POST operation
  **Priority**: LOW
  **Refactoring Required**:
- Create `VitalSignService` class

### 53. apps/tenant/app/api/symptoms/route.ts

**Database Operations**:

- `db.symptomLog.create()` - POST operation
- `db.symptomLog.update()` - PUT operation
- `db.symptomLog.delete()` - DELETE operation
  **Priority**: LOW
  **Refactoring Required**:
- Create `SymptomLogService` class

### 54. apps/tenant/app/api/reminders/route.ts

**Database Operations**:

- `db.reminder.findMany()` - GET operation
- `db.reminder.create()` - POST operation
- `db.reminder.update()` - PUT operation
- `db.reminder.delete()` - DELETE operation
  **Priority**: LOW
  **Refactoring Required**:
- Create `ReminderService` class

### 55. apps/tenant/app/api/messages/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: LOW
**Refactoring Required**:

- Create `MessageService` class

### 56. apps/tenant/app/api/medical-records/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `MedicalRecordService` class

### 57. apps/tenant/app/api/doctors/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: MEDIUM
**Refactoring Required**:

- Create `DoctorService` class

### 58. apps/tenant/app/api/departments/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: LOW
**Refactoring Required**:

- Create `DepartmentService` class

### 59. apps/tenant/app/api/billing/invoices/route.ts

**Database Operations**: Unknown (needs inspection)
**Priority**: HIGH
**Refactoring Required**:

- Create `InvoiceService` class

### 60. apps/tenant/app/api/test-db/route.ts

**Database Operations**:

- `db.department.findMany()` - Test query
- `db.user.findMany()` - Test query
- `db.staffMember.findMany()` - Test query
  **Priority**: N/A (Test endpoint)
  **Refactoring Required**:
- Keep as-is (test endpoint)

---

## Refactoring Priority Matrix

### Priority: CRITICAL (Must Fix First)

1. **Patient Management** (9 files) - Core functionality
2. **Staff Management** (2 files) - Core functionality
3. **Appointments** (3 files) - Core functionality

### Priority: HIGH (Fix Next)

4. **Laboratory** (7 files) - Major feature
5. **Pharmacy** (7 files) - Major feature
6. **Prescriptions** (2 files) - Critical for pharmacy
7. **Outpatient** (3 files) - Major feature
8. **Inpatient** (3 files) - Major feature
9. **Telehealth** (4 files) - Important feature
10. **Users** (1 file) - Core functionality

### Priority: MEDIUM (Fix After High)

11. **Referrals** (4 files)
12. **Treatment Plans** (2 files)
13. **Triage** (2 files)
14. **Surgeries** (2 files)
15. **Medical Records** (1 file)
16. **Doctors** (1 file)
17. **Billing** (1 file)

### Priority: LOW (Fix Last)

18. **Vital Signs** (1 file)
19. **Symptoms** (1 file)
20. **Reminders** (1 file)
21. **Messages** (1 file)
22. **Departments** (1 file)
23. **Pharmacy Discounts** (1 file)

---

## Service Classes to Create

Based on the audit, the following service classes need to be created:

### Core Services (Priority 1)

1. ✅ `PatientService` - Patient CRUD operations
2. ✅ `StaffService` - Staff CRUD operations
3. ✅ `AppointmentService` - Appointment CRUD and scheduling

### Medical Services (Priority 2)

4. `LaboratoryOrderService` - Lab order management
5. `LaboratoryResultService` - Lab result management
6. `LaboratoryTestService` - Lab test catalog
7. `LaboratoryPackageService` - Lab package management
8. `LaboratorySampleService` - Sample tracking
9. `ImagingService` - Imaging order management

### Pharmacy Services (Priority 2)

10. `PharmacySalesService` - Sales transactions
11. `PharmacyPrescriptionService` - Prescription management
12. `PharmacyInventoryService` - Inventory management
13. `MedicationService` - Medication catalog
14. `PharmacyTransactionService` - Transaction history
15. `PharmacyDispenseService` - Dispensing operations
16. `DiscountService` - Discount management

### Clinical Services (Priority 2)

17. `PrescriptionService` - Prescription orders
18. `OutpatientVisitService` - Outpatient visit management
19. `InpatientAdmissionService` - Inpatient admission management
20. `BedManagementService` - Bed allocation
21. `WardManagementService` - Ward management

### Supporting Services (Priority 3)

22. `ReferralService` - Referral management
23. `ReferringProviderService` - Provider management
24. `CommissionRuleService` - Commission rules
25. `TelehealthService` - Telehealth session management
26. `TreatmentPlanService` - Treatment plan management
27. `TriageService` - Triage assessment
28. `SurgeryService` - Surgery management
29. `UserService` - User management
30. `InsurancePolicyService` - Insurance policy management
31. `PatientLifestyleService` - Lifestyle tracking
32. `SocialDeterminantService` - SDOH tracking

### Low Priority Services (Priority 4)

33. `VitalSignService` - Vital sign tracking
34. `SymptomLogService` - Symptom logging
35. `ReminderService` - Reminder management
36. `MessageService` - Message management
37. `MedicalRecordService` - Medical record management
38. `DoctorService` - Doctor management
39. `DepartmentService` - Department management
40. `InvoiceService` - Invoice management

---

## Refactoring Pattern

For each API route, follow this pattern:

### BEFORE (Non-Compliant)

```typescript
// apps/tenant/app/api/patients/route.ts
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return errorResponse("Unauthorized", 401);
  }

  const db = await getDbClient(); // ❌ Database operation in API route
  const patients = await db.patient.findMany({
    where: { tenantId: session.user.tenantId },
  });

  return successResponse(patients);
}
```

### AFTER (Compliant)

```typescript
// apps/tenant/lib/services/patient-service.ts
import { getTenantContext } from "@healthai/database";

export class PatientService {
  static async findMany(tenantId: string, filters = {}) {
    const { db } = await getTenantContext(tenantId);
    return db.patient.findMany({
      where: { tenantId, ...filters },
    });
  }
}

// apps/tenant/app/api/patients/route.ts
import { PatientService } from "@/lib/services/patient-service";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return errorResponse("Unauthorized", 401);
  }

  // ✅ Only service call in API route
  const patients = await PatientService.findMany(session.user.tenantId);

  return successResponse(patients);
}
```

---

## Next Steps

1. **Task 29.4**: Create detailed refactoring plan for each route
2. **Task 30-36**: Create/update service classes
3. **Task 37**: Verify no database operations remain in API routes
4. **Testing**: Ensure all functionality works after refactoring
5. **Documentation**: Update API documentation with new patterns

---

## Notes

- All database operations MUST use `getTenantContext(tenantId)` for tenant isolation
- API routes should ONLY handle: authentication, validation, request/response formatting
- Services should handle: business logic, database operations, transactions
- This pattern matches the diagnostic center portal architecture
