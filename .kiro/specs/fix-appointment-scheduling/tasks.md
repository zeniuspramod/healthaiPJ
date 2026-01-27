# Fix Appointment Scheduling Module - Tasks

## Task List

- [x] 1. Update form field names in new-appointment-dialog.tsx
  - [x] 1.1 Change `scheduledDate` to `appointmentDate` in defaultValues
  - [x] 1.2 Change `reason` to `reasonForVisit` in defaultValues
  - [x] 1.3 Update form.register("scheduledDate") to form.register("appointmentDate")
  - [x] 1.4 Update form.register("reason") to form.register("reasonForVisit")
  - [x] 1.5 Update error message references for renamed fields

- [x] 2. Update appointment type dropdown options
  - [x] 2.1 Change "in-person" SelectItem value to "consultation"
  - [x] 2.2 Update SelectItem label to "In-Person Consultation"
  - [x] 2.3 Remove "emergency" SelectItem (not in schema)
  - [x] 2.4 Add "procedure" SelectItem option
  - [x] 2.5 Add "diagnostic" SelectItem option
  - [x] 2.6 Update default type value from "in-person" to "consultation"

- [x] 3. Update form submission handler
  - [x] 3.1 Verify appointmentDate conversion to Date object works correctly
  - [x] 3.2 Remove any field name transformations (no longer needed)
  - [x] 3.3 Test form submission with new field names

- [x] 4. Update useEffect for defaultDate
  - [x] 4.1 Change form.setValue("scheduledDate") to form.setValue("appointmentDate")

- [x] 5. Verify validation schema is correct
  - [x] 5.1 Confirm createAppointmentSchema uses appointmentDate field
  - [x] 5.2 Confirm createAppointmentSchema uses reasonForVisit field
  - [x] 5.3 Confirm type enum includes all necessary values

- [x] 6. Test appointment creation flow
  - [x] 6.1 Test creating consultation appointment
  - [x] 6.2 Test creating telehealth appointment
  - [x] 6.3 Test creating follow-up appointment
  - [x] 6.4 Test creating diagnostic appointment
  - [x] 6.5 Test validation errors for missing fields
  - [x] 6.6 Test validation errors for invalid date
  - [x] 6.7 Verify appointment appears in appointments list after creation
  - [x] 6.8 Verify success toast message displays

- [x] 7. Update any other components using old field names
  - [x] 7.1 Search for references to "scheduledDate" in appointment components
  - [x] 7.2 Search for references to "reason" field in appointment components
  - [x] 7.3 Update any found references to use correct field names

- [x] 8. Verify API integration
  - [x] 8.1 Confirm API route receives correct field names
  - [x] 8.2 Confirm API validation passes with new field names
  - [x] 8.3 Test API error responses display correctly in UI

## Task Details

### Task 1: Update form field names

**Files:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`
**Description:** Update all form field names to match the validation schema expectations.
**Acceptance Criteria:**

- Form uses `appointmentDate` instead of `scheduledDate`
- Form uses `reasonForVisit` instead of `reason`
- No field name transformations needed in submit handler

### Task 2: Update appointment type dropdown

**Files:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`
**Description:** Update type dropdown options to match schema enum values.
**Acceptance Criteria:**

- All dropdown values match schema enum
- User-friendly labels are displayed
- Default value is "consultation"

### Task 3: Update form submission handler

**Files:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`
**Description:** Simplify submission handler now that field names match.
**Acceptance Criteria:**

- Date conversion works correctly
- No unnecessary field transformations
- Form submits successfully

### Task 4: Update useEffect for defaultDate

**Files:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`
**Description:** Update the useEffect that sets default date to use correct field name.
**Acceptance Criteria:**

- Default date is set correctly when dialog opens
- Field name matches schema

### Task 5: Verify validation schema

**Files:** `apps/tenant/lib/validations/appointment.ts`
**Description:** Confirm validation schema is correct and complete.
**Acceptance Criteria:**

- Schema uses appointmentDate field
- Schema uses reasonForVisit field
- Type enum includes all necessary values

### Task 6: Test appointment creation flow

**Files:** Manual testing
**Description:** Thoroughly test the appointment creation flow with various scenarios.
**Acceptance Criteria:**

- All appointment types can be created
- Validation works correctly
- Success/error messages display properly
- Appointments appear in list after creation

### Task 7: Update other components

**Files:** Various appointment components
**Description:** Find and update any other components using old field names.
**Acceptance Criteria:**

- No references to old field names remain
- All components use consistent field names

### Task 8: Verify API integration

**Files:** `apps/tenant/app/api/appointments/route.ts`
**Description:** Verify the API correctly receives and processes the form data.
**Acceptance Criteria:**

- API validation passes
- Appointments are created in database
- Error responses are handled correctly

## Estimated Effort

- Task 1: 15 minutes
- Task 2: 10 minutes
- Task 3: 5 minutes
- Task 4: 2 minutes
- Task 5: 5 minutes
- Task 6: 30 minutes
- Task 7: 15 minutes
- Task 8: 10 minutes

**Total: ~90 minutes**

## Dependencies

- Tasks 1-5 can be done in parallel
- Task 6 depends on tasks 1-5 being complete
- Task 7 can be done in parallel with other tasks
- Task 8 depends on task 6 being complete

## Risk Assessment

- **Low Risk:** Changes are isolated to form component
- **No Database Changes:** No migration needed
- **No API Changes:** API already expects correct field names
- **Easy Rollback:** Can revert single file if issues occur
