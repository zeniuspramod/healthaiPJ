# Patient Registration Modal UI Issues - Requirements

## Overview

There are two critical UI bugs in the Diagnostic Center portal's patient registration flow when accessed through the Book Appointment modal:

1. The Referring Provider autocomplete field becomes non-functional (cannot type)
2. The patient registration modal has inconsistent sizing compared to other registration flows

## Problem Statement

### Issue 1: Non-Functional Referring Provider Autocomplete

#### Affected Flow

**Dashboard → Book Appointment → (Walk-in/Scheduled/Home Collection) → Register New Patient → Referring Provider Field**

When a user:

1. Clicks "Book Appointment" button on the Dashboard
2. Selects any booking type (Walk-in, Scheduled, or Home Collection)
3. Chooses "Register New Patient" option
4. Attempts to use the "Referring Doctor" autocomplete field
5. **BUG**: The dropdown opens but the input field is not typeable

#### Working Flows

The same Referring Provider autocomplete component works correctly in:

1. **Dashboard → Register Walk-in → Register New Patient → Referring Provider Field** ✓
2. **Patients Page → Register Patient → Referring Provider Field** ✓

### Issue 2: Inconsistent Modal Size

#### Affected Flow

**Dashboard → Book Appointment → (Walk-in/Scheduled/Home Collection) → Register New Patient**

The patient registration form modal has different dimensions when accessed through:

- **Book Appointment flow**: Uses `max-w-2xl` (672px) from AppointmentModal
- **Register Walk-in flow**: Uses `sm:max-w-[700px]` (700px) from RegistrationModal
- **Patients Page flow**: Uses `sm:max-w-[700px]` (700px) from RegistrationModal

**Impact:**

- Inconsistent user experience across different registration entry points
- The Book Appointment flow modal may feel cramped or differently proportioned
- Users may notice the visual difference when switching between flows
- Form fields may have different spacing/layout due to width differences

## Root Cause Analysis

### Issue 1: Referring Provider Autocomplete

#### Component Structure

- **AppointmentModal** (`appointment-modal.tsx`): Contains the Book Appointment flow
  - Uses `<Dialog>` with `modal={true}` (default)
  - Uses `max-w-2xl` for DialogContent width
  - Renders `<PatientLookup>` component
- **RegistrationModal** (`registration-modal.tsx`): Contains the Register Walk-in flow
  - Uses `<Dialog>` with `modal={false}` explicitly set
  - Uses `sm:max-w-[700px]` for DialogContent width
  - Also renders `<PatientLookup>` component
  - Has `onInteractOutside` handler to prevent closing when clicking popover content

- **PatientLookup** (`patient-lookup.tsx`): Patient search and registration form
  - Renders `<ReferringDoctorAutocomplete>` component in create mode

- **ReferringDoctorAutocomplete** (`referring-doctor-autocomplete.tsx`): The problematic component
  - Uses `<Popover>` with `<Command>` and `<CommandInput>` inside
  - Has `onOpenAutoFocus` handler to manually focus input
  - Has `onInteractOutside` handler with `e.preventDefault()`

#### Technical Issue

The issue is caused by **nested modal/dialog interactions**:

1. **AppointmentModal** is a modal Dialog (default behavior)
2. Inside it, **PatientLookup** renders a form with **ReferringDoctorAutocomplete**
3. **ReferringDoctorAutocomplete** opens a **Popover** (which is portal-rendered)
4. The Popover's input field cannot receive focus/input because:
   - The parent modal Dialog is trapping focus
   - The Popover is rendered in a portal outside the Dialog
   - Focus management conflicts between Dialog and Popover

**Why it works in RegistrationModal:**

- `modal={false}` disables focus trapping
- `onInteractOutside` handler prevents unwanted closing
- This allows the Popover to function normally

### Issue 2: Modal Size Inconsistency

#### Current Implementation

```tsx
// AppointmentModal (appointment-modal.tsx)
<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
  // max-w-2xl = 672px

// RegistrationModal (registration-modal.tsx)
<DialogContent className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0">
  // sm:max-w-[700px] = 700px on small screens and up
```

#### Technical Issue

- Different CSS classes applied to DialogContent
- AppointmentModal uses Tailwind's `max-w-2xl` (672px)
- RegistrationModal uses custom `sm:max-w-[700px]` (700px)
- 28px difference in width creates noticeable visual inconsistency
- Both modals render the same `PatientLookup` component but with different container widths

## User Stories

### US-1: Functional Referring Provider Selection in Book Appointment Flow

**As a** front desk staff member  
**I want to** be able to search and select a referring provider when registering a new patient through the Book Appointment flow  
**So that** I can properly record the referral source for all appointment types

**Acceptance Criteria:**

1. When I open the Book Appointment modal and choose any booking type (Walk-in, Scheduled, Home Collection)
2. And I select "Register New Patient"
3. And I click on the "Referring Doctor" field
4. Then the autocomplete dropdown should open
5. And I should be able to type in the search field
6. And search results should appear as I type (min 3 characters)
7. And I should be able to select a provider from the list
8. And I should be able to add a new provider if not found

### US-2: Consistent Modal Size Across All Registration Flows

**As a** front desk staff member  
**I want** the patient registration modal to have the same size and layout in all flows  
**So that** I have a consistent and familiar interface regardless of how I access patient registration

**Acceptance Criteria:**

1. The patient registration modal should have identical dimensions in:
   - Book Appointment → Register New Patient
   - Register Walk-in → Register New Patient
   - Patients Page → Register Patient
2. Form fields should have consistent spacing and layout
3. The modal should feel visually identical across all entry points
4. No jarring size differences when switching between flows

### US-3: Consistent Behavior Across All Registration Flows

**As a** front desk staff member  
**I want** all registration flows to behave identically  
**So that** I have a consistent and predictable user experience

**Acceptance Criteria:**

1. All registration flows should have the same:
   - Modal dimensions
   - Form layout
   - Field spacing
   - Interaction patterns
2. The Referring Provider autocomplete should function identically in all flows
3. All flows should allow typing in the search field
4. All flows should show search results
5. All flows should allow selection and creation of providers

## Technical Requirements

### TR-1: Fix Focus Management in AppointmentModal

- Update `AppointmentModal` to handle nested popover interactions
- Set `modal={false}` on the Dialog component
- Ensure Popover content can receive focus even when inside a Dialog

### TR-2: Prevent Dialog from Blocking Popover Interactions

- Add `onInteractOutside` handler to prevent the Dialog from interfering with Popover
- Ensure clicking inside Popover doesn't close the parent Dialog
- Match the pattern used in RegistrationModal

### TR-3: Standardize Modal Dimensions

- Update AppointmentModal DialogContent to use `sm:max-w-[700px]` instead of `max-w-2xl`
- Ensure consistent height handling: `h-[90vh] sm:h-auto`
- Apply consistent flex layout: `flex flex-col p-0 gap-0`
- Match the exact CSS classes used in RegistrationModal for DialogContent

### TR-4: Maintain Existing Functionality

- All existing appointment booking functionality must continue to work
- Payment collection, slot selection, and other steps must remain functional
- No regression in other parts of the application
- RegistrationModal should remain unchanged (it's already working correctly)

## Non-Functional Requirements

### NFR-1: User Experience

- The fix should not introduce any noticeable delay or performance issues
- The interaction should feel natural and responsive

### NFR-2: Code Quality

- Solution should follow existing code patterns in the codebase
- Should use existing UI component library patterns
- Should be maintainable and well-documented

### NFR-3: Browser Compatibility

- Must work in all browsers currently supported by the application
- Must work with keyboard navigation
- Must work with screen readers (accessibility)

## Out of Scope

- Redesigning the entire appointment booking flow
- Changing the Referring Provider data model
- Adding new features to the Referring Provider autocomplete
- Modifying the RegistrationModal (it already works correctly)

## Success Metrics

- Users can successfully type in the Referring Provider field in Book Appointment flow
- Patient registration modal has identical dimensions across all entry points (700px width)
- Form layout and spacing is visually consistent across all flows
- Zero regression bugs in other registration flows
- No increase in user-reported issues related to patient registration
- User testing confirms no noticeable difference between registration flows

## Dependencies

- UI component library (@healthai/ui)
- Existing Dialog, Popover, and Command components
- React focus management system

## Assumptions

- The issue is purely a focus management/modal interaction problem
- The ReferringDoctorAutocomplete component itself is functioning correctly
- The solution used in RegistrationModal (modal={false}) is a valid approach
