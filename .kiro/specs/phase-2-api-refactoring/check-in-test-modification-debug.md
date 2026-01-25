# Check-In Test Modification Debug

## Issue

When checking in a scheduled appointment, if the user adds or removes tests in the registration modal, the API uses the originally scheduled tests instead of the modified tests.

## Expected Behavior

1. User clicks "Check In" on a scheduled appointment
2. Registration modal opens with pre-filled tests from the appointment
3. User can add new tests or remove existing tests
4. When user confirms check-in, the API should use the **modified tests** from the modal
5. Lab/imaging orders should be created with the modified tests

## Current Implementation

### RegistrationModal Flow

1. **Initial State** (line 42): `const [tests, setTests] = useState<any[]>(initialData?.tests || []);`
2. **Reset on Open** (lines 50-54): Tests reset to `initialData.tests` when dialog opens
3. **Test Selection** (line 175): `<TestSelection selectedItems={tests} onSelectionChange={setTests} />`
   - User can modify tests via TestSelection component
   - Changes are tracked in `tests` state via `setTests`
4. **Submit** (line 77): Sends current `tests` state to API

### API Check-In Logic (`/api/queue/register`)

1. **Validation** (line 137): `const { patient, tests, payment, appointmentId } = validation.data;`
2. **Get Appointment** (lines 143-149): Retrieves appointment with stored tests
3. **Parse Stored Tests** (lines 152-159): Extracts tests from `chiefComplaint` field
4. **Select Tests** (line 162): `const testsToUse = tests.length > 0 ? tests : storedTests;`
   - Uses provided tests if available
   - Falls back to stored tests if no tests provided
5. **Create Orders** (lines 175-210): Creates lab/imaging orders with selected tests

## Debugging Steps

### Added Logging

I've added detailed console logging to both the modal and API:

#### RegistrationModal Logs

```
[RegistrationModal] ========== SUBMIT START ==========
[RegistrationModal] Patient: {...}
[RegistrationModal] Tests being submitted: [...]
[RegistrationModal] Payment: {...}
[RegistrationModal] AppointmentId: ...
[RegistrationModal] =======================================
```

#### API Logs

```
[API] ========== CHECK-IN FLOW START ==========
[API] Checking in scheduled appointment: ...
[API] Tests provided from modal: [...]
[API] Stored tests from appointment: [...]
[API] Tests to use for orders: [...]
[API] Using provided tests? true/false
[API] ========================================
```

### Testing Instructions

1. **Open Browser DevTools** (F12)
2. **Go to Console tab**
3. **Book a scheduled appointment** with 1-2 tests
4. **Check-in the appointment**:
   - Click "Check In" button
   - Modal opens with pre-filled tests
   - **Add a new test** (e.g., add "Blood Sugar" if not already there)
   - **OR remove an existing test**
   - Click through to payment and confirm
5. **Check Console Logs**:
   - Look for `[RegistrationModal] Tests being submitted:`
   - Look for `[API] Tests provided from modal:`
   - Look for `[API] Tests to use for orders:`
   - **Compare these three arrays**

### Expected Results

- All three arrays should be **identical**
- They should reflect the **modified tests** from the modal
- NOT the originally scheduled tests

### If Tests Don't Match

If the tests don't match, the issue could be:

1. **Modal State Not Updating**: TestSelection component not calling `setTests`
2. **Validation Stripping Tests**: Zod validation modifying the tests array
3. **API Logic Error**: Logic choosing wrong tests despite correct input

## Potential Root Cause

Looking at the validation schema (line 78):

```typescript
tests: z.array(TestItemSchema).min(1, "At least one test is required"),
```

This requires at least one test, which means:

- If user removes ALL tests, validation will fail (expected)
- If user modifies tests, validation should pass with modified tests

The logic `tests.length > 0 ? tests : storedTests` should work because:

- `tests` comes from validated request body
- It should contain the modified tests from the modal
- `tests.length > 0` will be true (validation ensures this)

## Next Steps

1. **Run the test** with the new logging
2. **Compare the console output**:
   - Are the tests from modal correct?
   - Are the tests received by API correct?
   - Are the tests used for orders correct?
3. **If tests are different**, identify where they diverge
4. **If tests are same but orders are wrong**, check order creation logic

## Files Modified

- `apps/diagnostic-center/components/front-desk/registration-modal.tsx` (added logging)
- `apps/diagnostic-center/app/api/queue/register/route.ts` (added logging)
