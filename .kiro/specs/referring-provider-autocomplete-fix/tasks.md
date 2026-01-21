# Patient Registration Modal UI Issues - Implementation Tasks

## Task Overview

This task list implements fixes for two UI bugs in the AppointmentModal component:

1. Non-functional Referring Provider autocomplete field
2. Inconsistent modal dimensions

**Estimated Total Time:** 2-3 hours
**Risk Level:** Low
**Files Modified:** 1 file (`appointment-modal.tsx`)

---

## Tasks

### 1. Update AppointmentModal Dialog Configuration

**Status:** Not Started
**Estimated Time:** 15 minutes
**Priority:** High

**Description:**
Update the Dialog component in AppointmentModal to disable focus trapping, allowing nested Popover components to function correctly.

**Changes Required:**

- Add `modal={false}` prop to the Dialog component
- This matches the pattern used in RegistrationModal

**File:** `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Code Change:**

```tsx
// Line ~508 (approximate)
// Before:
<Dialog open={open} onOpenChange={setOpen}>

// After:
<Dialog open={open} onOpenChange={setOpen} modal={false}>
```

**Acceptance Criteria:**

- [ ] Dialog component has `modal={false}` prop
- [ ] No TypeScript errors
- [ ] Modal still opens and closes correctly

---

### 2. Update DialogContent CSS Classes

**Status:** Not Started
**Estimated Time:** 20 minutes
**Priority:** High

**Description:**
Standardize the DialogContent dimensions and layout to match RegistrationModal, ensuring consistent user experience across all registration flows.

**Changes Required:**

- Replace `max-w-2xl` with `sm:max-w-[700px]`
- Replace `max-h-[90vh] overflow-y-auto` with `h-[90vh] sm:h-auto flex flex-col p-0 gap-0`

**File:** `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Code Change:**

```tsx
// Line ~510 (approximate)
// Before:
<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">

// After:
<DialogContent className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0">
```

**Acceptance Criteria:**

- [ ] DialogContent uses `sm:max-w-[700px]` for width
- [ ] DialogContent uses `h-[90vh] sm:h-auto` for height
- [ ] DialogContent uses `flex flex-col p-0 gap-0` for layout
- [ ] Modal width is 700px on desktop
- [ ] Modal is full width on mobile
- [ ] No layout breaking issues

---

### 3. Add onInteractOutside Handler to DialogContent

**Status:** Not Started
**Estimated Time:** 25 minutes
**Priority:** High

**Description:**
Add an event handler to prevent the Dialog from closing when users interact with the Popover dropdown (Referring Provider autocomplete).

**Changes Required:**

- Add `onInteractOutside` prop to DialogContent
- Implement handler that checks for Popover content wrapper
- Prevent default behavior when clicking inside Popover

**File:** `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Code Change:**

```tsx
// Line ~510 (approximate)
<DialogContent
  className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0"
  onInteractOutside={(e) => {
    // Don't close dialog when clicking on popover content
    const target = e.target as HTMLElement;
    if (target.closest('[data-radix-popper-content-wrapper]')) {
      e.preventDefault();
    }
  }}
>
```

**Acceptance Criteria:**

- [ ] `onInteractOutside` handler is added
- [ ] Handler checks for `[data-radix-popper-content-wrapper]`
- [ ] Clicking inside Popover doesn't close Dialog
- [ ] Clicking outside Dialog still closes it
- [ ] No TypeScript errors

---

### 4. Restructure DialogContent Layout

**Status:** Not Started
**Estimated Time:** 30 minutes
**Priority:** High

**Description:**
Reorganize the content structure inside DialogContent to properly handle the flex layout and scrolling behavior, matching the RegistrationModal pattern.

**Changes Required:**

- Add padding and border to DialogHeader
- Wrap progress indicator and step content in a scrollable container
- Ensure proper flex layout for header and content

**File:** `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Code Changes:**

**Step 1: Update DialogHeader**

```tsx
// Line ~511 (approximate)
// Before:
<DialogHeader>

// After:
<DialogHeader className="p-6 border-b">
```

**Step 2: Wrap Content in Scrollable Container**

```tsx
// Before:
<DialogContent className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0">
  <DialogHeader className="p-6 border-b">
    {/* ... header content ... */}
  </DialogHeader>

  {/* Progress Indicator */}
  {((bookingType === "home_collection" && step < 5) ||
    (bookingType !== "home_collection" && step < 4)) && (
    <div className="flex items-center gap-2 mb-4">
      {/* ... progress bars ... */}
    </div>
  )}

  {renderStep()}
</DialogContent>

// After:
<DialogContent className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0">
  <DialogHeader className="p-6 border-b">
    {/* ... header content ... */}
  </DialogHeader>

  <div className="flex-1 overflow-y-auto p-6">
    {/* Progress Indicator */}
    {((bookingType === "home_collection" && step < 5) ||
      (bookingType !== "home_collection" && step < 4)) && (
      <div className="flex items-center gap-2 mb-4">
        {/* ... progress bars ... */}
      </div>
    )}

    {renderStep()}
  </div>
</DialogContent>
```

**Acceptance Criteria:**

- [ ] DialogHeader has `p-6 border-b` classes
- [ ] Progress indicator and step content are wrapped in scrollable div
- [ ] Scrollable div has `flex-1 overflow-y-auto p-6` classes
- [ ] Content scrolls properly when it exceeds viewport height
- [ ] Header remains fixed at top
- [ ] Layout matches RegistrationModal visually

---

### 5. Test Referring Provider Autocomplete Functionality

**Status:** Not Started
**Estimated Time:** 30 minutes
**Priority:** High

**Description:**
Manually test the Referring Provider autocomplete field in all booking flows to ensure it works correctly after the fixes.

**Test Cases:**

**Test 1: Walk-in Booking Flow**

- [ ] Open Book Appointment modal
- [ ] Select "Walk-in" booking type
- [ ] Click "Register New Patient"
- [ ] Fill required patient fields
- [ ] Click "Referring Doctor" field
- [ ] Verify dropdown opens
- [ ] Type "test" (3+ characters)
- [ ] Verify search results appear
- [ ] Select a doctor from results
- [ ] Verify doctor is selected and displayed

**Test 2: Scheduled Booking Flow**

- [ ] Open Book Appointment modal
- [ ] Select "Scheduled" booking type
- [ ] Click "Register New Patient"
- [ ] Fill required patient fields
- [ ] Click "Referring Doctor" field
- [ ] Type doctor name
- [ ] Verify autocomplete works
- [ ] Select or add new doctor

**Test 3: Home Collection Booking Flow**

- [ ] Open Book Appointment modal
- [ ] Select "Home Collection" booking type
- [ ] Click "Register New Patient"
- [ ] Fill required patient fields
- [ ] Click "Referring Doctor" field
- [ ] Type doctor name
- [ ] Verify autocomplete works
- [ ] Select or add new doctor

**Test 4: Add New Doctor**

- [ ] In any booking flow, register new patient
- [ ] Click "Referring Doctor" field
- [ ] Type a name that doesn't exist
- [ ] Click "Add as new doctor" button
- [ ] Verify doctor is created and selected

**Acceptance Criteria:**

- [ ] Can type in Referring Provider field in all flows
- [ ] Search results appear after typing 3+ characters
- [ ] Can select existing doctors
- [ ] Can add new doctors
- [ ] Selected doctor displays correctly
- [ ] No console errors

---

### 6. Test Modal Size Consistency

**Status:** Not Started
**Estimated Time:** 20 minutes
**Priority:** Medium

**Description:**
Verify that the modal dimensions are consistent across all registration entry points.

**Test Cases:**

**Test 1: Book Appointment Modal**

- [ ] Open Book Appointment modal
- [ ] Measure modal width using browser dev tools
- [ ] Verify width is 700px on desktop (>640px viewport)
- [ ] Verify modal is full width on mobile (<640px viewport)
- [ ] Take screenshot for comparison

**Test 2: Register Walk-in Modal**

- [ ] Open Register Walk-in modal
- [ ] Measure modal width
- [ ] Verify width is 700px on desktop
- [ ] Take screenshot for comparison

**Test 3: Patients Page Register Modal**

- [ ] Navigate to Patients page
- [ ] Click "Register Patient"
- [ ] Measure modal width
- [ ] Verify width is 700px on desktop
- [ ] Take screenshot for comparison

**Test 4: Visual Comparison**

- [ ] Compare all three screenshots
- [ ] Verify modals look identical in size
- [ ] Verify form fields have same spacing
- [ ] Verify no visual jarring or differences

**Acceptance Criteria:**

- [ ] All modals are 700px wide on desktop
- [ ] All modals are full width on mobile
- [ ] Visual appearance is consistent
- [ ] Form layout is identical
- [ ] No noticeable size differences

---

### 7. Regression Testing - Complete Booking Flows

**Status:** Not Started
**Estimated Time:** 45 minutes
**Priority:** High

**Description:**
Test all appointment booking flows end-to-end to ensure no functionality was broken by the changes.

**Test Cases:**

**Test 1: Walk-in Booking with New Patient**

- [ ] Open Book Appointment modal
- [ ] Select "Walk-in" booking type
- [ ] Click "Register New Patient"
- [ ] Fill all required patient fields
- [ ] Select referring doctor (optional)
- [ ] Click Next
- [ ] Select tests
- [ ] Click Next
- [ ] Enter payment details
- [ ] Click "Confirm Booking"
- [ ] Verify success screen appears
- [ ] Verify appointment number is displayed

**Test 2: Scheduled Booking with Existing Patient**

- [ ] Open Book Appointment modal
- [ ] Select "Scheduled" booking type
- [ ] Search for existing patient
- [ ] Select patient from results
- [ ] Click Next
- [ ] Select tests
- [ ] Select appointment type
- [ ] Click Next
- [ ] Select date and time slot
- [ ] Click "Confirm Booking"
- [ ] Verify success screen appears

**Test 3: Home Collection with New Patient**

- [ ] Open Book Appointment modal
- [ ] Select "Home Collection" booking type
- [ ] Click "Register New Patient"
- [ ] Fill patient details including address
- [ ] Select referring doctor
- [ ] Click Next
- [ ] Select tests
- [ ] Click Next
- [ ] Verify address confirmation
- [ ] Click Next
- [ ] Select time slot
- [ ] Click "Confirm Booking"
- [ ] Verify success screen appears

**Test 4: Modal Interactions**

- [ ] Click outside modal (should close)
- [ ] Open modal, click "Change Booking Type" (should work)
- [ ] Open modal, click Back button (should work)
- [ ] Open modal, press Escape key (should close)
- [ ] Open Referring Provider dropdown, click outside it (should close dropdown but not modal)

**Acceptance Criteria:**

- [ ] All booking flows complete successfully
- [ ] Payment collection works
- [ ] Slot selection works
- [ ] Address confirmation works
- [ ] Success screens display correctly
- [ ] Modal interactions work as expected
- [ ] No console errors
- [ ] No visual glitches

---

### 8. Browser Compatibility Testing

**Status:** Not Started
**Estimated Time:** 30 minutes
**Priority:** Medium

**Description:**
Test the fixes in multiple browsers to ensure cross-browser compatibility.

**Test Cases:**

**Chrome (Latest)**

- [ ] Test Referring Provider autocomplete
- [ ] Test modal dimensions
- [ ] Complete a booking flow
- [ ] Verify no issues

**Firefox (Latest)**

- [ ] Test Referring Provider autocomplete
- [ ] Test modal dimensions
- [ ] Complete a booking flow
- [ ] Verify no issues

**Safari (Latest)**

- [ ] Test Referring Provider autocomplete
- [ ] Test modal dimensions
- [ ] Complete a booking flow
- [ ] Verify no issues

**Edge (Latest)**

- [ ] Test Referring Provider autocomplete
- [ ] Test modal dimensions
- [ ] Complete a booking flow
- [ ] Verify no issues

**Acceptance Criteria:**

- [ ] Works correctly in Chrome
- [ ] Works correctly in Firefox
- [ ] Works correctly in Safari
- [ ] Works correctly in Edge
- [ ] No browser-specific issues
- [ ] Consistent behavior across browsers

---

### 9. Accessibility Testing

**Status:** Not Started
**Estimated Time:** 25 minutes
**Priority:** Medium

**Description:**
Verify that the changes maintain accessibility standards and keyboard navigation works correctly.

**Test Cases:**

**Keyboard Navigation**

- [ ] Open modal using Enter key on trigger button
- [ ] Tab through all form fields
- [ ] Tab into Referring Provider field
- [ ] Press Enter to open dropdown
- [ ] Use arrow keys to navigate dropdown
- [ ] Press Enter to select item
- [ ] Tab to next field
- [ ] Verify focus order is logical

**Screen Reader Testing**

- [ ] Enable screen reader (NVDA/JAWS/VoiceOver)
- [ ] Navigate to Book Appointment button
- [ ] Verify button is announced correctly
- [ ] Open modal
- [ ] Verify modal title is announced
- [ ] Navigate through form fields
- [ ] Verify all labels are announced
- [ ] Open Referring Provider dropdown
- [ ] Verify dropdown items are announced

**Focus Management**

- [ ] Open modal, verify focus moves to first input
- [ ] Open Referring Provider dropdown, verify focus moves to search input
- [ ] Close dropdown, verify focus returns to trigger button
- [ ] Close modal, verify focus returns to trigger button

**Acceptance Criteria:**

- [ ] All interactive elements are keyboard accessible
- [ ] Tab order is logical
- [ ] Focus indicators are visible
- [ ] Screen reader announces all elements correctly
- [ ] No focus traps
- [ ] Escape key closes modal and dropdown appropriately

---

### 10. Code Review and Documentation

**Status:** Not Started
**Estimated Time:** 20 minutes
**Priority:** Low

**Description:**
Review the code changes, ensure code quality, and update any necessary documentation.

**Tasks:**

- [ ] Review all code changes for quality
- [ ] Ensure consistent code style
- [ ] Check for any console.log statements (remove if found)
- [ ] Verify TypeScript types are correct
- [ ] Add code comments if needed
- [ ] Update component documentation if needed
- [ ] Verify no unused imports
- [ ] Run linter and fix any issues

**Acceptance Criteria:**

- [ ] Code follows project style guidelines
- [ ] No console.log statements
- [ ] No TypeScript errors
- [ ] No linting errors
- [ ] Code is well-commented where necessary
- [ ] Documentation is updated if needed

---

## Task Dependencies

```
Task 1 (Dialog modal={false})
  ↓
Task 2 (CSS classes) ← Can be done in parallel with Task 1
  ↓
Task 3 (onInteractOutside handler)
  ↓
Task 4 (Layout restructure)
  ↓
Task 5 (Test autocomplete) ← Must complete Tasks 1-4 first
  ↓
Task 6 (Test modal size) ← Can be done in parallel with Task 5
  ↓
Task 7 (Regression testing) ← Must complete Tasks 5-6 first
  ↓
Task 8 (Browser testing) ← Can be done in parallel with Task 7
  ↓
Task 9 (Accessibility testing) ← Can be done in parallel with Task 8
  ↓
Task 10 (Code review) ← Must complete all previous tasks
```

## Rollback Plan

If critical issues are discovered:

1. **Immediate Rollback:**

   ```bash
   git revert <commit-hash>
   git push
   ```

2. **Partial Rollback (if only one issue):**
   - Revert specific changes (e.g., only CSS or only modal prop)
   - Keep working changes in place

3. **Known State:**
   - Referring Provider will be non-functional (existing bug)
   - Modal size will be 672px (existing inconsistency)
   - All other functionality will work

## Success Criteria

### Functional

- ✓ Referring Provider autocomplete works in all booking flows
- ✓ Users can type, search, and select doctors
- ✓ Modal dimensions are consistent (700px) across all flows

### Non-Functional

- ✓ No performance degradation
- ✓ No accessibility regressions
- ✓ Works in all major browsers
- ✓ No console errors
- ✓ Code quality maintained

### User Experience

- ✓ Consistent interface across all registration entry points
- ✓ Professional and polished appearance
- ✓ No visual jarring when switching flows

## Notes

- All tasks should be completed in order unless marked as parallel
- Each task should be tested before moving to the next
- If any task fails, stop and investigate before proceeding
- Take screenshots before and after for comparison
- Document any unexpected issues or edge cases discovered
