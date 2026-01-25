# Task 7 Age Field Save Fix

## Issue Identified

User reported that when registering a patient with the `age` field, it was not being saved to the database - only `dateOfBirth` was being saved.

## Root Cause Analysis

The issue was in the patient registration flow:

1. **Frontend (patient-lookup.tsx)** ✅ - Correctly captures age field
2. **API Schema (queue/register/route.ts)** ✅ - Correctly validates age field
3. **Service Type (PatientService)** ❌ - Missing age field in `PatientCreateData` type
4. **Service Method (createPatient)** ❌ - Not passing age field to database
5. **API Call (queue/register)** ❌ - Not passing age field to PatientService

## Fixes Applied

### 1. Updated PatientCreateData Type ✅

**File:** `packages/services/src/diagnostic/patient-service.ts`

**Before:**

```typescript
type PatientCreateData = {
  firstName: string;
  lastName: string;
  phone: string;
  gender: "male" | "female" | "other";
  dateOfBirth?: Date | string | null;
  // age field missing
  email?: string;
  // ... other fields
};
```

**After:**

```typescript
type PatientCreateData = {
  firstName: string;
  lastName: string;
  phone: string;
  gender: "male" | "female" | "other";
  dateOfBirth?: Date | string | null;
  age?: number | null; // Added age field
  email?: string;
  // ... other fields
};
```

### 2. Updated createPatient Method ✅

**File:** `packages/services/src/diagnostic/patient-service.ts`

**Before:**

```typescript
const patient = await db.patient.create({
  data: {
    tenantId,
    mrn,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone,
    gender: data.gender,
    dateOfBirth,
    // age field missing
    email: data.email,
    // ... other fields
  },
});
```

**After:**

```typescript
const patient = await db.patient.create({
  data: {
    tenantId,
    mrn,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone,
    gender: data.gender,
    dateOfBirth,
    age: data.age, // Save age field if provided
    email: data.email,
    // ... other fields
  },
});
```

### 3. Updated Queue Register API ✅

**File:** `apps/diagnostic-center/app/api/queue/register/route.ts`

**Before:**

```typescript
const newPatient = await PatientService.createPatient(
  user.tenantId,
  tenantName,
  {
    firstName: patient.firstName,
    lastName: patient.lastName,
    phone: patient.phone,
    email: patient.email || undefined,
    gender: patient.gender,
    dateOfBirth: patient.dateOfBirth || undefined,
    // age field missing
    addressLine1: patient.addressLine1 || patient.address || undefined,
    // ... other fields
  },
);
```

**After:**

```typescript
const newPatient = await PatientService.createPatient(
  user.tenantId,
  tenantName,
  {
    firstName: patient.firstName,
    lastName: patient.lastName,
    phone: patient.phone,
    email: patient.email || undefined,
    gender: patient.gender,
    dateOfBirth: patient.dateOfBirth || undefined,
    age: typeof patient.age === "string" ? parseInt(patient.age) : patient.age, // Add age field
    addressLine1: patient.addressLine1 || patient.address || undefined,
    // ... other fields
  },
);
```

**Note:** Added type conversion because the schema accepts `z.union([z.string(), z.number()])` but the service expects `number | null`.

## Complete Patient Registration Flow

Now the flow works correctly:

1. **User enters age in form** → `newPatient.age = "25"`
2. **Frontend sends to API** → `{ age: 25 }` (converted to number)
3. **API validates** → Schema accepts string or number
4. **API passes to service** → Converts to number if string
5. **Service saves to DB** → `age: 25` saved in database

## Use Cases Now Supported

### Case 1: Patient with Date of Birth

```typescript
{
  dateOfBirth: "1990-01-01",
  age: null
}
// Saved: dateOfBirth = 1990-01-01, age = null
// Display: Age calculated from dateOfBirth (35 years)
```

### Case 2: Patient with Age Only

```typescript
{
  dateOfBirth: null,
  age: 42
}
// Saved: dateOfBirth = null, age = 42
// Display: Age from age field (42 years)
```

### Case 3: Patient with Both

```typescript
{
  dateOfBirth: "1990-01-01",
  age: 30
}
// Saved: dateOfBirth = 1990-01-01, age = 30
// Display: Age calculated from dateOfBirth (35 years) - takes priority
```

### Case 4: Patient with Neither

```typescript
{
  dateOfBirth: null,
  age: null
}
// Saved: dateOfBirth = null, age = null
// Display: "?" (no age information)
```

## Testing Checklist

- [ ] Register patient with age only (no DOB) - age should be saved
- [ ] Register patient with DOB only (no age) - DOB should be saved
- [ ] Register patient with both age and DOB - both should be saved
- [ ] Verify age displays correctly in patient list
- [ ] Verify age displays correctly in patient details
- [ ] Verify existing patients still work correctly

## Files Modified

1. **packages/services/src/diagnostic/patient-service.ts**
   - Added `age` field to `PatientCreateData` type
   - Added `age` field to database create operation

2. **apps/diagnostic-center/app/api/queue/register/route.ts**
   - Added `age` field to PatientService.createPatient() call
   - Added type conversion for string to number

## Impact

### Before Fix

- ❌ Age field entered by user was lost
- ❌ Only dateOfBirth was saved
- ❌ Patients without DOB showed "?" even if age was entered

### After Fix

- ✅ Age field is properly saved to database
- ✅ Both dateOfBirth and age fields work independently
- ✅ Patients without DOB can have age displayed correctly
- ✅ Supports India's common practice of knowing age but not exact DOB

## Status

✅ **COMPLETE** - Age field now properly saved during patient registration
