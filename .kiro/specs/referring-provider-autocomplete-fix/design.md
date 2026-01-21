# Patient Registration Modal UI Issues - Design Document

## 1. Design Overview

This design addresses two UI bugs in the AppointmentModal component that affect the patient registration experience:

1. Non-functional Referring Provider autocomplete field
2. Inconsistent modal dimensions compared to RegistrationModal

The solution involves updating the AppointmentModal to match the working patterns from RegistrationModal while maintaining all existing appointment booking functionality.

## 2. Architecture

### 2.1 Component Hierarchy

```
AppointmentModal (Dialog)
├── DialogTrigger
└── DialogContent [CHANGES HERE]
    ├── DialogHeader
    ├── Progress Indicator
    └── Step Content
        ├── Step 0: BookingTypeSelector
        ├── Step 1: PatientLookup [AFFECTED]
        │   └── ReferringDoctorAutocomplete (Popover) [ISSUE 1]
        ├── Step 2: TestSelection
        ├── Step 3: Conditional (Payment/Address/Slot)
        └── Step 4/5: Success
```

### 2.2 Focus Management Flow

**Current (Broken) Flow:**

```
Dialog (modal=true, focus trap enabled)
  └── PatientLookup
      └── ReferringDoctorAutocomplete
          └── Popover (portal-rendered)
              └── CommandInput ❌ Cannot receive focus
```

**Fixed Flow:**

```
Dialog (modal=false, focus trap disabled)
  └── PatientLookup
      └── ReferringDoctorAutocomplete
          └── Popover (portal-rendered)
              └── CommandInput ✓ Can receive focus
```

## 3. Detailed Design

### 3.1 Issue 1: Fix Focus Management

#### 3.1.1 Dialog Modal Property

**Change:** Set `modal={false}` on the Dialog component

**Rationale:**

- Disables focus trapping that prevents Popover input from receiving keyboard events
- Matches the working pattern in RegistrationModal
- Allows portal-rendered components (Popover) to function correctly

**Code Change:**

```tsx
// Before
<Dialog open={open} onOpenChange={setOpen}>

// After
<Dialog open={open} onOpenChange={setOpen} modal={false}>
```

#### 3.1.2 Interaction Outside Handler

**Change:** Add `onInteractOutside` handler to DialogContent

**Rationale:**

- Prevents the Dialog from closing when clicking on Popover content
- Popover is rendered in a portal outside the Dialog DOM tree
- Without this handler, clicking the Popover would close the Dialog

**Code Change:**

```tsx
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

**How it works:**

1. User clicks inside Popover dropdown
2. Event bubbles up and triggers `onInteractOutside`
3. Handler checks if click target is within Popover wrapper
4. If yes, prevents default behavior (closing Dialog)
5. If no, allows Dialog to close normally

### 3.2 Issue 2: Standardize Modal Dimensions

#### 3.2.1 DialogContent CSS Classes

**Change:** Update DialogContent className to match RegistrationModal

**Current:**

```tsx
<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
```

**New:**

```tsx
<DialogContent className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0">
```

**Breakdown of Changes:**

| Property   | Before              | After                      | Reason                                           |
| ---------- | ------------------- | -------------------------- | ------------------------------------------------ |
| Max Width  | `max-w-2xl` (672px) | `sm:max-w-[700px]` (700px) | Consistency with RegistrationModal               |
| Max Height | `max-h-[90vh]`      | Removed                    | Handled by `h-[90vh]`                            |
| Height     | Not set             | `h-[90vh] sm:h-auto`       | Better responsive behavior                       |
| Display    | Not set             | `flex flex-col`            | Proper layout for header/content/footer          |
| Padding    | Default             | `p-0`                      | Remove default padding (content manages its own) |
| Gap        | Default             | `gap-0`                    | Remove gap between flex children                 |
| Overflow   | `overflow-y-auto`   | Removed                    | Content sections handle their own overflow       |

#### 3.2.2 Content Structure Adjustment

**Current Structure:**

```tsx
<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
  <DialogHeader>...</DialogHeader>
  <ProgressIndicator />
  {renderStep()}
</DialogContent>
```

**New Structure:**

```tsx
<DialogContent className="sm:max-w-[700px] h-[90vh] sm:h-auto flex flex-col p-0 gap-0">
  <DialogHeader className="p-6 border-b">...</DialogHeader>
  <div className="flex-1 overflow-y-auto p-6">
    <ProgressIndicator />
    {renderStep()}
  </div>
</DialogContent>
```

**Changes:**

1. DialogHeader gets explicit padding and border
2. Content wrapped in flex container with overflow handling
3. Progress indicator and step content share the scrollable area

### 3.3 Layout Comparison

#### Before (AppointmentModal):

```
┌─────────────────────────────────┐ 672px
│ Header                          │
│ Progress ████████░░░░░░░░░░░░░ │
│                                 │
│ [Content scrolls here]          │
│                                 │
│                                 │
└─────────────────────────────────┘
```

#### After (AppointmentModal - Matches RegistrationModal):

```
┌───────────────────────────────────┐ 700px
│ Header                            │
├───────────────────────────────────┤
│ ┌───────────────────────────────┐ │
│ │ Progress ████████░░░░░░░░░░░ │ │
│ │                               │ │
│ │ [Content scrolls here]        │ │
│ │                               │ │
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

## 4. Component Changes

### 4.1 AppointmentModal Component

**File:** `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Changes Required:**

1. Add `modal={false}` to Dialog component
2. Update DialogContent className
3. Add `onInteractOutside` handler to DialogContent
4. Restructure content layout with proper flex containers
5. Add padding and borders to DialogHeader

**No Changes to:**

- State management
- Step rendering logic
- Business logic (booking, payment, slots)
- Props interface
- Event handlers (except onInteractOutside)

### 4.2 Affected Components (No Changes)

These components remain unchanged:

- `PatientLookup` - Works correctly with both modal types
- `ReferringDoctorAutocomplete` - Already has proper handlers
- `BookingTypeSelector` - No interaction with modals
- `TestSelection` - No interaction with modals
- `SlotSelection` - No interaction with modals
- `PaymentCollection` - No interaction with modals
- `RegistrationModal` - Already working correctly

## 5. User Experience Flow

### 5.1 Before Fix

```
User Journey (Book Appointment):
1. Click "Book Appointment" ✓
2. Select booking type (Walk-in/Scheduled/Home Collection) ✓
3. Click "Register New Patient" ✓
4. Fill patient details ✓
5. Click "Referring Doctor" field ✓
6. Dropdown opens ✓
7. Try to type ❌ BLOCKED - Cannot type
8. Cannot search for doctor ❌
9. Cannot add new doctor ❌
```

### 5.2 After Fix

```
User Journey (Book Appointment):
1. Click "Book Appointment" ✓
2. Select booking type (Walk-in/Scheduled/Home Collection) ✓
3. Click "Register New Patient" ✓
4. Fill patient details ✓
5. Click "Referring Doctor" field ✓
6. Dropdown opens ✓
7. Type doctor name ✓ WORKS
8. See search results ✓
9. Select or add doctor ✓
10. Complete registration ✓
```

### 5.3 Visual Consistency

**Before:**

- Book Appointment modal: 672px wide (feels cramped)
- Register Walk-in modal: 700px wide (comfortable)
- User notices size difference when switching flows

**After:**

- Book Appointment modal: 700px wide ✓
- Register Walk-in modal: 700px wide ✓
- Consistent experience across all flows ✓

## 6. Edge Cases & Considerations

### 6.1 Modal Backdrop Behavior

**Consideration:** With `modal={false}`, clicking outside the Dialog will still close it

**Solution:** The `onInteractOutside` handler only prevents closing when clicking on Popover content, not when clicking on the backdrop. This is the desired behavior.

### 6.2 Keyboard Navigation

**Consideration:** Tab key should work correctly within the Dialog and Popover

**Solution:** With `modal={false}`, focus is not trapped, allowing natural tab navigation between Dialog and Popover.

### 6.3 Multiple Popovers

**Consideration:** If multiple Popovers are open simultaneously

**Solution:** The `onInteractOutside` handler checks for any element with `[data-radix-popper-content-wrapper]`, so it works for any Popover.

### 6.4 Mobile Responsiveness

**Consideration:** Modal size on mobile devices

**Solution:**

- `sm:max-w-[700px]` only applies on small screens and up
- On mobile, modal takes full width
- `h-[90vh] sm:h-auto` ensures proper height on all devices

### 6.5 Existing Functionality

**Consideration:** Ensure all appointment booking steps still work

**Testing Required:**

- Walk-in booking with payment
- Scheduled booking with slot selection
- Home collection with address and slot
- All booking types with new patient registration
- All booking types with existing patient selection

## 7. Testing Strategy

### 7.1 Manual Testing Checklist

**Issue 1: Referring Provider Autocomplete**

- [ ] Open Book Appointment modal
- [ ] Select Walk-in booking type
- [ ] Click "Register New Patient"
- [ ] Click "Referring Doctor" field
- [ ] Verify dropdown opens
- [ ] Type doctor name (min 3 chars)
- [ ] Verify search results appear
- [ ] Select a doctor from list
- [ ] Verify doctor is selected
- [ ] Repeat for Scheduled booking type
- [ ] Repeat for Home Collection booking type

**Issue 2: Modal Size Consistency**

- [ ] Open Book Appointment modal
- [ ] Measure modal width (should be 700px on desktop)
- [ ] Open Register Walk-in modal
- [ ] Measure modal width (should be 700px on desktop)
- [ ] Open Patients → Register Patient modal
- [ ] Measure modal width (should be 700px on desktop)
- [ ] Verify all three modals look identical in size
- [ ] Test on mobile (should be full width)
- [ ] Test on tablet (should be 700px)

**Regression Testing**

- [ ] Complete a walk-in booking with payment
- [ ] Complete a scheduled booking with slot
- [ ] Complete a home collection booking
- [ ] Verify payment collection works
- [ ] Verify slot selection works
- [ ] Verify address confirmation works
- [ ] Verify success screens display correctly
- [ ] Test with existing patient selection
- [ ] Test with new patient registration

### 7.2 Browser Testing

Test in:

- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

### 7.3 Accessibility Testing

- [ ] Keyboard navigation works (Tab, Shift+Tab, Enter, Escape)
- [ ] Screen reader announces modal correctly
- [ ] Focus moves to Popover input when opened
- [ ] Focus returns to trigger button when Popover closes
- [ ] All interactive elements are keyboard accessible

## 8. Rollback Plan

If issues are discovered after deployment:

**Step 1:** Revert the changes to AppointmentModal

```bash
git revert <commit-hash>
```

**Step 2:** The component will return to previous state:

- Referring Provider field will be non-functional (known issue)
- Modal size will be 672px (inconsistent but functional)

**Step 3:** Investigate and fix any new issues before re-applying

**Risk:** Low - Changes are isolated to AppointmentModal component

## 9. Performance Considerations

**Impact:** Minimal to none

**Analysis:**

- `modal={false}` reduces focus trap overhead (slight improvement)
- CSS class changes have no performance impact
- No new components or state added
- No additional API calls
- No changes to rendering logic

**Expected:** No measurable performance difference

## 10. Security Considerations

**Impact:** None

**Analysis:**

- No changes to authentication or authorization
- No changes to data validation
- No changes to API calls
- No new user input fields
- No changes to data storage

**Conclusion:** No security implications

## 11. Maintenance Considerations

### 11.1 Code Consistency

After this fix:

- AppointmentModal and RegistrationModal will have consistent patterns
- Both use `modal={false}` for nested Popover support
- Both use `sm:max-w-[700px]` for consistent sizing
- Both use `onInteractOutside` handler for Popover protection

### 11.2 Future Changes

When modifying either modal:

- Consider applying changes to both for consistency
- Test Popover interactions after any Dialog changes
- Maintain the same modal dimensions
- Keep the `onInteractOutside` handler pattern

### 11.3 Documentation

Update component documentation to note:

- Why `modal={false}` is required (Popover support)
- Why `onInteractOutside` handler is needed
- Standard modal dimensions for registration flows

## 12. Success Criteria

### 12.1 Functional Requirements Met

✓ Users can type in Referring Provider field in Book Appointment flow
✓ Search results appear when typing (min 3 characters)
✓ Users can select existing providers
✓ Users can add new providers
✓ Modal dimensions are consistent (700px) across all flows
✓ Form layout is visually identical across all flows

### 12.2 Non-Functional Requirements Met

✓ No performance degradation
✓ No security vulnerabilities introduced
✓ Code follows existing patterns
✓ Browser compatibility maintained
✓ Accessibility standards met
✓ No regression in existing functionality

### 12.3 User Experience Improved

✓ Consistent interface across all registration entry points
✓ Referring Provider field works in all flows
✓ No visual jarring when switching between flows
✓ Professional and polished user experience

## 13. Conclusion

This design provides a minimal, focused solution to both UI issues by:

1. **Adopting proven patterns** from RegistrationModal
2. **Making surgical changes** to AppointmentModal only
3. **Maintaining all existing functionality**
4. **Improving consistency** across the application
5. **Enhancing user experience** without adding complexity

The implementation is straightforward, low-risk, and follows established patterns in the codebase.
