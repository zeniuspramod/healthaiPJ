# Cancel Button Fix - Tenant Onboarding Wizard

## Issue
When clicking the Cancel button in the tenant onboarding wizard, the confirmation dialog was not appearing, making it seem like the button wasn't working.

## Root Cause
The AlertDialog component had a z-index of `z-50` (which equals 50), but the tenant onboarding wizard modal has a z-index of `9998`. This meant the confirmation dialog was rendering **behind** the wizard modal, making it invisible to users.

## Solution
Updated the AlertDialog component's z-index values to ensure it appears above all modals:

### Changes Made

**File**: `components/ui/alert-dialog.tsx`

1. **AlertDialogOverlay**: Changed from `z-50` to `z-[10000]`
2. **AlertDialogContent**: Changed from `z-50` to `z-[10001]`

### Z-Index Hierarchy
```
10001 - AlertDialog Content (top layer)
10000 - AlertDialog Overlay
9999  - Select Dropdown Content
9998  - Wizard Modal
```

## How It Works Now

1. User clicks **Cancel** button in wizard
2. Confirmation dialog appears **above** the wizard modal
3. User can choose:
   - **Continue Editing** - Returns to wizard
   - **Yes, Cancel** - Closes wizard and clears all data

## Benefits

1. **Visible Confirmation**: Dialog now appears properly above the wizard
2. **Data Protection**: Users are warned before losing their work
3. **Clear Options**: Two clear choices for the user
4. **Consistent Behavior**: Works the same way across all browsers

## Testing

- [x] Cancel button shows confirmation dialog
- [x] Dialog appears above wizard modal
- [x] "Continue Editing" returns to wizard
- [x] "Yes, Cancel" closes wizard and clears data
- [x] Form data is properly reset on cancel

## Date
December 9, 2025

## Notes
This fix applies globally to all AlertDialog components in the application, ensuring they always appear above other modals and dialogs.
