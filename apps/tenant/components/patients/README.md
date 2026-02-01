# Patient Components

Reusable components for patient management across the application.

## Components

### 1. PatientSearchSelector

A complete patient search and selection component with integrated quick add functionality.

**Features:**

- Searchable patient list (minimum 3 characters)
- Filters by name, email, and phone
- Integrated quick add patient form
- Auto-refresh after patient creation
- Customizable labels and placeholders

**Usage:**

```tsx
import { PatientSearchSelector } from "@/components/patients"

function MyComponent() {
  const [patientId, setPatientId] = useState("")

  return (
    <PatientSearchSelector
      value={patientId}
      onChange={setPatientId}
      label="Patient"
      placeholder="Search patient..."
      required
    />
  )
}
```

**Props:**

- `value?: string` - Selected patient ID
- `onChange?: (patientId: string) => void` - Callback when patient is selected
- `label?: string` - Label text (default: "Patient")
- `placeholder?: string` - Placeholder text (default: "Search patient...")
- `required?: boolean` - Show required indicator (default: false)

---

### 2. QuickAddPatientForm

A standalone form for quickly adding new patients with all required fields.

**Features:**

- All required patient fields
- Form validation
- Loading states
- Success/error handling
- Auto-reset after submission

**Usage:**

```tsx
import { QuickAddPatientForm } from "@/components/patients"

function MyComponent() {
  const [showForm, setShowForm] = useState(false)

  const handleSuccess = (patientId: string) => {
    console.log("Patient created:", patientId)
    setShowForm(false)
  }

  return (
    <Dialog open={showForm} onOpenChange={setShowForm}>
      <DialogContent>
        <QuickAddPatientForm
          onSuccess={handleSuccess}
          onCancel={() => setShowForm(false)}
          onPatientCreated={() => {
            // Refresh patient list if needed
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
```

**Props:**

- `onSuccess?: (patientId: string) => void` - Called when patient is created successfully
- `onCancel?: () => void` - Called when user cancels the form
- `onPatientCreated?: () => void` - Called after patient creation (for refreshing lists)

---

## Required Fields

The quick add form collects all required fields per the patient validation schema:

- First Name \*
- Last Name \*
- Gender \* (Male/Female/Other)
- Date of Birth \*
- Phone \*
- Email \*
- Address \*
- Emergency Contact Name \*
- Emergency Contact Relationship \*
- Emergency Contact Phone \*

---

## Integration Examples

### Example 1: Appointment Booking

```tsx
import { PatientSearchSelector } from "@/components/patients"

function AppointmentDialog() {
  const [patientId, setPatientId] = useState("")
  const [doctorId, setDoctorId] = useState("")

  return (
    <div className="grid grid-cols-2 gap-4">
      <PatientSearchSelector value={patientId} onChange={setPatientId} label="Patient" required />
      <DoctorSelector value={doctorId} onChange={setDoctorId} label="Doctor" required />
    </div>
  )
}
```

### Example 2: Lab Test Order

```tsx
import { PatientSearchSelector } from "@/components/patients"

function LabTestOrderForm() {
  const [patientId, setPatientId] = useState("")

  return (
    <form>
      <PatientSearchSelector
        value={patientId}
        onChange={setPatientId}
        label="Select Patient"
        placeholder="Search by name, phone, or email..."
        required
      />
      {/* Other form fields */}
    </form>
  )
}
```

### Example 3: Prescription Creation

```tsx
import { PatientSearchSelector } from "@/components/patients"

function PrescriptionDialog() {
  const [patientId, setPatientId] = useState("")

  return (
    <Dialog>
      <DialogContent>
        <PatientSearchSelector value={patientId} onChange={setPatientId} label="Patient" required />
        {/* Prescription form fields */}
      </DialogContent>
    </Dialog>
  )
}
```

### Example 4: Standalone Quick Add

```tsx
import { QuickAddPatientForm } from "@/components/patients"

function PatientRegistrationPage() {
  const router = useRouter()

  const handleSuccess = (patientId: string) => {
    toast.success("Patient registered successfully")
    router.push(`/dashboard/patients/${patientId}`)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1>New Patient Registration</h1>
      <QuickAddPatientForm
        onSuccess={handleSuccess}
        onPatientCreated={() => {
          // Refresh any patient lists
        }}
      />
    </div>
  )
}
```

---

## API Integration

Both components use the `/api/patients` POST endpoint to create new patients. The endpoint expects:

```typescript
{
  firstName: string
  lastName: string
  gender: "male" | "female" | "other"
  dateOfBirth: string
  phone: string
  email: string
  address: string
  emergencyContactName: string
  emergencyContactRelationship: string
  emergencyContactPhone: string
}
```

---

## Styling

Components use the design system from `@healthai/ui` and follow the tenant portal design standards:

- Consistent spacing and typography
- Accessible form controls
- Responsive layouts
- Loading and error states

---

## Future Enhancements

Potential improvements:

- Add optional fields toggle
- Support for bulk patient import
- Patient photo upload
- Insurance information in quick add
- Medical history quick notes
- Integration with external patient databases
