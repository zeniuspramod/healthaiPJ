# Patient Registration Modal UI Issues - Fix Specification

## Quick Summary

This spec addresses two UI bugs in the Diagnostic Center's Book Appointment flow:

1. **Non-functional Referring Provider autocomplete** - Users cannot type in the field
2. **Inconsistent modal dimensions** - Different sizes across registration flows

## Files

- **requirements.md** - Detailed problem statement, user stories, and acceptance criteria
- **design.md** - Technical design, architecture, and implementation approach
- **tasks.md** - Step-by-step implementation tasks with testing procedures

## The Problem

### Issue 1: Cannot Type in Referring Provider Field

When registering a new patient through Book Appointment → (any booking type) → Register New Patient, the Referring Provider autocomplete dropdown opens but the input field is not typeable.

**Root Cause:** Modal Dialog with focus trapping prevents Popover input from receiving keyboard events.

### Issue 2: Inconsistent Modal Size

The patient registration modal has different dimensions:

- Book Appointment flow: 672px wide
- Register Walk-in flow: 700px wide
- Patients Page flow: 700px wide

**Root Cause:** Different CSS classes applied to DialogContent components.

## The Solution

### Fix 1: Enable Popover Interaction

1. Set `modal={false}` on Dialog component (disables focus trapping)
2. Add `onInteractOutside` handler to prevent unwanted closing
3. Matches the working pattern from RegistrationModal

### Fix 2: Standardize Modal Dimensions

1. Change DialogContent from `max-w-2xl` to `sm:max-w-[700px]`
2. Update layout classes to match RegistrationModal
3. Restructure content with proper flex containers

## Impact

**Files Modified:** 1 file

- `apps/diagnostic-center/components/front-desk/appointment-modal.tsx`

**Estimated Time:** 2-3 hours

**Risk Level:** Low (isolated changes, proven patterns)

## Quick Start

1. Read `requirements.md` for full context
2. Review `design.md` for technical approach
3. Follow `tasks.md` for implementation steps

## Testing Checklist

- [ ] Can type in Referring Provider field in all booking flows
- [ ] Modal is 700px wide on desktop (consistent across all flows)
- [ ] All booking flows complete successfully (walk-in, scheduled, home collection)
- [ ] Works in Chrome, Firefox, Safari, Edge
- [ ] Keyboard navigation works correctly
- [ ] No console errors

## Success Criteria

✓ Referring Provider autocomplete works in Book Appointment flow
✓ Modal dimensions are consistent (700px) across all registration flows
✓ No regression in existing functionality
✓ Professional and consistent user experience

## Related Components

- `AppointmentModal` - Component being fixed
- `RegistrationModal` - Reference implementation (already working)
- `PatientLookup` - Patient search and registration form
- `ReferringDoctorAutocomplete` - The autocomplete component

## Notes

- RegistrationModal already uses these patterns and works correctly
- We're adopting proven patterns, not inventing new ones
- Changes are minimal and surgical
- No changes to business logic or data flow
