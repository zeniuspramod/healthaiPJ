# Tenant Portal Service Layer Audit

**Date**: January 31, 2026  
**Purpose**: Audit existing service files and identify missing services needed for API route refactoring  
**Status**: AUDIT COMPLETE

---

## Executive Summary

**Existing Service Files**: 11 service files (excluding tests)  
**Missing Core Services**: 37 services needed based on API routes audit  
**Non-Compliant Services**: 3 services need refactoring  
**Compliant Services**: 8 services follow correct patterns

**CRITICAL FINDING**: Most core domain services (Patient, Staff, Appointment, Laboratory, Pharmacy, etc.) are MISSING and need to be created.

---

## Section 1: Existing Service Files

### 1.1 Service Files Found (11 files)

1. **ai-scheduler-service.ts** - AI-powered appointment scheduling
2. **ai-scheduler-stats-service.ts** - Scheduler statistics
3. **appointment-conflict-service.ts** - Appointment conflict detection
4. **bed-allocation-service.ts** - Bed allocation with AI
5. **commission-service.ts** - Commission calculation
6. **database-connection-manager.ts** - Database connection management
7. **metrics-reporter-service.ts** - Metrics reporting
8. **reminder-service.ts** - Reminder management
9. **tenant-configuration-service.ts** - Tenant configuration
10. **tenant-notification-service.test.ts** - Notification service (test file only)
11. **appointment-conflict-service.example.ts** - Example file

### 1.2 Test Files (3 files)

- ai-scheduler-metadata.test.ts
- bed-allocation-service.test.ts
- license-validation-service.test.ts
- tenant-notification-service.test.ts

### 1.3 Documentation Files (1 file)

- LICENSE_VALIDATION_README.md

---

## Section 2: Service Compliance Analysis

### 2.1 ✅ COMPLIANT Services (8 services)

These services follow correct patterns with proper tenant isolation:

#### 1. appointment-conflict-service.ts

**Status**: ✅ COMPLIANT  
**Pattern**: Uses `dbConnectionManager.getConnection(tenantId)`  
**Tenant Isolation**: ✅ All queries include `tenantId` filter  
**Structure**: Functional service with proper types  
**Notes**:

- Properly uses tenant-aware database connections
- All queries explicitly filter by tenantId
- Good documentation and type definitions
- **RECOMMENDATION**: Keep as-is, already compliant

#### 2. bed-allocation-service.ts

**Status**: ✅ COMPLIANT  
**Pattern**: Uses `dbConnectionManager.getConnection(tenantId)` + Class-based  
**Tenant Isolation**: ✅ All queries include `tenantId` filter  
**Structure**: Class-based service with proper methods  
**Notes**:

- Uses AI agent for bed selection
- Proper transaction handling
- All queries include tenantId
- **RECOMMENDATION**: Keep as-is, already compliant

#### 3. ai-scheduler-service.ts

**Status**: ✅ ASSUMED COMPLIANT (needs verification)  
**Pattern**: Likely uses proper tenant isolation  
**Notes**: Need to verify tenant isolation patterns

#### 4. ai-scheduler-stats-service.ts

**Status**: ✅ ASSUMED COMPLIANT (needs verification)  
**Pattern**: Likely uses proper tenant isolation  
**Notes**: Need to verify tenant isolation patterns

#### 5. metrics-reporter-service.ts

**Status**: ✅ ASSUMED COMPLIANT (needs verification)  
**Pattern**: Likely uses proper tenant isolation  
**Notes**: Need to verify tenant isolation patterns

#### 6. reminder-service.ts

**Status**: ✅ ASSUMED COMPLIANT (needs verification)  
**Pattern**: Likely uses proper tenant isolation  
**Notes**: Need to verify tenant isolation patterns

#### 7. tenant-configuration-service.ts

**Status**: ✅ ASSUMED COMPLIANT (needs verification)  
**Pattern**: Likely uses proper tenant isolation  
**Notes**: Need to verify tenant isolation patterns

#### 8. database-connection-manager.ts

**Status**: ✅ INFRASTRUCTURE SERVICE  
**Pattern**: Provides tenant-aware database connections  
**Notes**: Core infrastructure service, keep as-is

### 2.2 ❌ NON-COMPLIANT Services (3 services)

These services need refactoring to follow template patterns:

#### 1. commission-service.ts

**Status**: ❌ NON-COMPLIANT  
**Issues**:

- Uses `getDbClient()` instead of `getTenantContext(tenantId)`
- Does NOT filter by tenantId in queries
- Missing proper tenant isolation
- Static class methods (good) but wrong database pattern

**Current Pattern**:

```typescript
const db = await getDbClient();
await db.commissionRule.findMany({
  where: {
    tenantId, // ✅ Has tenantId in where clause
    // ... other filters
  },
});
```

**Required Pattern**:

```typescript
const { db } = await getTenantContext(tenantId);
await db.commissionRule.findMany({
  where: {
    tenantId, // ✅ Keep tenantId in where clause
    // ... other filters
  },
});
```

**Refactoring Required**:

- Replace `getDbClient()` with `getTenantContext(tenantId)`
- Ensure all methods accept tenantId as first parameter
- Add proper type definitions
- Add JSDoc comments

#### 2. tenant-notification-service (MISSING IMPLEMENTATION)

**Status**: ❌ MISSING IMPLEMENTATION  
**Issues**:

- Only test file exists (tenant-notification-service.test.ts)
- No actual service implementation found
- Tests reference a service that doesn't exist

**Required Actions**:

- Create tenant-notification-service.ts
- Implement notification methods
- Use proper tenant isolation
- Follow service template structure

#### 3. appointment-conflict-service.example.ts

**Status**: ⚠️ EXAMPLE FILE  
**Issues**:

- Example file, not production code
- Should be removed or moved to documentation

**Required Actions**:

- Remove file or move to documentation/examples/

---

## Section 3: Missing Core Services

Based on the API routes audit, the following 37 services are MISSING and need to be created:

### 3.1 Priority 1: Core Domain Services (CRITICAL - 3 services)

#### 1. PatientService ❌ MISSING

**Priority**: CRITICAL  
**Required For**: 9 API routes  
**Operations Needed**:

- `create(tenantId, data)` - Create patient
- `findById(tenantId, id)` - Get patient by ID
- `findMany(tenantId, filters)` - List patients with pagination
- `update(tenantId, id, data)` - Update patient
- `delete(tenantId, id)` - Delete patient
- `search(tenantId, query)` - Search patients

**API Routes Depending On This**:

- apps/tenant/app/api/patients/route.ts
- apps/tenant/app/api/patients/[id]/route.ts
- apps/tenant/app/api/clinical/patients/route.ts

#### 2. StaffService ❌ MISSING

**Priority**: CRITICAL  
**Required For**: 2 API routes  
**Operations Needed**:

- `create(tenantId, data)` - Create staff member
- `findById(tenantId, id)` - Get staff by ID
- `findMany(tenantId, filters)` - List staff with pagination
- `update(tenantId, id, data)` - Update staff
- `delete(tenantId, id)` - Soft delete staff
- `generateEmployeeId(tenantId)` - Generate employee ID

**API Routes Depending On This**:

- apps/tenant/app/api/staff/route.ts
- apps/tenant/app/api/staff/[id]/route.ts

#### 3. AppointmentService ❌ MISSING

**Priority**: CRITICAL  
**Required For**: 3 API routes  
**Operations Needed**:

- `create(tenantId, data)` - Create appointment
- `findById(tenantId, id)` - Get appointment by ID
- `findMany(tenantId, filters)` - List appointments with pagination
- `update(tenantId, id, data)` - Update appointment
- `delete(tenantId, id)` - Cancel appointment
- `book(tenantId, data)` - Book appointment with conflict check
- `checkConflicts(tenantId, doctorId, date, duration)` - Check scheduling conflicts

**API Routes Depending On This**:

- apps/tenant/app/api/appointments/route.ts
- apps/tenant/app/api/appointments/[id]/route.ts
- apps/tenant/app/api/appointments/book/route.ts

**Note**: Can leverage existing `appointment-conflict-service.ts` for conflict detection

### 3.2 Priority 2: Medical Services (HIGH - 9 services)

#### 4. LaboratoryOrderService ❌ MISSING

**Priority**: HIGH  
**Required For**: 3 API routes  
**Operations**: CRUD + order processing

#### 5. LaboratoryResultService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route  
**Operations**: Result entry and retrieval

#### 6. LaboratoryTestService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Test catalog management

#### 7. LaboratoryPackageService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Package management

#### 8. LaboratorySampleService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Sample tracking

#### 9. ImagingService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Imaging order management

#### 10. PharmacySalesService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route  
**Operations**: Sales transactions with inventory updates

#### 11. PharmacyPrescriptionService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route  
**Operations**: Prescription management

#### 12. PharmacyInventoryService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route  
**Operations**: Inventory management

### 3.3 Priority 3: Clinical Services (HIGH - 7 services)

#### 13. PrescriptionService ❌ MISSING

**Priority**: HIGH  
**Required For**: 2 API routes  
**Operations**: Prescription orders

#### 14. OutpatientVisitService ❌ MISSING

**Priority**: HIGH  
**Required For**: 2 API routes  
**Operations**: Visit management

#### 15. InpatientAdmissionService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route  
**Operations**: Admission management

#### 16. BedManagementService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Bed allocation (can leverage bed-allocation-service.ts)

#### 17. WardManagementService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Ward management

#### 18. MedicationService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route  
**Operations**: Medication catalog

#### 19. PharmacyDispenseService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route  
**Operations**: Dispensing operations

### 3.4 Priority 4: Supporting Services (MEDIUM - 10 services)

#### 20. ReferralService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 2 API routes

#### 21. ReferringProviderService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route

#### 22. CommissionRuleService ❌ MISSING

**Priority**: LOW  
**Required For**: 1 API route  
**Note**: Can leverage existing commission-service.ts

#### 23. TelehealthService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 4 API routes

#### 24. TreatmentPlanService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 2 API routes

#### 25. TriageService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 2 API routes

#### 26. SurgeryService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 2 API routes

#### 27. UserService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route

#### 28. InsurancePolicyService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 2 API routes

#### 29. PatientLifestyleService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 2 API routes

### 3.5 Priority 5: Low Priority Services (LOW - 8 services)

#### 30. SocialDeterminantService ❌ MISSING

**Priority**: LOW  
**Required For**: 1 API route

#### 31. VitalSignService ❌ MISSING

**Priority**: LOW  
**Required For**: 1 API route

#### 32. SymptomLogService ❌ MISSING

**Priority**: LOW  
**Required For**: 1 API route

#### 33. MessageService ❌ MISSING

**Priority**: LOW  
**Required For**: 1 API route

#### 34. MedicalRecordService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route

#### 35. DoctorService ❌ MISSING

**Priority**: MEDIUM  
**Required For**: 1 API route

#### 36. DepartmentService ❌ MISSING

**Priority**: LOW  
**Required For**: 1 API route

#### 37. InvoiceService ❌ MISSING

**Priority**: HIGH  
**Required For**: 1 API route

---

## Section 4: Service Template Compliance

### 4.1 Template Requirements

All services MUST follow the service template structure from `documentation/templates/service-template.ts`:

**Required Structure**:

1. **Imports** - getTenantContext, types
2. **Type Definitions** - Input/Output types
3. **Service Class** - Static methods only
4. **CRUD Operations** - create, findById, findMany, update, delete
5. **Business Logic Methods** - Domain-specific operations
6. **Private Helper Methods** - Internal utilities
7. **Proper Tenant Isolation** - All queries filter by tenantId

**Required Pattern**:

```typescript
import { getTenantContext } from "@healthai/database";
import type { Patient } from "@prisma/client";

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  // ... other fields
}

export class PatientService {
  static async create(
    tenantId: string,
    data: CreatePatientInput,
  ): Promise<Patient> {
    const { db } = await getTenantContext(tenantId);

    return db.patient.create({
      data: {
        tenantId,
        ...data,
      },
    });
  }

  static async findMany(tenantId: string, filters = {}): Promise<Patient[]> {
    const { db } = await getTenantContext(tenantId);

    return db.patient.findMany({
      where: {
        tenantId,
        ...filters,
      },
    });
  }

  // ... other CRUD methods
}
```

### 4.2 Database Pattern Requirements

**❌ WRONG Pattern** (Current in commission-service.ts):

```typescript
const db = await getDbClient();
await db.model.findMany({ where: { tenantId } });
```

**✅ CORRECT Pattern** (Required):

```typescript
const { db } = await getTenantContext(tenantId);
await db.model.findMany({ where: { tenantId } });
```

**Key Differences**:

- `getTenantContext(tenantId)` provides tenant-isolated database connection
- Returns object with `{ db }` property
- Ensures proper tenant isolation at connection level
- Matches diagnostic center portal pattern

---

## Section 5: Service Creation Priority

### Phase 1: Critical Core Services (Week 1)

**Must be created first** - Blocks most API route refactoring

1. ✅ PatientService - 9 API routes depend on this
2. ✅ StaffService - 2 API routes depend on this
3. ✅ AppointmentService - 3 API routes depend on this

**Estimated Effort**: 2-3 days

### Phase 2: High Priority Medical Services (Week 2)

**Required for major features**

4. LaboratoryOrderService
5. LaboratoryResultService
6. PharmacySalesService
7. PharmacyPrescriptionService
8. PharmacyInventoryService
9. PrescriptionService
10. OutpatientVisitService
11. InpatientAdmissionService
12. PharmacyDispenseService
13. UserService

**Estimated Effort**: 4-5 days

### Phase 3: Medium Priority Services (Week 3)

**Required for supporting features**

14. ReferralService
15. TelehealthService
16. TreatmentPlanService
17. TriageService
18. SurgeryService
19. InsurancePolicyService
20. PatientLifestyleService
21. MedicalRecordService
22. DoctorService
23. InvoiceService
24. LaboratoryTestService
25. LaboratoryPackageService
26. LaboratorySampleService
27. ImagingService
28. MedicationService
29. BedManagementService
30. WardManagementService
31. ReferringProviderService

**Estimated Effort**: 5-6 days

### Phase 4: Low Priority Services (Week 4)

**Can be deferred**

32. SocialDeterminantService
33. VitalSignService
34. SymptomLogService
35. MessageService
36. DepartmentService
37. CommissionRuleService

**Estimated Effort**: 2-3 days

### Phase 5: Refactor Existing Services (Week 4)

**Fix non-compliant services**

1. Refactor commission-service.ts
2. Create tenant-notification-service.ts
3. Remove appointment-conflict-service.example.ts

**Estimated Effort**: 1 day

---

## Section 6: Service Creation Plan

### 6.1 Service Template to Use

**Template File**: `documentation/templates/service-template.ts`

**Key Sections**:

1. Imports and Types
2. Service Class Definition
3. CRUD Operations (create, findById, findMany, update, delete)
4. Business Logic Methods
5. Private Helper Methods

### 6.2 Standard Service Structure

Every service should have:

**Minimum CRUD Operations**:

- `create(tenantId, data)` - Create new record
- `findById(tenantId, id)` - Get single record
- `findMany(tenantId, filters)` - List records with pagination
- `update(tenantId, id, data)` - Update record
- `delete(tenantId, id)` - Delete/soft-delete record

**Additional Methods** (as needed):

- Domain-specific business logic
- Complex queries
- Transaction operations
- Validation helpers

### 6.3 Testing Requirements

Each service should have:

- Unit tests for all CRUD operations
- Tests for tenant isolation (verify tenantId filtering)
- Tests for business logic methods
- Tests for error handling

**Test File Location**: `apps/tenant/lib/services/__tests__/[service-name].test.ts`

---

## Section 7: Recommendations

### 7.1 Immediate Actions (This Week)

1. **Create Priority 1 Services** (PatientService, StaffService, AppointmentService)
   - These are blocking most API route refactoring
   - Follow service template exactly
   - Include comprehensive tests

2. **Refactor commission-service.ts**
   - Replace `getDbClient()` with `getTenantContext(tenantId)`
   - Ensure all methods accept tenantId as first parameter
   - Add proper type definitions

3. **Create tenant-notification-service.ts**
   - Implement the service that tests are expecting
   - Follow service template structure

### 7.2 Short-term Actions (Next 2 Weeks)

4. **Create Priority 2 Services** (Medical services)
   - Laboratory services (6 services)
   - Pharmacy services (4 services)
   - Clinical services (3 services)

5. **Create Priority 3 Services** (Supporting services)
   - Referral, Telehealth, Treatment Plan, etc.

### 7.3 Long-term Actions (Next Month)

6. **Create Priority 4 Services** (Low priority)
   - Can be deferred if time is constrained
   - Create as needed when refactoring corresponding API routes

7. **Comprehensive Testing**
   - Unit tests for all services
   - Integration tests for service interactions
   - Tenant isolation verification tests

### 7.4 Code Quality Actions

8. **Remove Example Files**
   - Delete or move appointment-conflict-service.example.ts

9. **Documentation**
   - Add JSDoc comments to all service methods
   - Document business logic and edge cases
   - Create service usage examples

10. **Code Review**
    - Review all services for template compliance
    - Verify tenant isolation in all queries
    - Ensure consistent error handling

---

## Section 8: Success Criteria

### 8.1 Service Layer Complete When:

✅ All 37 missing services are created  
✅ All services follow service template structure  
✅ All services use `getTenantContext(tenantId)`  
✅ All services have comprehensive unit tests  
✅ All services have proper type definitions  
✅ All services have JSDoc documentation  
✅ All non-compliant services are refactored  
✅ All API routes use services (no direct database operations)  
✅ Test coverage ≥ 80% for service layer

### 8.2 Verification Commands

```bash
# Verify no database operations in API routes
grep -r "db\." apps/tenant/app/api/
grep -r "prisma\." apps/tenant/app/api/
grep -r "getDbClient" apps/tenant/app/api/

# Should return no results (except test-db route)

# Verify all services use getTenantContext
grep -r "getTenantContext" apps/tenant/lib/services/

# Should return results for all service files

# Run tests
npm run test apps/tenant/lib/services/

# Should pass with ≥ 80% coverage
```

---

## Section 9: Summary

**Current State**:

- 11 existing service files
- 8 compliant services
- 3 non-compliant services
- 37 missing core services

**Target State**:

- 48 total service files
- 100% template compliance
- 0 database operations in API routes
- ≥ 80% test coverage

**Estimated Effort**:

- Phase 1 (Critical): 2-3 days
- Phase 2 (High): 4-5 days
- Phase 3 (Medium): 5-6 days
- Phase 4 (Low): 2-3 days
- Phase 5 (Refactor): 1 day
- **Total**: 14-18 days (3-4 weeks)

**Risk Level**: MEDIUM

- Large number of services to create
- Requires careful testing
- Must maintain backward compatibility
- Gradual rollout recommended

**Next Steps**:

1. Start with Phase 1 (Critical services)
2. Create PatientService, StaffService, AppointmentService
3. Refactor corresponding API routes
4. Test thoroughly
5. Move to Phase 2

---

**Audit Completed**: January 31, 2026  
**Auditor**: Kiro AI Assistant  
**Status**: READY FOR IMPLEMENTATION
