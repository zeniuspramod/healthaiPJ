# Remaining API Routes with Database Operations - Audit

**Date**: January 31, 2026  
**Purpose**: Identify all API routes that still have direct database operations  
**Status**: AUDIT COMPLETE

## Summary

Based on grep search for `db.` and `getTenantContext` in API routes, the following routes still have database operations that need to be moved to service layer:

## Routes Already Refactored ✅

1. **Patients** - `apps/tenant/app/api/patients/route.ts` - Uses TenantPatientService
2. **Appointments** - `apps/tenant/app/api/appointments/route.ts` - Uses TenantAppointmentService
3. **Laboratory** - `apps/tenant/app/api/laboratory/orders/route.ts` - Uses TenantLaboratoryService
4. **Pharmacy** - `apps/tenant/app/api/pharmacy/sales/route.ts` - Uses TenantPharmacyService
5. **Staff** - `apps/tenant/app/api/staff/route.ts` - Partially refactored (needs completion)

## Routes Requiring Refactoring ❌

### High Priority (Core Features)

#### 1. Medical Records

- **Files**:
  - `apps/tenant/app/api/medical-records/route.ts` (GET, POST)
  - `apps/tenant/app/api/medical-records/[id]/route.ts` (GET, PUT, DELETE)
- **Database Operations**: `db.medicalRecord.findMany`, `db.medicalRecord.create`, `db.medicalRecord.update`, `db.medicalRecord.delete`
- **Service Needed**: `TenantMedicalRecordService`

#### 2. Treatment Plans

- **Files**:
  - `apps/tenant/app/api/treatment-plans/route.ts` (GET, POST)
  - `apps/tenant/app/api/treatment-plans/[id]/route.ts` (GET, PUT, DELETE)
- **Database Operations**: `db.treatmentPlan.findMany`, `db.treatmentPlan.create`, `db.treatmentPlan.update`, `db.treatmentPlan.delete`
- **Service Needed**: `TenantTreatmentPlanService`

#### 3. Referrals

- **Files**:
  - `apps/tenant/app/api/referrals/route.ts` (GET, POST)
  - `apps/tenant/app/api/referrals/[id]/route.ts` (GET, PUT, DELETE)
  - `apps/tenant/app/api/referrals/providers/route.ts` (GET, POST)
  - `apps/tenant/app/api/referrals/commissions/route.ts` (GET, POST)
- **Database Operations**: `db.referral.*`, `db.referringProvider.*`, `db.commissionRule.*`
- **Services Needed**:
  - `TenantReferralService`
  - `TenantReferringProviderService`
  - `TenantCommissionRuleService`

#### 4. Outpatient Visits

- **Files**:
  - `apps/tenant/app/api/outpatient/visits/route.ts` (GET, POST)
- **Database Operations**: `db.outpatientVisit.findMany`, `db.outpatientVisit.create`, `db.user.findUnique`
- **Service Needed**: `TenantOutpatientVisitService`

#### 5. Inpatient Admissions

- **Files**:
  - `apps/tenant/app/api/inpatient/admissions/route.ts` (GET, POST)
  - `apps/tenant/app/api/inpatient/beds/route.ts` (GET, POST)
  - `apps/tenant/app/api/inpatient/wards/route.ts` (GET, POST)
- **Database Operations**: `db.inpatientAdmission.*`, `db.bed.*`, `db.ward.*`
- **Services Needed**:
  - `TenantInpatientAdmissionService`
  - `TenantBedService`
  - `TenantWardService`

### Medium Priority (Supporting Features)

#### 6. Messages/Communications

- **Files**:
  - `apps/tenant/app/api/messages/route.ts` (GET, POST)
- **Database Operations**: `db.message.findMany`, `db.message.create`
- **Service Needed**: `TenantMessageService`

#### 7. Reminders

- **Files**:
  - `apps/tenant/app/api/reminders/route.ts` (GET, POST, PUT, DELETE)
- **Database Operations**: `db.reminder.*`
- **Service Needed**: `TenantReminderService`

#### 8. Surgeries

- **Files**:
  - `apps/tenant/app/api/surgeries/route.ts` (GET, POST)
- **Database Operations**: `db.surgery.findMany`, `db.surgery.create`
- **Service Needed**: `TenantSurgeryService`

#### 9. Operation Theaters

- **Files**:
  - `apps/tenant/app/api/operation-theaters/route.ts` (GET, POST)
- **Database Operations**: `db.operationTheater.findMany`, `db.operationTheater.create`
- **Service Needed**: `TenantOperationTheaterService`

#### 10. Symptoms

- **Files**:
  - `apps/tenant/app/api/symptoms/route.ts` (POST, PUT, DELETE)
- **Database Operations**: `db.symptomLog.*`
- **Service Needed**: `TenantSymptomLogService`

#### 11. Vital Signs

- **Files**:
  - `apps/tenant/app/api/vital-signs/route.ts` (GET, POST)
- **Database Operations**: `db.vitalSign.findMany`, `db.vitalSign.create`
- **Service Needed**: `TenantVitalSignService`

#### 12. Triage

- **Files**:
  - `apps/tenant/app/api/triage/route.ts` (GET, POST)
- **Database Operations**: `db.triageAssessment.findMany`, `db.triageAssessment.create`
- **Service Needed**: `TenantTriageAssessmentService`

#### 13. Prescriptions

- **Files**:
  - `apps/tenant/app/api/prescriptions/route.ts` (POST)
- **Database Operations**: `db.prescriptionOrder.create`
- **Service Needed**: `TenantPrescriptionOrderService`

#### 14. Laboratory Imaging

- **Files**:
  - `apps/tenant/app/api/laboratory/imaging/route.ts` (GET, POST)
- **Database Operations**: `db.imagingOrder.findMany`
- **Service Needed**: `TenantImagingOrderService`

### Low Priority (Internal/Debug)

#### 15. Internal Admins

- **Files**:
  - `apps/tenant/app/api/internal/admins/route.ts` (GET)
- **Database Operations**: `getTenantContext`, `db.user.findMany`
- **Service Needed**: `TenantAdminService` or keep as-is (internal only)

#### 16. Test DB

- **Files**:
  - `apps/tenant/app/api/test-db/route.ts` (GET)
- **Database Operations**: Multiple test queries
- **Action**: Keep as-is (debug/test endpoint)

## Refactoring Priority Order

### Phase 1: Core Medical Features (Week 1)

1. Medical Records Service
2. Treatment Plans Service
3. Referrals Service (all 3 services)

### Phase 2: Patient Care Features (Week 2)

4. Outpatient Visit Service
5. Inpatient Admission Service (+ Bed + Ward)
6. Vital Signs Service
7. Symptoms Service

### Phase 3: Supporting Features (Week 3)

8. Messages Service
9. Reminders Service
10. Surgeries Service
11. Operation Theaters Service
12. Triage Service
13. Prescriptions Service
14. Laboratory Imaging Service

### Phase 4: Cleanup (Week 4)

15. Review and test all refactored services
16. Update documentation
17. Remove any remaining database operations

## Total Count

- **Routes Already Refactored**: 5
- **Routes Requiring Refactoring**: 14 main features (30+ route files)
- **Services to Create**: 17 new service classes
- **Estimated Effort**: 3-4 weeks

## Next Steps

1. Start with Phase 1 (Medical Records, Treatment Plans, Referrals)
2. Create service classes following the template
3. Move database operations from API routes to services
4. Update API routes to use services only
5. Test each refactored route
6. Verify no database operations remain in API routes

## Verification Command

After refactoring, run:

```bash
# Should return no results
grep -r "db\." apps/tenant/app/api/ --exclude-dir=node_modules
grep -r "prisma\." apps/tenant/app/api/ --exclude-dir=node_modules
grep -r "getTenantContext" apps/tenant/app/api/ --exclude-dir=node_modules
```

## Success Criteria

- ✅ All API routes use service layer only
- ✅ No `db.` or `prisma.` calls in API routes
- ✅ No `getTenantContext` calls in API routes
- ✅ All services use `getTenantContext`
- ✅ All services filter by `tenantId`
- ✅ All tests pass
- ✅ No regressions in functionality
