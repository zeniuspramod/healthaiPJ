# Task 7.1 Analysis: GET /api/patients

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/patients/route.ts`

### Current Behavior

**HTTP Method:** GET

**Authentication:**

- Requires authenticated user via `getCurrentUser()`
- Requires user to have a `tenantId`
- Returns 401 Unauthorized if not authenticated

**Query Parameters:**

- `search` (optional): Search term for filtering patients
  - Searches across: firstName, lastName, phone
  - Uses case-insensitive matching for firstName and lastName
  - Uses case-sensitive matching for phone

**Filtering Logic:**

- Always filters by `tenantId` (tenant isolation)
- Always filters by `isActive: true` (only active patients)
- If `search` parameter provided:
  - OR condition across firstName, lastName, phone fields
  - firstName: case-insensitive contains
  - lastName: case-insensitive contains
  - phone: case-sensitive contains

**Ordering:**

- Orders by `createdAt` descending (newest first)

**Pagination:**

- Hard limit of 50 results (`take: 50`)
- No skip/offset parameter
- No pagination metadata returned

**⚠️ APPROVED CHANGE:** User requested to change pagination to 10 as default with lazy loading support

**Response Schema:**

```typescript
Array<{
  id: string;
  tenantId: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: DateTime | null;
  age: number | null;
  gender: string;
  phone: string;
  email: string | null;
  aadharNumber: string | null;
  abhaId: string | null;
  abhaAddress: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  bloodGroup: string | null;
  allergies: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  guardianRelation: string | null;
  whatsappConsent: boolean;
  whatsappConsentDate: DateTime | null;
  isActive: boolean;
  createdAt: DateTime;
  updatedAt: DateTime;
}>;
```

**Error Handling:**

- 401: Unauthorized (no user or no tenantId)
- 500: Internal server error with error message

### Database Queries to Extract

**Query 1: Patient List with Search**

```typescript
await db.patient.findMany({
  where: {
    tenantId: user.tenantId,
    isActive: true,
    OR: [
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
    ],
  },
  orderBy: { createdAt: "desc" },
  take: 50,
});
```

### Prisma Schema Fields (Verified)

All fields used in the current implementation exist in the Prisma schema:

- ✅ id
- ✅ tenantId
- ✅ mrn
- ✅ firstName
- ✅ lastName
- ✅ dateOfBirth
- ✅ age
- ✅ gender
- ✅ phone
- ✅ email
- ✅ aadharNumber
- ✅ abhaId
- ✅ abhaAddress
- ✅ addressLine1
- ✅ addressLine2
- ✅ city
- ✅ state
- ✅ pincode
- ✅ bloodGroup
- ✅ allergies
- ✅ guardianName
- ✅ guardianPhone
- ✅ guardianRelation
- ✅ whatsappConsent
- ✅ whatsappConsentDate
- ✅ isActive
- ✅ createdAt
- ✅ updatedAt

### Existing PatientService Analysis

The PatientService already exists at `packages/services/src/diagnostic/patient-service.ts` with the following methods:

**Existing Methods:**

1. `createPatient()` - Creates new patient with auto-generated MRN
2. `searchPatients()` - Searches by name, phone, or MRN (returns limited fields)
3. `getPatientById()` - Gets single patient by ID
4. `getPatientByMRN()` - Gets single patient by MRN
5. `updatePatient()` - Updates patient details
6. `listPatients()` - Lists all patients with pagination (basic)
7. `getPatientStats()` - Gets patient statistics with related orders

**Key Observations:**

- `searchPatients()` exists but returns limited fields (select clause)
- `listPatients()` exists but doesn't support search filtering
- Neither method exactly matches the current API behavior
- Need to create a new `getPatients()` method that:
  - Supports search parameter
  - Returns all patient fields (no select clause)
  - Filters by isActive: true
  - Limits to 50 results
  - Orders by createdAt desc

### Impacted Pages

Based on the API endpoint, the following pages likely use this API:

1. **Patient List Page** - Main patient listing/search interface
2. **Patient Search Components** - Any component that searches for patients
3. **Dashboard** - If it displays recent patients

### Refactoring Plan

**Service Method to Create:**

- `PatientService.getPatients(tenantId, filters)`
  - Accept tenantId and optional search parameter
  - Accept optional skip and take parameters for pagination
  - Apply isActive: true filter
  - Support search across firstName, lastName, phone
  - Return all patient fields
  - **Default limit to 10 results (changed from 50)**
  - Support lazy loading with skip parameter
  - Order by createdAt desc

**API Route Changes:**

- Remove direct Prisma client usage
- Call `PatientService.getPatients()`
- Add support for `skip` and `take` query parameters
- Default `take` to 10 (changed from 50)
- Maintain exact response schema
- Preserve all error handling behavior

### Requirements Mapping

- **Requirement 2.1**: Move GET /api/patients database queries to PatientService ✅
- **Requirement 2.4**: Support all existing search parameters ✅
- **Requirement 4.1**: Preserve exact request schema ✅
- **Requirement 4.2**: Preserve exact response schema ✅

## Next Steps

1. Present this analysis to user for approval (Task 7.2)
2. Create `PatientService.getPatients()` method (Task 7.3)
3. Update API route to use service method (Task 7.4)
4. Provide manual testing instructions (Task 7.5)
