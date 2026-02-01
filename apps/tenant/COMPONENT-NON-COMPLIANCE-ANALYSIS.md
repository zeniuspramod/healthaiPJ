# Component Non-Compliance Analysis

**Generated**: January 30, 2026
**Purpose**: Detailed analysis of template non-compliance patterns in tenant portal components

---

## Template Compliance Requirements

### 8-Section Structure (from component-template.tsx)

1. **Type Definitions** - All interfaces and types at the top
2. **Component Definition** - Component function with props
3. **State Management** - useState hooks
4. **Side Effects** - useEffect hooks
5. **Event Handlers** - Handler functions
6. **Helper Functions** - Private utility functions
7. **Render Logic** - JSX return statement
8. **Export** - Default export

### Additional Requirements

- Import UI components from `@healthai/ui`
- Import icons from `lucide-react`
- No `any` types
- No `console.log` statements
- Proper error handling
- Loading states
- TypeScript strict mode compliance

---

## Non-Compliance Patterns Identified

### Pattern 1: Missing Type Definitions Section

**Severity**: HIGH
**Affected Components**: ~90% of components

**Example** (from `add-patient-dialog.tsx`):

```tsx
// ❌ WRONG - No type definitions section
export function AddPatientDialog({ onSuccess, children }: { onSuccess?: () => void; children?: React.ReactNode }) {
  // Component starts immediately
```

**Should Be**:

```tsx
// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface AddPatientDialogProps {
  onSuccess?: () => void
  children?: React.ReactNode
}

interface PatientFormData {
  firstName: string
  lastName: string
  // ... other fields
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

export function AddPatientDialog({ onSuccess, children }: AddPatientDialogProps) {
```

**Components Affected**: ALL components need this fix

---

### Pattern 2: Inline Type Definitions (No Proper Interfaces)

**Severity**: HIGH
**Affected Components**: ~80% of components

**Example** (from `new-appointment-dialog.tsx`):

```tsx
// ❌ WRONG - Inline type definition
export function NewAppointmentDialog({
  open: controlledOpen,
  onOpenChange,
  defaultDate,
  onAppointmentCreated,
  patientId,
  doctorId,
}: NewAppointmentDialogProps = {}) {
```

**Should Be**:

```tsx
// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface NewAppointmentDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultDate?: Date
  onAppointmentCreated?: () => void
  patientId?: string
  doctorId?: string
}
```

---

### Pattern 3: Mixed State and Side Effects

**Severity**: MEDIUM
**Affected Components**: ~70% of components

**Example** (from `staff-form.tsx`):

```tsx
// ❌ WRONG - State and effects mixed together
const [isLoading, setIsLoading] = useState(false)
const [activeTab, setActiveTab] = useState("personal")

// Fetch departments
const { departments, isLoading: departmentsLoading } = useDepartments()

const form = useForm({...})

// Reset form when opening/closing or changing edit mode
useEffect(() => {
  // Effect logic
}, [open, staffToEdit, form])
```

**Should Be**:

```tsx
// ==========================================================================
// SECTION 3: STATE MANAGEMENT
// ==========================================================================

const [isLoading, setIsLoading] = useState(false)
const [activeTab, setActiveTab] = useState("personal")

// Custom hooks
const { departments, isLoading: departmentsLoading } = useDepartments()
const form = useForm({...})

// ==========================================================================
// SECTION 4: SIDE EFFECTS
// ==========================================================================

useEffect(() => {
  // Effect logic
}, [open, staffToEdit, form])
```

---

### Pattern 4: Event Handlers Not Grouped

**Severity**: MEDIUM
**Affected Components**: ~85% of components

**Example** (from `order-manager.tsx`):

```tsx
// ❌ WRONG - Handlers scattered throughout component
const fetchTests = async () => {
  /* ... */
}

const fetchOrders = async () => {
  /* ... */
}

const handleCreateOrder = async () => {
  /* ... */
}

const toggleTestSelection = (testId: string) => {
  /* ... */
}

const getStatusColor = (status: string) => {
  /* ... */
}
```

**Should Be**:

```tsx
// ==========================================================================
// SECTION 5: EVENT HANDLERS
// ==========================================================================

const handleCreateOrder = async () => {
  /* ... */
}

const toggleTestSelection = (testId: string) => {
  /* ... */
}

// ==========================================================================
// SECTION 6: HELPER FUNCTIONS
// ==========================================================================

const fetchTests = async () => {
  /* ... */
}

const fetchOrders = async () => {
  /* ... */
}

const getStatusColor = (status: string) => {
  /* ... */
}
```

---

### Pattern 5: Console.log Statements

**Severity**: HIGH (Code Quality)
**Affected Components**: ~40% of components

**Examples Found**:

```tsx
// staff-form.tsx
console.log("=== Staff Form Submission ===")
console.log("Form data:", JSON.stringify(data, null, 2))
console.log("Updating existing staff:", staffToEdit.id)
console.log("Creating new staff member")
console.error("❌ Staff form submission error:", error)
console.log("❌ Current tab has validation errors:", form.formState.errors)
console.log("=== Submit Button Clicked ===")
console.log("Form values:", form.getValues())
console.log("Form errors:", JSON.stringify(form.formState.errors, null, 2))
console.log("Form is valid:", form.formState.isValid)
console.log("❌ Form validation failed, not submitting")

// order-manager.tsx
console.error("Error fetching tests:", error)
console.error("Error fetching orders:", error)
console.error("Error creating order:", error)

// pos-interface.tsx
console.error("Failed to fetch medications", error)

// consultation-view.tsx
console.error("Error fetching visit:", error)
console.error("Error saving:", error)
```

**Fix**: Remove all console.log statements or replace with proper logging

---

### Pattern 6: TypeScript @ts-ignore Comments

**Severity**: HIGH
**Affected Components**: Multiple

**Examples Found**:

```tsx
// staff-form.tsx
const form = useForm({
  // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
  resolver: zodResolver(createStaffSchema),
  // ...
})

// new-appointment-dialog.tsx
const form = useForm<CreateAppointmentInput>({
  // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
  resolver: zodResolver(createAppointmentSchema),
  // ...
})
```

**Fix**: Resolve the underlying TypeScript issue instead of suppressing

---

### Pattern 7: Any Types

**Severity**: HIGH
**Affected Components**: Multiple

**Examples Found**:

```tsx
// add-patient-dialog.tsx
await createPatient(formData as any)

// new-appointment-dialog.tsx
const onSubmit = async (data: any) => {

// order-manager.tsx
const [visit, setVisit] = useState<any>(null)
```

**Fix**: Define proper TypeScript interfaces

---

### Pattern 8: Missing Error Boundaries

**Severity**: MEDIUM
**Affected Components**: ALL components

**Current State**: No components wrap their content in error boundaries
**Fix**: Add error handling at component level or use ErrorBoundary wrapper

---

### Pattern 9: Inconsistent Import Organization

**Severity**: LOW
**Affected Components**: ~95% of components

**Example** (from `add-patient-dialog.tsx`):

```tsx
// ❌ WRONG - Imports not organized
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { UserPlus, Loader2 } from "lucide-react"
import { createPatient } from "@/lib/hooks/use-patients"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
```

**Should Be**:

```tsx
// ✅ CORRECT - Organized imports
// React imports
import { useState } from "react"

// UI component imports
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@healthai/ui"

// Icon imports
import { UserPlus, Loader2 } from "lucide-react"

// Third-party imports
import { toast } from "sonner"

// Local imports
import { createPatient } from "@/lib/hooks/use-patients"
```

---

### Pattern 10: Missing JSDoc Comments

**Severity**: LOW
**Affected Components**: ~95% of components

**Example**:

```tsx
// ❌ WRONG - No documentation
export function AddPatientDialog({ onSuccess, children }: AddPatientDialogProps) {
```

**Should Be**:

```tsx
/**
 * Dialog component for adding a new patient to the system.
 * Provides a multi-step form with tabs for personal info, medical history,
 * insurance, documents, consent, and lifestyle information.
 *
 * @param onSuccess - Callback function called after successful patient creation
 * @param children - Optional custom trigger element for the dialog
 */
export function AddPatientDialog({ onSuccess, children }: AddPatientDialogProps) {
```

---

## Component-Specific Non-Compliance Issues

### add-patient-dialog.tsx

**Issues**:

1. ❌ No type definitions section
2. ❌ Inline prop types
3. ❌ `as any` type assertion
4. ❌ Large formData object not typed
5. ❌ Mixed state and handlers
6. ❌ No JSDoc comments

**Estimated Refactoring Time**: 2-3 hours

---

### staff-form.tsx

**Issues**:

1. ❌ No type definitions section
2. ❌ Multiple console.log statements (10+)
3. ❌ @ts-ignore comment
4. ❌ Mixed state and effects
5. ❌ Event handlers not grouped
6. ❌ No JSDoc comments
7. ❌ Complex validation logic inline

**Estimated Refactoring Time**: 3-4 hours

---

### new-appointment-dialog.tsx

**Issues**:

1. ❌ No type definitions section
2. ❌ @ts-ignore comment
3. ❌ `any` type in onSubmit
4. ❌ Mixed state and effects
5. ❌ No JSDoc comments

**Estimated Refactoring Time**: 2 hours

---

### order-manager.tsx

**Issues**:

1. ❌ No type definitions section
2. ❌ Multiple console.error statements
3. ❌ Interfaces defined inline
4. ❌ Mixed state and effects
5. ❌ Event handlers not grouped
6. ❌ No JSDoc comments

**Estimated Refactoring Time**: 2-3 hours

---

### pos-interface.tsx

**Issues**:

1. ❌ No type definitions section
2. ❌ console.error statements
3. ❌ Interfaces defined inline
4. ❌ Mixed state and effects
5. ❌ No JSDoc comments

**Estimated Refactoring Time**: 2 hours

---

### consultation-view.tsx

**Issues**:

1. ❌ No type definitions section
2. ❌ `any` type for visit state
3. ❌ Multiple console.error statements
4. ❌ Mixed state and effects
5. ❌ Event handlers not grouped
6. ❌ No JSDoc comments
7. ❌ Complex form state management

**Estimated Refactoring Time**: 3-4 hours

---

## Summary Statistics

### Non-Compliance by Severity

| Severity | Issue Count | Components Affected |
| -------- | ----------- | ------------------- |
| HIGH     | 6 patterns  | ~140 components     |
| MEDIUM   | 3 patterns  | ~130 components     |
| LOW      | 2 patterns  | ~148 components     |

### Non-Compliance by Pattern

| Pattern                  | Components Affected | Estimated Fix Time per Component |
| ------------------------ | ------------------- | -------------------------------- |
| Missing Type Definitions | ~140 (90%)          | 30 min                           |
| Inline Type Definitions  | ~125 (80%)          | 15 min                           |
| Mixed State/Effects      | ~110 (70%)          | 20 min                           |
| Ungrouped Handlers       | ~133 (85%)          | 15 min                           |
| Console.log Statements   | ~62 (40%)           | 5 min                            |
| @ts-ignore Comments      | ~15 (10%)           | 30 min                           |
| Any Types                | ~45 (29%)           | 20 min                           |
| Missing Error Boundaries | ~156 (100%)         | 10 min                           |
| Inconsistent Imports     | ~148 (95%)          | 10 min                           |
| Missing JSDoc            | ~148 (95%)          | 15 min                           |

### Total Estimated Refactoring Time

**High Priority Components (20)**: 40-60 hours
**Medium Priority Components (30)**: 60-90 hours
**Patient Profile Components (47)**: 70-100 hours
**Low Priority Components (59)**: 80-120 hours

**Total**: 250-370 hours (6-9 weeks with 1 developer)
**With 2 developers**: 3-5 weeks
**With 3 developers**: 2-3 weeks

---

## Recommended Refactoring Order

### Phase 1: Critical Cleanup (Week 1)

1. Remove all backup files
2. Remove all console.log statements
3. Remove all @ts-ignore comments
4. Fix all `any` types
5. Remove unused imports

**Estimated Time**: 1 week

### Phase 2: High Priority Components (Week 2-3)

1. Root level shared components (11 files)
2. Patient management (3 files)
3. Staff management (3 files)
4. Appointment management (9 files)

**Estimated Time**: 2 weeks

### Phase 3: Medium Priority Components (Week 4-5)

1. Clinical components (14 files)
2. Laboratory components (8 files)
3. Pharmacy components (9 files)

**Estimated Time**: 2 weeks

### Phase 4: Patient Profile Components (Week 6-7)

1. Charts (4 files)
2. Communication (6 files)
3. Dialogs (4 files)
4. Forms (12 files)
5. Profile cards (21 files)

**Estimated Time**: 2 weeks

### Phase 5: Low Priority Components (Week 8+)

1. Specialized features (AI, Surgery, Telehealth, etc.)

**Estimated Time**: 2-3 weeks

---

## Automation Opportunities

### Scripts to Create

1. **console-log-remover.sh**
   - Search and remove all console.log statements
   - Estimated time saved: 5-10 hours

2. **import-organizer.sh**
   - Organize imports in consistent order
   - Estimated time saved: 10-15 hours

3. **type-definition-extractor.sh**
   - Extract inline types to proper interfaces
   - Estimated time saved: 15-20 hours

4. **template-compliance-checker.sh**
   - Verify 8-section structure
   - Report non-compliant files
   - Estimated time saved: Ongoing validation

---

## Next Steps

1. ✅ Complete component audit (Task 22.1)
2. ✅ Identify non-compliant components (Task 22.2)
3. ⏭️ Create prioritized refactoring list (Task 22.3)
4. 🔄 Begin Phase 1: Critical Cleanup
5. 🔄 Begin Phase 2: High Priority Refactoring

---

**Report Generated**: January 30, 2026
**Next Review**: After Phase 1 completion
