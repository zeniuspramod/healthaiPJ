# Lab Test Order Button Fix - Design

## Solution Overview

Add the missing Dialog component to the Laboratory page JSX that connects to the existing state management and handlers. The dialog will provide a complete form for creating lab orders with patient selection, test selection, priority setting, and clinical notes.

## Architecture

### Component Structure

```
LaboratoryPage
├── Header with "Order Lab Test" button (existing)
├── Stats Cards (existing)
├── Tabs (existing)
└── Order Dialog (NEW - to be added)
    ├── Patient Selection
    ├── Priority Selection
    ├── Clinical Notes
    ├── Test Search & Selection
    └── Action Buttons
```

### State Management (Existing - No Changes)

- `isOrderDialogOpen`: Controls dialog visibility
- `newOrder`: Form data object
  - `patientId`: Selected patient ID
  - `tests`: Array of selected test IDs
  - `priority`: Order priority (routine/urgent/stat)
  - `clinicalNotes`: Clinical indication text
- `patients`: List of available patients
- `labTests`: List of available lab tests
- `testSearchQuery`: Search filter for tests

## UI Design

### Dialog Layout

```
┌─────────────────────────────────────────┐
│ Order Lab Test                      [X] │
├─────────────────────────────────────────┤
│                                         │
│ Patient *                               │
│ [Select patient dropdown ▼]             │
│                                         │
│ Priority *                              │
│ [Routine ▼]                             │
│                                         │
│ Clinical Notes                          │
│ [Text area for notes]                   │
│                                         │
│ Select Tests (0 selected) *             │
│ [🔍 Search tests...]                    │
│ ┌─────────────────────────────────┐   │
│ │ ☐ CBC - Complete Blood Count    │   │
│ │   CBC001 • Hematology • $45     │   │
│ │                                 │   │
│ │ ☐ Lipid Panel                   │   │
│ │   LIP001 • Chemistry • $60      │   │
│ └─────────────────────────────────┘   │
│                                         │
├─────────────────────────────────────────┤
│                    [Cancel] [Create Order]│
└─────────────────────────────────────────┘
```

### Visual States

1. **Default**: All fields empty, Create Order button disabled
2. **Filling**: User selecting patient and tests
3. **Valid**: Required fields filled, Create Order button enabled
4. **Submitting**: Loading state on Create Order button
5. **Error**: Error message displayed above footer
6. **Success**: Dialog closes, orders list refreshes

## Implementation Details

### Dialog Component Structure

```tsx
<Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
    <DialogHeader>
      <DialogTitle>Order Lab Test</DialogTitle>
      <DialogDescription>
        Select patient and tests to create a new lab order
      </DialogDescription>
    </DialogHeader>

    {/* Form Fields */}
    <div className="space-y-4">
      {/* Patient Selection */}
      {/* Priority Selection */}
      {/* Clinical Notes */}
      {/* Test Selection with Search */}
    </div>

    <DialogFooter>
      <Button variant="outline" onClick={handleCancel}>
        Cancel
      </Button>
      <Button onClick={handleCreateOrder} disabled={!isValid}>
        Create Order
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

### Form Validation

- **Patient**: Required - must select a patient
- **Tests**: Required - must select at least one test
- **Priority**: Required - defaults to "routine"
- **Clinical Notes**: Optional

### Test Selection UI

- Scrollable list of available tests (max-height: 300px)
- Each test shows:
  - Checkbox/visual indicator for selection
  - Test name (bold)
  - Test code, category, and price (muted text)
  - Fasting requirement if applicable
- Click anywhere on test card to toggle selection
- Selected tests have primary border and background tint
- Search filters tests by name or code

### Patient Selection

- Dropdown/Select component
- Shows: `{firstName} {lastName} - MRN: {mrn}`
- Searchable if many patients
- Required field

### Error Handling

- API errors displayed in alert/toast
- Validation errors prevent submission
- Network errors show retry option

## Data Flow

### Order Creation Flow

```
1. User clicks "Order Lab Test" button
   → setIsOrderDialogOpen(true)

2. Dialog opens with empty form
   → Displays patients and tests from state

3. User fills form
   → Updates newOrder state via setNewOrder

4. User clicks "Create Order"
   → Validates required fields
   → Calls handleCreateOrder()
   → POST to /api/laboratory/orders

5. On Success
   → setIsOrderDialogOpen(false)
   → Reset newOrder state
   → fetchLabOrders() to refresh list

6. On Error
   → Display error message
   → Keep dialog open for retry
```

## Integration Points

### Existing Handlers (No Changes)

- `handleCreateOrder()`: Already implements API call
- `toggleTestSelection()`: Already handles test selection
- `fetchLabOrders()`: Already refreshes orders list
- `fetchPatients()`: Already loads patient list
- `fetchLabTests()`: Already loads test catalog

### API Endpoints (No Changes)

- `POST /api/laboratory/orders`: Create new order
- `GET /api/patients`: Get patient list
- `GET /api/laboratory/tests`: Get test catalog

## Styling & Accessibility

### Styling

- Use existing UI components from `@healthai/ui`
- Match existing dialog patterns in the application
- Responsive: max-width 2xl, scrollable content
- Consistent spacing with space-y-4

### Accessibility

- Proper ARIA labels on form fields
- Keyboard navigation support
- Focus management (focus first field on open)
- Screen reader announcements for selection count
- Clear error messages

## Testing Strategy

### Manual Testing

1. Click "Order Lab Test" button → Dialog opens
2. Try to submit empty form → Button disabled
3. Select patient only → Button still disabled
4. Select patient and test → Button enabled
5. Submit form → Order created, dialog closes
6. Verify new order appears in list
7. Test search functionality
8. Test multiple test selection
9. Test cancel button
10. Test clicking outside dialog

### Edge Cases

- No patients available
- No tests available
- API timeout/error
- Duplicate order submission
- Very long test list (scrolling)
- Very long clinical notes

## Correctness Properties

### Property 1: Dialog Visibility

**Validates: Requirements 1.1**

- **Property**: When `isOrderDialogOpen` is true, the dialog is visible; when false, it is hidden
- **Test Strategy**: Toggle state and verify DOM presence

### Property 2: Form Validation

**Validates: Requirements 1.9, 3.1**

- **Property**: The submit button is disabled if and only if `patientId` is empty OR `tests` array is empty
- **Test Strategy**: Property-based test with various form states

### Property 3: Test Selection Idempotency

**Validates: Requirements 2.3**

- **Property**: Clicking a test twice results in the same state as not clicking it
- **Test Strategy**: Toggle test selection twice, verify original state

### Property 4: Order Creation Success

**Validates: Requirements 1.7, 1.8**

- **Property**: On successful API response, dialog closes AND orders list is refreshed AND form is reset
- **Test Strategy**: Mock successful API call, verify all three outcomes

### Property 5: Search Filter Correctness

**Validates: Requirements 2.1**

- **Property**: Filtered tests contain the search query in either name or code (case-insensitive)
- **Test Strategy**: Property-based test with random search strings

## Implementation Plan

### Phase 1: Add Dialog JSX

1. Add Dialog component after the Tabs component
2. Connect to existing state (`isOrderDialogOpen`)
3. Add DialogHeader with title and description

### Phase 2: Add Form Fields

1. Patient selection dropdown
2. Priority selection dropdown
3. Clinical notes textarea
4. Test search input

### Phase 3: Add Test Selection List

1. Render filtered test list
2. Add click handlers using existing `toggleTestSelection`
3. Add visual indicators for selected tests
4. Add selection count display

### Phase 4: Add Form Actions

1. Cancel button (closes dialog, resets form)
2. Create Order button (calls existing handler)
3. Add validation logic for button disabled state

### Phase 5: Testing & Refinement

1. Manual testing of all user flows
2. Fix any styling inconsistencies
3. Add error handling UI
4. Test edge cases

## Risks & Mitigations

### Risk 1: State Synchronization

- **Risk**: Dialog state out of sync with form state
- **Mitigation**: Use controlled components, single source of truth

### Risk 2: Performance with Large Test Lists

- **Risk**: Slow rendering with 100+ tests
- **Mitigation**: Already using search filter, consider virtualization if needed

### Risk 3: Concurrent Order Creation

- **Risk**: User clicks Create Order multiple times
- **Mitigation**: Disable button during submission, add loading state

## Future Enhancements (Out of Scope)

- Bulk test selection (select all in category)
- Recent/favorite tests quick selection
- Order templates
- Patient search/autocomplete
- Test recommendations based on patient history
