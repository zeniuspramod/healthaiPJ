# Fix Appointment Scheduling Module - Design

## Design Overview

This design addresses the field name and type value mismatches between the appointment form and API validation schema. The solution aligns the frontend form fields with the backend schema expectations.

## Root Cause Analysis

### Issue 1: Field Name Mismatch

**Location:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`

- Form uses `scheduledDate` but schema expects `appointmentDate`
- Form uses `reason` but schema expects `reasonForVisit`

### Issue 2: Type Value Mismatch

**Location:** Form type dropdown

- Form offers "in-person" but schema expects "consultation"
- Form offers "emergency" but schema doesn't include it
- Form offers "diagnostic" option missing from dropdown

### Issue 3: Schema Definition

**Location:** `apps/tenant/lib/validations/appointment.ts`

- Schema enum: `['consultation', 'follow-up', 'procedure', 'surgery', 'telehealth', 'diagnostic']`
- Missing "emergency" type that form tries to use

## Solution Design

### Approach: Update Frontend to Match Backend Schema

**Rationale:** The backend schema is already used by the API and database. Changing the frontend is safer and requires fewer changes.

### Changes Required

#### 1. Update Form Field Names

**File:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`

Change form field names:

```typescript
// FROM:
scheduledDate: defaultDate ? formatDateForInput(defaultDate) : formatDateForInput(new Date()),
reason: "",

// TO:
appointmentDate: defaultDate ? formatDateForInput(defaultDate) : formatDateForInput(new Date()),
reasonForVisit: "",
```

Update form registration:

```typescript
// FROM:
<Input id="date" type="datetime-local" {...form.register("scheduledDate")} />
<Input id="reason" {...form.register("reason")} />

// TO:
<Input id="date" type="datetime-local" {...form.register("appointmentDate")} />
<Input id="reason" {...form.register("reasonForVisit")} />
```

#### 2. Update Type Dropdown Options

**File:** `apps/tenant/components/appointments/new-appointment-dialog.tsx`

Map user-friendly labels to schema values:

```typescript
<SelectContent>
  <SelectItem value="consultation">In-Person Consultation</SelectItem>
  <SelectItem value="telehealth">Telehealth</SelectItem>
  <SelectItem value="follow-up">Follow-up</SelectItem>
  <SelectItem value="procedure">Procedure</SelectItem>
  <SelectItem value="diagnostic">Diagnostic</SelectItem>
</SelectContent>
```

Remove "emergency" option or add it to schema if needed.

#### 3. Update Form Default Values

```typescript
const form = useForm({
  resolver: zodResolver(createAppointmentSchema),
  defaultValues: {
    patientId: "",
    doctorId: "",
    type: "consultation" as const, // Changed from "in-person"
    appointmentDate: defaultDate
      ? formatDateForInput(defaultDate)
      : formatDateForInput(new Date()),
    duration: 30,
    reasonForVisit: "", // Changed from "reason"
    notes: "",
  },
});
```

#### 4. Remove Date Conversion in Submit Handler

The form already handles datetime-local format correctly, so we can simplify:

```typescript
const onSubmit = async (data: CreateAppointmentInput) => {
    setIsLoading(true)
    try {
        // Convert string date to Date object
        const formattedData = {
            ...data,
            appointmentDate: new Date(data.appointmentDate),
        }

        await createAppointment(formattedData)
        // ... rest of the code
    }
}
```

#### 5. Update Validation Schema Type Definition

**File:** `apps/tenant/lib/validations/appointment.ts`

Ensure the schema matches what the API expects:

```typescript
export const createAppointmentSchema = z.object({
  patientId: z.string().cuid("Invalid patient ID"),
  doctorId: z.string().cuid("Invalid doctor ID"),
  type: z.enum([
    "consultation",
    "follow-up",
    "procedure",
    "surgery",
    "telehealth",
    "diagnostic",
  ]),
  appointmentDate: z.string().or(z.date()),
  duration: z.number().min(15).max(480).default(30),
  reasonForVisit: z.string().min(1, "Reason for visit is required"),
  notes: z.string().optional(),
  labTestId: z.string().optional(),
  labPackageId: z.string().optional(),
});
```

## Data Flow

### Before Fix

```
User fills form → Form data: { scheduledDate, reason, type: "in-person" }
                ↓
        Validation fails (field names don't match)
                ↓
        Error: "appointmentDate is required"
```

### After Fix

```
User fills form → Form data: { appointmentDate, reasonForVisit, type: "consultation" }
                ↓
        Validation passes ✅
                ↓
        API creates appointment
                ↓
        Success message shown
```

## API Contract

### POST /api/appointments

**Request Body:**

```typescript
{
  patientId: string (cuid)
  doctorId: string (cuid)
  type: 'consultation' | 'follow-up' | 'procedure' | 'surgery' | 'telehealth' | 'diagnostic'
  appointmentDate: string | Date
  duration: number (15-480 minutes)
  reasonForVisit: string (required)
  notes?: string (optional)
  labTestId?: string (optional)
  labPackageId?: string (optional)
}
```

**Response:**

```typescript
{
  success: true,
  data: {
    id: string
    patientId: string
    doctorId: string
    type: string
    appointmentDate: Date
    duration: number
    reasonForVisit: string
    status: 'scheduled'
    // ... other fields
  }
}
```

## Error Handling

### Validation Errors

- Display field-specific errors below each input
- Use Zod error messages for clarity
- Highlight invalid fields in red

### API Errors

- Conflict (409): Show conflicting appointment details
- Unauthorized (401): Redirect to login
- Server Error (500): Show generic error message with retry option

## Testing Strategy

### Unit Tests

- Test form validation with valid data
- Test form validation with invalid data
- Test type value mapping

### Integration Tests

- Test full appointment creation flow
- Test with different appointment types
- Test conflict detection
- Test error handling

### Manual Testing Checklist

- [ ] Create in-person consultation appointment
- [ ] Create telehealth appointment
- [ ] Create follow-up appointment
- [ ] Create diagnostic appointment
- [ ] Test with missing required fields
- [ ] Test with past date
- [ ] Test with conflicting time slot
- [ ] Verify appointment appears in list
- [ ] Verify success message displays

## Rollback Plan

If issues occur after deployment:

1. Revert the form field name changes
2. Add a transformation layer in the API to accept both old and new field names
3. Gradually migrate to new field names

## Performance Considerations

- No performance impact expected
- Form validation happens client-side (instant)
- API call time unchanged

## Security Considerations

- No security changes
- Existing tenant isolation maintained
- Existing authentication/authorization unchanged

## Correctness Properties

### Property 1.1: Valid Form Data Creates Appointment

**Validates: Requirements 1.1, 1.2**

```
GIVEN a user fills the appointment form with:
  - Valid patient ID
  - Valid doctor ID
  - Valid appointment type
  - Future date/time
  - Reason for visit
WHEN the form is submitted
THEN the appointment is created successfully
AND the API returns status 200
AND the appointment appears in the database
```

### Property 1.2: Field Names Match Schema

**Validates: Requirements 1.1**

```
GIVEN the appointment form
WHEN form data is collected
THEN all field names match the validation schema exactly
AND no field name transformation is needed
```

### Property 2.1: Invalid Data Shows Errors

**Validates: Requirements 2.1**

```
GIVEN a user submits the form with missing required fields
WHEN validation runs
THEN specific error messages are shown for each missing field
AND the form is not submitted to the API
```

### Property 3.1: Type Values Map Correctly

**Validates: Requirements 3.1, 3.2, 3.3**

```
GIVEN a user selects an appointment type from the dropdown
WHEN the form is submitted
THEN the type value matches a valid schema enum value
AND the API accepts the type value
```

## Dependencies

- No new dependencies required
- Uses existing validation library (Zod)
- Uses existing form library (react-hook-form)

## Migration Notes

- No database migration needed
- No API changes needed
- Only frontend form changes required
- Backward compatible (API already expects correct field names)
