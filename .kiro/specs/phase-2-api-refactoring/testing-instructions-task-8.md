# Manual Testing Instructions: Task 8 - GET /api/patients/[id]

## Overview

This document provides manual testing instructions for the refactored GET /api/patients/[id] API endpoint in the diagnostic-center portal.

## Changes Made

### API Route Changes

- **File**: `apps/diagnostic-center/app/api/patients/[id]/route.ts`
- **Changes**:
  - Removed all raw Prisma database queries
  - Now uses `PatientService.getPatientById()` method
  - Maintains tenant isolation
  - Follows api-template.ts structure

### Service Layer Changes

- **File**: `packages/services/src/diagnostic/patient-service.ts`
- **Method**: `getPatientById()`
- **Changes**:
  - Enhanced to include related data (appointments, lab orders, lab results, imaging orders, consultations)
  - Includes last 10 appointments (desc by date)
  - Includes last 10 lab orders (desc by date)
  - Includes last 20 lab results (desc by date)
  - Includes last 10 imaging orders (desc by date)
  - Includes last 10 consultations (desc by date)
  - Verifies tenant ownership
  - Throws error if patient not found

### Frontend Changes

- **File**: `apps/diagnostic-center/app/dashboard/patients/[id]/page.tsx`
- **New Components**:
  - `LabOrdersTable` - Displays lab orders in table format
  - `LabResultsTable` - Displays lab results in table format
  - `AppointmentsTable` - Displays appointments in table format
- **Changes**:
  - Updated to use new table components
  - Maintains 3-tab structure (Lab Orders, Results & Reports, Appointments)

## Important Notes

### Schema Compliance

⚠️ **CRITICAL**: The refactored API now includes ONLY the 5 relationships that exist in the Prisma schema:

- ✅ appointments
- ✅ labOrders
- ✅ labResults
- ✅ imagingOrders
- ✅ consultations

The following 13 relationships from the original implementation have been **removed** because they do not exist in the schema:

- ❌ medicalRecords, treatmentPlans, invoices, prescriptionOrders
- ❌ consents, documents, symptomLogs, surveyResponses
- ❌ conditions, insurancePolicies, lifestyle, socialDeterminants
- ❌ mentalHealthAssessments, careGaps, journeyStages, reminders
- ❌ vitalSigns, aiInsights

**Note**: The old implementation would have failed at runtime when trying to include these non-existent relationships.

## Testing Prerequisites

1. **Authentication**: You must be logged in to the diagnostic-center portal
2. **Test Data**: You need at least one patient in the system with:
   - Basic patient information
   - (Optional) Some lab orders
   - (Optional) Some lab results
   - (Optional) Some appointments
   - (Optional) Some imaging orders
   - (Optional) Some consultations

## Test Cases

### Test 1: Get Patient by ID (Success)

**Purpose**: Verify that the API returns patient details with related data

**Steps**:

1. Log in to the diagnostic-center portal
2. Navigate to the Patients list page
3. Click on any patient to view their details
4. Observe the patient details page

**Expected Result**:

- Patient details page loads successfully
- Patient information is displayed (name, MRN, contact info, etc.)
- Three tabs are visible: "Lab Orders", "Results & Reports", "Appointments"
- If the patient has lab orders, they appear in the "Lab Orders" tab as a table
- If the patient has lab results, they appear in the "Results & Reports" tab as a table
- If the patient has appointments, they appear in the "Appointments" tab as a table
- Empty states show appropriate messages if no data exists

**API Call** (for manual verification):

```bash
curl -X GET "http://localhost:3000/api/patients/{PATIENT_ID}" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response**:

```json
{
  "id": "patient_id",
  "tenantId": "tenant_id",
  "mrn": "MRN123456",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "1234567890",
  "email": "john@example.com",
  "gender": "male",
  "age": 30,
  "dateOfBirth": "1994-01-01T00:00:00.000Z",
  "addressLine1": "123 Main St",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z",
  "appointments": [
    {
      "id": "appt_id",
      "appointmentDate": "2024-01-15T10:00:00.000Z",
      "status": "scheduled",
      ...
    }
  ],
  "labOrders": [
    {
      "id": "order_id",
      "orderNumber": "ORD-001",
      "orderDate": "2024-01-10T00:00:00.000Z",
      "status": "completed",
      ...
    }
  ],
  "labResults": [
    {
      "id": "result_id",
      "createdAt": "2024-01-11T00:00:00.000Z",
      "status": "verified",
      ...
    }
  ],
  "imagingOrders": [],
  "consultations": []
}
```

### Test 2: Get Patient by ID (Not Found)

**Purpose**: Verify that the API returns 404 for non-existent patient

**API Call**:

```bash
curl -X GET "http://localhost:3000/api/patients/non_existent_id" \
  -H "Cookie: {YOUR_SESSION_COOKIE}"
```

**Expected Response**:

- Status Code: 404
- Body: "Patient not found"

### Test 3: Get Patient by ID (Unauthorized)

**Purpose**: Verify that the API returns 401 for unauthenticated requests

**API Call**:

```bash
curl -X GET "http://localhost:3000/api/patients/{PATIENT_ID}"
```

**Expected Response**:

- Status Code: 401
- Body: "Unauthorized"

### Test 4: Get Patient by ID (Different Tenant)

**Purpose**: Verify tenant isolation - users cannot access patients from other tenants

**Steps**:

1. Log in as User A from Tenant A
2. Note a patient ID from Tenant A
3. Log out
4. Log in as User B from Tenant B
5. Try to access the patient from Tenant A using the API or by manually entering the URL

**Expected Result**:

- API returns 404 "Patient not found" (because the patient doesn't belong to Tenant B)
- Patient details page shows "Patient not found" error

### Test 5: Lab Orders Tab Display

**Purpose**: Verify that lab orders are displayed correctly in the table

**Steps**:

1. Navigate to a patient details page who has lab orders
2. Click on the "Lab Orders" tab
3. Observe the table

**Expected Result**:

- Table displays with columns: Order Number, Order Date, Status, Tests, Amount, Actions
- Each row shows correct data for a lab order
- Status badges have appropriate colors (completed=green, pending=yellow, cancelled=red)
- "View" button links to the order details page
- If no lab orders exist, shows empty state with message "No lab orders found"

### Test 6: Results & Reports Tab Display

**Purpose**: Verify that lab results are displayed correctly in the table

**Steps**:

1. Navigate to a patient details page who has lab results
2. Click on the "Results & Reports" tab
3. Observe the table

**Expected Result**:

- Table displays with columns: Test Name, Result Date, Status, Actions
- Each row shows correct data for a lab result
- Status badges have appropriate colors
- "Download" button appears if reportUrl exists
- "View Order" button links to the associated lab order
- If no lab results exist, shows empty state with message "No lab results found"

### Test 7: Appointments Tab Display

**Purpose**: Verify that appointments are displayed correctly in the table

**Steps**:

1. Navigate to a patient details page who has appointments
2. Click on the "Appointments" tab
3. Observe the table

**Expected Result**:

- Table displays with columns: Appointment #, Date & Time, Doctor, Type, Status, Actions
- Each row shows correct data for an appointment
- Status badges have appropriate colors
- "View" button links to the appointment details page
- If no appointments exist, shows empty state with message "No appointments found"

### Test 8: Performance Check

**Purpose**: Verify that the API responds quickly with related data

**Steps**:

1. Open browser developer tools (Network tab)
2. Navigate to a patient details page
3. Observe the API call to `/api/patients/[id]`

**Expected Result**:

- API responds within 1-2 seconds
- Response includes all related data (appointments, lab orders, lab results, etc.)
- No additional API calls are made to fetch related data separately

## Verification Checklist

After testing, verify the following:

- [ ] Patient details page loads successfully
- [ ] Patient information is displayed correctly
- [ ] Three tabs are visible and functional
- [ ] Lab Orders tab displays orders in table format
- [ ] Results & Reports tab displays results in table format
- [ ] Appointments tab displays appointments in table format
- [ ] Empty states show appropriate messages
- [ ] Status badges have correct colors
- [ ] Action buttons (View, Download) work correctly
- [ ] Tenant isolation is maintained (cannot access other tenants' patients)
- [ ] Unauthorized access returns 401
- [ ] Non-existent patient returns 404
- [ ] API response includes only valid relationships from schema
- [ ] No console errors in browser
- [ ] No server errors in logs

## Known Issues / Limitations

1. **Family Members**: The original implementation included a "familyMembers" feature that fetched other patients with the same phone number. This has been removed in the refactored version. If this feature is needed, it should be added back to the service method.

2. **Imaging Orders & Consultations**: These relationships exist in the schema and are included in the API response, but there are no dedicated tabs for them in the UI yet. They can be added if needed.

3. **Pagination**: The related data (appointments, lab orders, etc.) is limited to the most recent records (10-20 depending on the type). If more records need to be displayed, pagination should be implemented.

## Rollback Plan

If issues are found during testing:

1. **API Route**: Revert `apps/diagnostic-center/app/api/patients/[id]/route.ts` to use raw Prisma queries
2. **Service Method**: Revert `PatientService.getPatientById()` to return only basic patient data
3. **Frontend**: Revert patient details page to previous implementation

## Next Steps

After successful testing and approval:

1. Mark task 8 as complete
2. Proceed to task 9: Verify and enhance POST /api/patients (if needed)
3. Continue with remaining patient management APIs
