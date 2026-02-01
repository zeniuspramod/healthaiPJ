# Service Creation and Update Plan

**Date**: January 31, 2026  
**Purpose**: Comprehensive plan for creating missing services and updating non-compliant services  
**Status**: PLAN READY FOR EXECUTION

---

## Executive Summary

**Total Services to Create**: 37 new services  
**Total Services to Refactor**: 3 existing services  
**Total Services to Verify**: 2 existing services  
**Total Effort**: 60-80 hours (8-10 working days)

**Phases**:

1. **Phase 1**: Critical Core Services (3 services) - 2-3 days
2. **Phase 2**: High Priority Medical Services (13 services) - 4-5 days
3. **Phase 3**: Medium Priority Supporting Services (18 services) - 5-6 days
4. **Phase 4**: Low Priority Services (6 services) - 2-3 days
5. **Phase 5**: Refactor Existing Services (3 services) - 1 day

---

## Phase 1: Critical Core Services (Week 1)

### Priority: CRITICAL - Must be completed first

### Estimated Effort: 2-3 days

### Blocks: 14 API routes

These services are blocking most API route refactoring and must be created first.

### Service 1.1: PatientService

**File**: `apps/tenant/lib/services/patient-service.ts`  
**Priority**: CRITICAL  
**Estimated Effort**: 6-8 hours  
**Blocks**: 9 API routes

**Required Operations**:

- `create(tenantId, data)` - Create patient
- `findById(tenantId, id)` - Get patient by ID
- `findMany(tenantId, filters)` - List patients with pagination/search
- `update(tenantId, id, data)` - Update patient
- `delete(tenantId, id)` - Delete patient
- `search(tenantId, query)` - Search patients by name/phone/email

**Type Definitions Needed**:

```typescript
export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  dateOfBirth: Date;
  gender: string;
  address?: string;
  // ... other fields from Prisma schema
}

export interface UpdatePatientInput extends Partial<CreatePatientInput> {}

export interface PatientFilters {
  search?: string;
  page?: number;
  pageSize?: number;
  gender?: string;
  // ... other filters
}
```

**API Routes Depending On This**:

- apps/tenant/app/api/patients/route.ts (GET, POST)
- apps/tenant/app/api/patients/[id]/route.ts (GET, PUT, DELETE)
- apps/tenant/app/api/clinical/patients/route.ts

**Testing Requirements**:

- Unit tests for all CRUD operations
- Test tenant isolation
- Test search functionality
- Test pagination

### Service 1.2: StaffService

**File**: `apps/tenant/lib/services/staff-service.ts`  
**Priority**: CRITICAL  
**Estimated Effort**: 6-8 hours  
**Blocks**: 2 API routes

**Required Operations**:

- `create(tenantId, data)` - Create staff member
- `findById(tenantId, id)` - Get staff by ID
- `findMany(tenantId, filters)` - List staff with pagination/search
- `update(tenantId, id, data)` - Update staff
- `delete(tenantId, id)` - Soft delete staff
- `generateEmployeeId(tenantId)` - Generate unique employee ID

**Type Definitions Needed**:

```typescript
export interface CreateStaffInput {
  userId: string;
  employeeId: string;
  departmentId: string;
  position: string;
  specialization?: string;
  // ... other fields
}

export interface StaffFilters {
  search?: string;
  departmentId?: string;
  position?: string;
  page?: number;
  pageSize?: number;
}
```

**API Routes Depending On This**:

- apps/tenant/app/api/staff/route.ts (GET, POST)
- apps/tenant/app/api/staff/[id]/route.ts (GET, PUT, DELETE)

**Testing Requirements**:

- Unit tests for all CRUD operations
- Test employee ID generation
- Test soft delete
- Test tenant isolation

### Service 1.3: AppointmentService

**File**: `apps/tenant/lib/services/appointment-service.ts`  
**Priority**: CRITICAL  
**Estimated Effort**: 8-10 hours  
**Blocks**: 3 API routes

**Required Operations**:

- `create(tenantId, data)` - Create appointment
- `findById(tenantId, id)` - Get appointment by ID
- `findMany(tenantId, filters)` - List appointments with pagination
- `update(tenantId, id, data)` - Update appointment
- `delete(tenantId, id)` - Cancel appointment
- `book(tenantId, data)` - Book appointment with conflict check
- `checkConflicts(tenantId, doctorId, date, duration)` - Check scheduling conflicts

**Type Definitions Needed**:

```typescript
export interface CreateAppointmentInput {
  patientId: string;
  doctorId: string;
  appointmentDate: Date;
  duration: number;
  type: string;
  reason?: string;
  // ... other fields
}

export interface AppointmentFilters {
  patientId?: string;
  doctorId?: string;
  status?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  pageSize?: number;
}
```

**Integration**:

- Leverage existing `appointment-conflict-service.ts` for conflict detection
- Call `checkAppointmentConflict()` from book() method

**API Routes Depending On This**:

- apps/tenant/app/api/appointments/route.ts (GET, POST)
- apps/tenant/app/api/appointments/[id]/route.ts (GET, PUT, DELETE)
- apps/tenant/app/api/appointments/book/route.ts (POST)

**Testing Requirements**:

- Unit tests for all CRUD operations
- Test conflict detection integration
- Test booking workflow
- Test tenant isolation

---

## Phase 2: High Priority Medical Services (Week 2)

### Priority: HIGH - Required for major features

### Estimated Effort: 4-5 days

### Blocks: 20 API routes

### Laboratory Services (6 services)

#### Service 2.1: LaboratoryOrderService

**File**: `apps/tenant/lib/services/laboratory-order-service.ts`  
**Effort**: 6-8 hours  
**Operations**: CRUD + order processing, status updates  
**Blocks**: 3 API routes

#### Service 2.2: LaboratoryResultService

**File**: `apps/tenant/lib/services/laboratory-result-service.ts`  
**Effort**: 4-6 hours  
**Operations**: Result entry, retrieval, approval workflow  
**Blocks**: 1 API route

#### Service 2.3: LaboratoryTestService

**File**: `apps/tenant/lib/services/laboratory-test-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Test catalog management  
**Blocks**: 1 API route

#### Service 2.4: LaboratoryPackageService

**File**: `apps/tenant/lib/services/laboratory-package-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Package management  
**Blocks**: 1 API route

#### Service 2.5: LaboratorySampleService

**File**: `apps/tenant/lib/services/laboratory-sample-service.ts`  
**Effort**: 4-5 hours  
**Operations**: Sample tracking, barcode generation  
**Blocks**: 1 API route

#### Service 2.6: ImagingService

**File**: `apps/tenant/lib/services/imaging-service.ts`  
**Effort**: 4-6 hours  
**Operations**: Imaging order management  
**Blocks**: 1 API route

### Pharmacy Services (4 services)

#### Service 2.7: PharmacySalesService

**File**: `apps/tenant/lib/services/pharmacy-sales-service.ts`  
**Effort**: 6-8 hours  
**Operations**: Sales transactions with inventory updates  
**Blocks**: 1 API route  
**Note**: Requires transaction handling

#### Service 2.8: PharmacyPrescriptionService

**File**: `apps/tenant/lib/services/pharmacy-prescription-service.ts`  
**Effort**: 4-6 hours  
**Operations**: Prescription management  
**Blocks**: 1 API route

#### Service 2.9: PharmacyInventoryService

**File**: `apps/tenant/lib/services/pharmacy-inventory-service.ts`  
**Effort**: 6-8 hours  
**Operations**: Inventory management, stock tracking  
**Blocks**: 1 API route

#### Service 2.10: PharmacyDispenseService

**File**: `apps/tenant/lib/services/pharmacy-dispense-service.ts`  
**Effort**: 5-7 hours  
**Operations**: Dispensing operations  
**Blocks**: 1 API route

### Clinical Services (3 services)

#### Service 2.11: PrescriptionService

**File**: `apps/tenant/lib/services/prescription-service.ts`  
**Effort**: 5-7 hours  
**Operations**: Prescription orders, batch creation  
**Blocks**: 2 API routes

#### Service 2.12: OutpatientVisitService

**File**: `apps/tenant/lib/services/outpatient-visit-service.ts`  
**Effort**: 5-7 hours  
**Operations**: Visit management, consultation records  
**Blocks**: 2 API routes

#### Service 2.13: InpatientAdmissionService

**File**: `apps/tenant/lib/services/inpatient-admission-service.ts`  
**Effort**: 6-8 hours  
**Operations**: Admission management, bed assignment  
**Blocks**: 1 API route  
**Note**: Can leverage existing bed-allocation-service.ts

---

## Phase 3: Medium Priority Supporting Services (Week 3)

### Priority: MEDIUM - Required for supporting features

### Estimated Effort: 5-6 days

### Blocks: 18 API routes

### Referral Services (3 services)

#### Service 3.1: ReferralService

**File**: `apps/tenant/lib/services/referral-service.ts`  
**Effort**: 4-6 hours  
**Operations**: CRUD, status tracking  
**Blocks**: 2 API routes

#### Service 3.2: ReferringProviderService

**File**: `apps/tenant/lib/services/referring-provider-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Provider management  
**Blocks**: 1 API route

#### Service 3.3: CommissionRuleService

**File**: `apps/tenant/lib/services/commission-rule-service.ts`  
**Effort**: 2-3 hours  
**Operations**: Commission rule management  
**Blocks**: 1 API route  
**Note**: Can leverage existing commission-service.ts

### Telehealth Services (1 service)

#### Service 3.4: TelehealthService

**File**: `apps/tenant/lib/services/telehealth-service.ts`  
**Effort**: 6-8 hours  
**Operations**: Session management, start/end session, join info  
**Blocks**: 4 API routes

### Treatment & Clinical Services (4 services)

#### Service 3.5: TreatmentPlanService

**File**: `apps/tenant/lib/services/treatment-plan-service.ts`  
**Effort**: 4-6 hours  
**Operations**: CRUD, plan tracking  
**Blocks**: 2 API routes

#### Service 3.6: TriageService

**File**: `apps/tenant/lib/services/triage-service.ts`  
**Effort**: 4-6 hours  
**Operations**: CRUD, assessment management  
**Blocks**: 2 API routes

#### Service 3.7: SurgeryService

**File**: `apps/tenant/lib/services/surgery-service.ts`  
**Effort**: 5-7 hours  
**Operations**: CRUD, surgery scheduling  
**Blocks**: 2 API routes

#### Service 3.8: MedicalRecordService

**File**: `apps/tenant/lib/services/medical-record-service.ts`  
**Effort**: 4-6 hours  
**Operations**: Record management, access control  
**Blocks**: 1 API route

### Supporting Services (7 services)

#### Service 3.9: UserService

**File**: `apps/tenant/lib/services/user-service.ts`  
**Effort**: 4-6 hours  
**Operations**: User management  
**Blocks**: 1 API route

#### Service 3.10: InsurancePolicyService

**File**: `apps/tenant/lib/services/insurance-policy-service.ts`  
**Effort**: 4-6 hours  
**Operations**: Policy management, primary policy handling  
**Blocks**: 2 API routes

#### Service 3.11: PatientLifestyleService

**File**: `apps/tenant/lib/services/patient-lifestyle-service.ts`  
**Effort**: 3-5 hours  
**Operations**: Lifestyle tracking, history  
**Blocks**: 2 API routes

#### Service 3.12: MedicationService

**File**: `apps/tenant/lib/services/medication-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Medication catalog  
**Blocks**: 1 API route

#### Service 3.13: BedManagementService

**File**: `apps/tenant/lib/services/bed-management-service.ts`  
**Effort**: 2-3 hours  
**Operations**: Bed allocation wrapper  
**Blocks**: 1 API route  
**Note**: Wrapper around existing bed-allocation-service.ts

#### Service 3.14: WardManagementService

**File**: `apps/tenant/lib/services/ward-management-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Ward management  
**Blocks**: 1 API route

#### Service 3.15: DoctorService

**File**: `apps/tenant/lib/services/doctor-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Doctor management  
**Blocks**: 1 API route

---

## Phase 4: Low Priority Services (Week 4)

### Priority: LOW - Can be deferred

### Estimated Effort: 2-3 days

### Blocks: 6 API routes

#### Service 4.1: SocialDeterminantService

**File**: `apps/tenant/lib/services/social-determinant-service.ts`  
**Effort**: 2-3 hours  
**Operations**: SDOH tracking  
**Blocks**: 1 API route

#### Service 4.2: VitalSignService

**File**: `apps/tenant/lib/services/vital-sign-service.ts`  
**Effort**: 2-3 hours  
**Operations**: Vital sign tracking  
**Blocks**: 1 API route

#### Service 4.3: SymptomLogService

**File**: `apps/tenant/lib/services/symptom-log-service.ts`  
**Effort**: 2-3 hours  
**Operations**: Symptom logging  
**Blocks**: 1 API route

#### Service 4.4: MessageService

**File**: `apps/tenant/lib/services/message-service.ts`  
**Effort**: 3-4 hours  
**Operations**: Message management  
**Blocks**: 1 API route

#### Service 4.5: DepartmentService

**File**: `apps/tenant/lib/services/department-service.ts`  
**Effort**: 2-3 hours  
**Operations**: Department management  
**Blocks**: 1 API route

#### Service 4.6: InvoiceService

**File**: `apps/tenant/lib/services/invoice-service.ts`  
**Effort**: 4-6 hours  
**Operations**: Invoice management  
**Blocks**: 1 API route

---

## Phase 5: Refactor Existing Services (Week 4)

### Priority: HIGH - Fix non-compliant services

### Estimated Effort: 1 day

### Refactor 5.1: commission-service.ts

**File**: `apps/tenant/lib/services/commission-service.ts`  
**Priority**: HIGH  
**Estimated Effort**: 3-4 hours

**Changes Required**:

1. Replace `getDbClient()` with `getTenantContext(tenantId)`
2. Add proper type definitions for inputs/outputs
3. Add JSDoc comments for all methods
4. Add unit tests
5. Follow service template structure

**Before**:

```typescript
const db = await getDbClient()
await db.commissionRule.findMany({
  where: { tenantId, ... }
})
```

**After**:

```typescript
const { db } = await getTenantContext(tenantId)
await db.commissionRule.findMany({
  where: { tenantId, ... }
})
```

### Refactor 5.2: ai-scheduler-service.ts

**File**: `apps/tenant/lib/services/ai-scheduler-service.ts`  
**Priority**: HIGH  
**Estimated Effort**: 2-3 hours

**Changes Required**:

1. Replace `getApplicationClient()` with `getTenantContext(tenantId)`
2. Update all private methods to use `db` from context
3. Ensure tenantId is passed to all private methods
4. Add unit tests

**Before**:

```typescript
const prisma = getApplicationClient()
await prisma.user.findFirst({
  where: { id: doctorId, tenantId, ... }
})
```

**After**:

```typescript
const { db } = await getTenantContext(tenantId)
await db.user.findFirst({
  where: { id: doctorId, tenantId, ... }
})
```

### Refactor 5.3: Create tenant-notification-service.ts

**File**: `apps/tenant/lib/services/tenant-notification-service.ts`  
**Priority**: CRITICAL  
**Estimated Effort**: 4-6 hours

**Status**: MISSING IMPLEMENTATION (test file exists)

**Required Actions**:

1. Create service implementation
2. Implement notification methods
3. Use `getTenantContext(tenantId)` pattern
4. Follow service template structure
5. Add proper type definitions
6. Add JSDoc comments
7. Ensure tests pass

**Required Operations**:

- `create(tenantId, data)` - Create notification
- `findMany(tenantId, filters)` - List notifications
- `markAsRead(tenantId, id)` - Mark notification as read
- `delete(tenantId, id)` - Delete notification

### Cleanup 5.4: Remove appointment-conflict-service.example.ts

**File**: `apps/tenant/lib/services/appointment-conflict-service.example.ts`  
**Priority**: LOW  
**Estimated Effort**: 15 minutes

**Actions**:

1. Remove file from production code
2. Move to documentation/examples/ if needed
3. Update any references

---

## Service Template Structure

All services MUST follow this structure from `documentation/templates/service-template.ts`:

```typescript
// ============================================================================
// SECTION 1: IMPORTS AND TYPE DEFINITIONS
// ============================================================================

import { getTenantContext } from "@healthai/database";
import type { Model } from "@prisma/client";

export interface CreateModelInput {
  // Input fields
}

export interface UpdateModelInput extends Partial<CreateModelInput> {}

export interface ModelFilters {
  search?: string;
  page?: number;
  pageSize?: number;
}

// ============================================================================
// SECTION 2: SERVICE CLASS DEFINITION
// ============================================================================

export class ModelService {
  // ==========================================================================
  // SECTION 3: CRUD OPERATIONS
  // ==========================================================================

  static async create(
    tenantId: string,
    data: CreateModelInput,
  ): Promise<Model> {
    const { db } = await getTenantContext(tenantId);

    return db.model.create({
      data: {
        tenantId,
        ...data,
      },
    });
  }

  static async findById(tenantId: string, id: string): Promise<Model | null> {
    const { db } = await getTenantContext(tenantId);

    return db.model.findFirst({
      where: {
        id,
        tenantId,
      },
    });
  }

  static async findMany(
    tenantId: string,
    filters: ModelFilters = {},
  ): Promise<Model[]> {
    const { db } = await getTenantContext(tenantId);

    const where: any = { tenantId };

    if (filters.search) {
      where.OR = [{ name: { contains: filters.search, mode: "insensitive" } }];
    }

    return db.model.findMany({
      where,
      skip: filters.page ? (filters.page - 1) * (filters.pageSize || 10) : 0,
      take: filters.pageSize || 10,
      orderBy: { createdAt: "desc" },
    });
  }

  static async update(
    tenantId: string,
    id: string,
    data: UpdateModelInput,
  ): Promise<Model> {
    const { db } = await getTenantContext(tenantId);

    return db.model.updateMany({
      where: {
        id,
        tenantId,
      },
      data,
    });
  }

  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getTenantContext(tenantId);

    await db.model.deleteMany({
      where: {
        id,
        tenantId,
      },
    });
  }

  // ==========================================================================
  // SECTION 4: BUSINESS LOGIC METHODS
  // ==========================================================================

  // Add domain-specific methods here

  // ==========================================================================
  // SECTION 5: PRIVATE HELPER METHODS
  // ==========================================================================

  // Add private helper methods here
}
```

---

## Implementation Checklist

For each service, complete this checklist:

### Planning

- [ ] Review API routes that depend on this service
- [ ] Review Prisma schema for model fields
- [ ] Define input/output types
- [ ] Plan business logic methods

### Implementation

- [ ] Create service file
- [ ] Import getTenantContext
- [ ] Define type interfaces
- [ ] Implement create() method
- [ ] Implement findById() method
- [ ] Implement findMany() method with pagination
- [ ] Implement update() method
- [ ] Implement delete() method
- [ ] Implement business logic methods
- [ ] Add JSDoc comments
- [ ] Ensure all queries include tenantId filter

### Testing

- [ ] Create test file
- [ ] Test create() operation
- [ ] Test findById() operation
- [ ] Test findMany() with pagination
- [ ] Test update() operation
- [ ] Test delete() operation
- [ ] Test tenant isolation
- [ ] Test business logic methods
- [ ] Test error handling

### Integration

- [ ] Update API routes to use service
- [ ] Remove database operations from API routes
- [ ] Test API endpoints
- [ ] Verify no regressions

---

## Execution Strategy

### Parallel Development

Services can be developed in parallel by different developers:

**Developer 1**: Phase 1 (Critical Core Services)

- PatientService
- StaffService
- AppointmentService

**Developer 2**: Phase 2 (Laboratory Services)

- LaboratoryOrderService
- LaboratoryResultService
- LaboratoryTestService
- LaboratoryPackageService
- LaboratorySampleService
- ImagingService

**Developer 3**: Phase 2 (Pharmacy Services)

- PharmacySalesService
- PharmacyPrescriptionService
- PharmacyInventoryService
- PharmacyDispenseService

**Developer 4**: Phase 2 (Clinical Services) + Phase 5 (Refactoring)

- PrescriptionService
- OutpatientVisitService
- InpatientAdmissionService
- Refactor existing services

### Sequential Development

If working alone, follow this order:

**Week 1**: Phase 1 (Critical)

- Day 1-2: PatientService
- Day 2-3: StaffService
- Day 3-4: AppointmentService

**Week 2**: Phase 2 (High Priority)

- Day 1-2: Laboratory services
- Day 3-4: Pharmacy services
- Day 5: Clinical services

**Week 3**: Phase 3 (Medium Priority)

- Day 1-2: Referral and Telehealth services
- Day 3-4: Treatment and Clinical services
- Day 5: Supporting services

**Week 4**: Phase 4 & 5 (Low Priority + Refactoring)

- Day 1-2: Low priority services
- Day 3: Refactor existing services
- Day 4-5: Testing and verification

---

## Success Criteria

### Service Layer Complete When:

✅ All 37 missing services are created  
✅ All 3 non-compliant services are refactored  
✅ All services follow service template structure  
✅ All services use `getTenantContext(tenantId)`  
✅ All services have comprehensive unit tests  
✅ All services have proper type definitions  
✅ All services have JSDoc documentation  
✅ All API routes use services (no direct database operations)  
✅ Test coverage ≥ 80% for service layer  
✅ All tests pass

### Verification Commands

```bash
# Verify no database operations in API routes
grep -r "db\." apps/tenant/app/api/
grep -r "prisma\." apps/tenant/app/api/
grep -r "getDbClient" apps/tenant/app/api/
grep -r "getApplicationClient" apps/tenant/app/api/

# Should return no results (except test-db route)

# Verify all services use getTenantContext
grep -r "getTenantContext" apps/tenant/lib/services/

# Should return results for all service files

# Run tests
npm run test apps/tenant/lib/services/

# Should pass with ≥ 80% coverage

# Run TypeScript check
npm run type-check

# Should pass with 0 errors

# Run ESLint
npm run lint

# Should pass with 0 errors
```

---

## Risk Mitigation

### Risks and Mitigation Strategies

**Risk 1**: Breaking existing functionality

- **Mitigation**: Implement services first, then gradually migrate API routes
- **Mitigation**: Comprehensive testing before migration
- **Mitigation**: Feature flags for gradual rollout

**Risk 2**: Inconsistent patterns across services

- **Mitigation**: Use service template for all services
- **Mitigation**: Code review checklist
- **Mitigation**: Automated template compliance verification

**Risk 3**: Missing tenant isolation

- **Mitigation**: Always use getTenantContext(tenantId)
- **Mitigation**: Test tenant isolation for every service
- **Mitigation**: Automated verification script

**Risk 4**: Performance issues

- **Mitigation**: Implement pagination in all findMany() methods
- **Mitigation**: Add database indexes as needed
- **Mitigation**: Monitor query performance

**Risk 5**: Time overrun

- **Mitigation**: Start with Phase 1 (Critical) services
- **Mitigation**: Defer Phase 4 (Low Priority) if needed
- **Mitigation**: Parallel development if possible

---

## Summary

**Total Services**: 40 services (37 new + 3 refactor)  
**Total Effort**: 60-80 hours (8-10 working days)  
**Phases**: 5 phases over 4 weeks  
**Priority**: CRITICAL for API route refactoring

**Next Steps**:

1. Start with Phase 1 (PatientService, StaffService, AppointmentService)
2. Create service files following template
3. Implement CRUD operations
4. Add unit tests
5. Migrate API routes
6. Move to Phase 2

**Status**: READY FOR IMPLEMENTATION

---

**Plan Created**: January 31, 2026  
**Planner**: Kiro AI Assistant  
**Approved**: Pending User Review
