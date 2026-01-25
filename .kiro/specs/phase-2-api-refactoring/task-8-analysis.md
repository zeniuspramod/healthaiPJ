# Task 8.1 Analysis: GET /api/patients/[id]

## Current Implementation Analysis

### File Location

`apps/tenant/app/api/patients/[id]/route.ts`

### Current Behavior

**Authentication:**

- Uses NextAuth session (`auth()`)
- Requires authenticated user with `session.user`
- Returns 401 UNAUTHORIZED if not authenticated

**Authorization:**

- Filters by `tenantId` from session (`session.user.tenantId`)
- Uses `findFirst` with tenant filter to ensure tenant isolation

**Database Query:**
The API makes a single Prisma query with extensive includes:

```typescript
await prisma.patient.findFirst({
  where: {
    id,
    tenantId: session.user.tenantId,
  },
  include: {
    appointments: { take: 10, orderBy: { appointmentDate: "desc" } },
    medicalRecords: { take: 20, orderBy: { visitDate: "desc" } },
    treatmentPlans: { where: { status: "active" } },
    invoices: { take: 5, orderBy: { invoiceDate: "desc" } },
    prescriptionOrders: { take: 10, orderBy: { prescribedDate: "desc" } },
    labOrders: { take: 10, orderBy: { orderDate: "desc" } },
    consents: { orderBy: { grantedDate: "desc" } },
    documents: { orderBy: { uploadDate: "desc" } },
    symptomLogs: { take: 20, orderBy: { onset: "desc" } },
    surveyResponses: { take: 5, orderBy: { submittedAt: "desc" } },
    conditions: { where: { status: "active" } },
    insurancePolicies: { where: { status: "active" } },
    lifestyle: true,
    socialDeterminants: true,
    mentalHealthAssessments: { take: 5, orderBy: { assessmentDate: "desc" } },
    careGaps: { where: { status: "open" } },
    journeyStages: { orderBy: { startDate: "desc" } },
    reminders: { where: { status: "pending" } },
    vitalSigns: { orderBy: { recordedAt: "desc" }, take: 20 },
    aiInsights: { take: 5, orderBy: { generatedAt: "desc" } },
  },
});
```

**Response Handling:**

- Returns 404 NOT_FOUND if patient not found
- Returns 200 with full patient object including all related data
- Uses `successResponse()` helper for success
- Uses `handleApiError()` for error handling

### Response Schema

The response includes:

- All patient fields from the Patient model
- Related data with specific limits and filters:
  - Last 10 appointments (desc by date)
  - Last 20 medical records (desc by visit date)
  - Active treatment plans only
  - Last 5 invoices (desc by date)
  - Last 10 prescription orders (desc by date)
  - Last 10 lab orders (desc by date)
  - All consents (desc by granted date)
  - All documents (desc by upload date)
  - Last 20 symptom logs (desc by onset)
  - Last 5 survey responses (desc by submitted date)
  - Active conditions only
  - Active insurance policies only
  - Lifestyle data (single record)
  - Social determinants (single record)
  - Last 5 mental health assessments (desc by date)
  - Open care gaps only
  - All journey stages (desc by start date)
  - Pending reminders only
  - Last 20 vital signs (desc by recorded date)
  - Last 5 AI insights (desc by generated date)

### Status Codes

- **200**: Success with patient data
- **401**: Unauthorized (no session)
- **404**: Patient not found
- **500**: Internal server error (via handleApiError)

### Error Messages

- "Unauthorized" (401)
- "Patient not found" (404)
- Generic error handling via `handleApiError()`

## Prisma Schema Verification

### Patient Model Fields (from diagnostic schema)

The Patient model in `packages/database/prisma/diagnostic/schema.prisma` includes:

- Core fields: id, tenantId, mrn
- Demographics: firstName, lastName, dateOfBirth, age, gender, phone, email
- India-specific: aadharNumber, abhaId, abhaAddress
- Address: addressLine1, addressLine2, city, state, pincode
- Medical: bloodGroup, allergies
- Pediatric: guardianName, guardianPhone, guardianRelation
- Communication: whatsappConsent, whatsappConsentDate
- Status: isActive, createdAt, updatedAt

### Verified Relationships

From the schema, Patient has these relationships:

- ✅ appointments: Appointment[]
- ✅ labOrders: LabOrder[]
- ✅ labResults: LabResult[]
- ✅ imagingOrders: ImagingOrder[]
- ✅ consultations: Consultation[]

### ⚠️ CRITICAL SCHEMA MISMATCH DETECTED

The current API includes many relationships that **DO NOT exist** in the Prisma schema:

- ❌ medicalRecords
- ❌ treatmentPlans
- ❌ invoices
- ❌ prescriptionOrders
- ❌ consents
- ❌ documents
- ❌ symptomLogs
- ❌ surveyResponses
- ❌ conditions
- ❌ insurancePolicies
- ❌ lifestyle
- ❌ socialDeterminants
- ❌ mentalHealthAssessments
- ❌ careGaps
- ❌ journeyStages
- ❌ reminders
- ❌ vitalSigns
- ❌ aiInsights

**This means the current API will fail at runtime when trying to include these non-existent relationships.**

## Existing PatientService Analysis

The PatientService already has a `getPatientById()` method:

```typescript
static async getPatientById(tenantId: string, patientId: string) {
  const { db } = await getDiagnosticTenantContext(tenantId);

  const patient = await db.patient.findFirst({
    where: {
      id: patientId,
      tenantId,
    },
  });

  if (!patient) {
    throw new Error("Patient not found");
  }

  return patient;
}
```

**Current method characteristics:**

- ✅ Uses tenant context
- ✅ Verifies tenant ownership
- ✅ Throws error if not found
- ❌ Does NOT include any related data
- ❌ Returns only basic patient fields

## Refactoring Strategy

### Option 1: Include Only Valid Relationships (RECOMMENDED)

Enhance `getPatientById()` to include ONLY the relationships that exist in the schema:

- appointments (with limit and ordering)
- labOrders (with limit and ordering)
- labResults (with limit and ordering)
- imagingOrders (with limit and ordering)
- consultations (with limit and ordering)

### Option 2: Keep Minimal (Basic Patient Only)

Keep the existing method as-is, returning only basic patient data without relationships.

### Recommendation

**Option 1** is recommended because:

1. The current API clearly expects related data
2. The impacted pages (Patient details page) likely depend on this data
3. We can include the valid relationships that exist in the schema
4. This maintains backward compatibility for the relationships that actually work

However, we MUST:

- Remove all non-existent relationship includes
- Document this breaking change for the user
- Provide clear testing instructions to verify the impact

## Database Queries to Extract

1. **Main patient query with valid includes:**
   ```typescript
   await prisma.patient.findFirst({
     where: { id, tenantId },
     include: {
       appointments: { take: 10, orderBy: { appointmentDate: "desc" } },
       labOrders: { take: 10, orderBy: { orderDate: "desc" } },
       labResults: { take: 20, orderBy: { createdAt: "desc" } },
       imagingOrders: { take: 10, orderBy: { createdAt: "desc" } },
       consultations: { take: 10, orderBy: { createdAt: "desc" } },
     },
   });
   ```

## Impact Assessment

### Impacted Pages

- Patient details page in tenant portal
- Any component that displays full patient information with related data

### Breaking Changes

⚠️ **CRITICAL**: This refactoring will remove many non-existent relationships from the response:

- medicalRecords, treatmentPlans, invoices, prescriptionOrders
- consents, documents, symptomLogs, surveyResponses
- conditions, insurancePolicies, lifestyle, socialDeterminants
- mentalHealthAssessments, careGaps, journeyStages, reminders
- vitalSigns, aiInsights

**These fields were never working** (they would cause runtime errors), but if any frontend code expects them, it will need to be updated.

### User Approval Required

The user MUST be informed about:

1. The schema mismatch in the current implementation
2. The relationships that will be removed (because they don't exist)
3. The relationships that will be kept (because they do exist)
4. The potential impact on the patient details page

## Requirements Validation

- ✅ **Requirement 2.2**: Single patient retrieval logic will be moved to PatientService
- ✅ **Requirement 4.2**: Response schema will be preserved (for valid fields only)
- ✅ **Requirement 2.6**: Will use ONLY fields from Prisma schema
- ✅ **Requirement 2.7**: Will maintain tenant isolation using getDiagnosticTenantContext
- ✅ **Requirement 12.1**: Tenant context will be used for filtering
