# Lab Test Order Button Fix - Implementation Tasks

## Task List

- [x] 1. Add Dialog Component Structure
  - [x] 1.1 Add Dialog wrapper with open state binding
  - [x] 1.2 Add DialogContent with proper sizing
  - [x] 1.3 Add DialogHeader with title and description
  - [x] 1.4 Add DialogFooter with action buttons

- [x] 2. Implement Patient Selection Field
  - [x] 2.1 Add Label for patient field
  - [x] 2.2 Add Select component for patient dropdown
  - [x] 2.3 Populate dropdown with patients from state
  - [x] 2.4 Connect to newOrder.patientId state
  - [x] 2.5 Display patient name and MRN in dropdown options

- [x] 3. Implement Priority Selection Field
  - [x] 3.1 Add Label for priority field
  - [x] 3.2 Add Select component for priority dropdown
  - [x] 3.3 Add options: routine, urgent, stat
  - [x] 3.4 Connect to newOrder.priority state
  - [x] 3.5 Set default value to "routine"

- [x] 4. Implement Clinical Notes Field
  - [x] 4.1 Add Label for clinical notes
  - [x] 4.2 Add Textarea component
  - [x] 4.3 Connect to newOrder.clinicalNotes state
  - [x] 4.4 Add placeholder text

- [x] 5. Implement Test Selection UI
  - [x] 5.1 Add Label with selection count display
  - [x] 5.2 Add search Input with icon
  - [x] 5.3 Connect search to testSearchQuery state
  - [x] 5.4 Add scrollable container for test list
  - [x] 5.5 Render filtered test cards
  - [x] 5.6 Add click handler using toggleTestSelection
  - [x] 5.7 Add visual indicator for selected tests
  - [x] 5.8 Display test details (code, category, price)

- [x] 6. Implement Form Validation
  - [x] 6.1 Create validation function for required fields
  - [x] 6.2 Disable submit button when invalid
  - [x] 6.3 Add visual feedback for validation state

- [x] 7. Implement Dialog Actions
  - [x] 7.1 Add Cancel button with close handler
  - [x] 7.2 Add Create Order button with existing handler
  - [x] 7.3 Add form reset on cancel
  - [x] 7.4 Add form reset on successful creation

- [x] 8. Add Test Search Filtering
  - [x] 8.1 Create filtered tests array based on testSearchQuery
  - [x] 8.2 Filter by test name (case-insensitive)
  - [x] 8.3 Filter by test code (case-insensitive)
  - [x] 8.4 Update test list rendering to use filtered array

- [x] 9. Add Error Handling UI
  - [x] 9.1 Add error state variable
  - [x] 9.2 Display error message in dialog
  - [x] 9.3 Update handleCreateOrder to set error state
  - [x] 9.4 Clear error on form changes

- [-] 10. Manual Testing & Verification
  - [x] 10.1 Test dialog opens on button click
  - [x] 10.2 Test form validation prevents invalid submission
  - [x] 10.3 Test successful order creation
  - [x] 10.4 Test dialog closes after creation
  - [x] 10.5 Test orders list refreshes
  - [x] 10.6 Test search functionality
  - [x] 10.7 Test multiple test selection
  - [x] 10.8 Test cancel button
  - [x] 10.9 Test error handling
  - [ ] 10.10 Test with no patients/tests available

## Task Details

### Task 1: Add Dialog Component Structure

**Description**: Add the missing Dialog component JSX to the Laboratory page after the Tabs component.

**Location**: `apps/tenant/app/dashboard/laboratory/page.tsx`

**Implementation**:

- Insert Dialog component before the closing tags of the main div
- Use existing `isOrderDialogOpen` state
- Set max-width to 2xl and max-height to 80vh
- Make content scrollable

**Acceptance Criteria**:

- Dialog component is present in JSX
- Dialog opens when isOrderDialogOpen is true
- Dialog has proper sizing and scrolling

---

### Task 2: Implement Patient Selection Field

**Description**: Add a dropdown to select the patient for the lab order.

**Dependencies**: Task 1

**Implementation**:

- Use Select component from @healthai/ui
- Map over `patients` array from state
- Display format: "{firstName} {lastName} - MRN: {mrn}"
- Update `newOrder.patientId` on selection

**Acceptance Criteria**:

- Patient dropdown displays all available patients
- Selecting a patient updates the form state
- Patient field is marked as required

---

### Task 3: Implement Priority Selection Field

**Description**: Add a dropdown to select the order priority.

**Dependencies**: Task 1

**Implementation**:

- Use Select component from @healthai/ui
- Add three options: routine, urgent, stat
- Default to "routine"
- Update `newOrder.priority` on selection

**Acceptance Criteria**:

- Priority dropdown has all three options
- Default value is "routine"
- Selecting priority updates form state

---

### Task 4: Implement Clinical Notes Field

**Description**: Add a textarea for clinical notes/indication.

**Dependencies**: Task 1

**Implementation**:

- Use Textarea component from @healthai/ui
- Add placeholder: "Enter clinical indication..."
- Update `newOrder.clinicalNotes` on change
- Make field optional

**Acceptance Criteria**:

- Textarea is present and functional
- Text updates form state
- Field is optional (not required)

---

### Task 5: Implement Test Selection UI

**Description**: Add the test selection interface with search and multi-select.

**Dependencies**: Task 1, Task 8

**Implementation**:

- Add search input with Search icon
- Create scrollable container (max-height: 300px)
- Map over filtered tests array
- Show test name, code, category, price
- Add click handler to toggle selection
- Highlight selected tests with border and background
- Show selection count in label

**Acceptance Criteria**:

- All tests are displayed in scrollable list
- Clicking a test toggles its selection
- Selected tests are visually distinct
- Selection count is displayed
- Search filters the list

---

### Task 6: Implement Form Validation

**Description**: Add validation logic to enable/disable the submit button.

**Dependencies**: Tasks 2, 3, 5

**Implementation**:

- Create validation check: patientId is not empty AND tests array has at least one item
- Apply disabled prop to Create Order button based on validation
- Optionally add visual feedback for invalid state

**Acceptance Criteria**:

- Submit button is disabled when form is invalid
- Submit button is enabled when form is valid
- Validation updates in real-time as user fills form

---

### Task 7: Implement Dialog Actions

**Description**: Add Cancel and Create Order buttons with proper handlers.

**Dependencies**: Task 6

**Implementation**:

- Cancel button: close dialog and reset form
- Create Order button: call existing `handleCreateOrder`
- Add form reset logic to both cancel and success paths
- Ensure dialog closes on successful creation

**Acceptance Criteria**:

- Cancel button closes dialog and resets form
- Create Order button submits form
- Dialog closes after successful submission
- Form is reset after submission

---

### Task 8: Add Test Search Filtering

**Description**: Implement search functionality to filter the test list.

**Dependencies**: Task 1

**Implementation**:

- Create filtered array from `labTests` based on `testSearchQuery`
- Filter by test name (case-insensitive)
- Filter by test code (case-insensitive)
- Update whenever testSearchQuery changes

**Acceptance Criteria**:

- Search input filters test list in real-time
- Filtering is case-insensitive
- Matches both test name and code
- Empty search shows all tests

---

### Task 9: Add Error Handling UI

**Description**: Add UI to display error messages when order creation fails.

**Dependencies**: Task 7

**Implementation**:

- Add error state variable
- Display error message above DialogFooter
- Update handleCreateOrder to catch and display errors
- Clear error when user modifies form

**Acceptance Criteria**:

- API errors are displayed to user
- Error message is clear and actionable
- Error clears when user makes changes
- Dialog stays open on error for retry

---

### Task 10: Manual Testing & Verification

**Description**: Comprehensive manual testing of all functionality.

**Dependencies**: All previous tasks

**Test Cases**:

1. Click "Order Lab Test" button → Dialog opens
2. Try to submit with empty form → Button disabled
3. Select only patient → Button still disabled
4. Select patient and test → Button enabled
5. Submit form → Order created successfully
6. Verify dialog closes
7. Verify new order appears in list
8. Test search with various queries
9. Test selecting/deselecting multiple tests
10. Test cancel button
11. Test with API error
12. Test with no patients available
13. Test with no tests available

**Acceptance Criteria**:

- All test cases pass
- No console errors
- UI is responsive and smooth
- Error states are handled gracefully

## Testing Framework

### Unit Tests

- Test form validation logic
- Test search filter function
- Test toggle selection logic

### Integration Tests

- Test complete order creation flow
- Test dialog open/close behavior
- Test form reset behavior

### Property-Based Tests

- Property 1: Dialog visibility matches state
- Property 2: Submit button disabled state matches validation
- Property 3: Test selection toggle is idempotent
- Property 4: Search filter correctness

## Estimated Effort

- Tasks 1-4: 1 hour
- Tasks 5-8: 2 hours
- Task 9: 30 minutes
- Task 10: 1 hour
- **Total**: ~4.5 hours

## Dependencies

- No external dependencies
- All required components and utilities already exist
- API endpoints already functional

## Rollback Plan

If issues arise:

1. The change is isolated to the Laboratory page
2. Can be reverted by removing the Dialog component
3. No database migrations or API changes
4. No impact on other features
