# Functional Testing Checkpoint

**Purpose:** Validate feature works correctly before UX review

**When:** After AI implements feature and automated tests pass

**Time Required:** 20-30 minutes

---

## Testing Environment Setup

### Prerequisites

- [ ] **Development server running**

  ```bash
  npm run dev
  ```

- [ ] **Database seeded with test data**

  ```bash
  npm run db:seed
  ```

- [ ] **Test tenant created**
  - Tenant ID: `test-tenant-dental`
  - Test user credentials available

- [ ] **Browser dev tools open**
  - Network tab for API monitoring
  - Console for error checking

---

## Functional Test Checklist

### 1. Authentication & Authorization ✅

- [ ] **Login works**
  - Navigate to dental portal
  - Login with test credentials
  - Redirected to dashboard

- [ ] **Session persists**
  - Refresh page
  - Still logged in
  - User context maintained

- [ ] **Tenant isolation**
  - Login as tenant A user
  - Cannot see tenant B data
  - API returns only tenant A data

**Test Steps:**

```
1. Open https://dental.localhost:3000
2. Login with test-user@tenant-a.com
3. Verify dashboard loads
4. Open Network tab
5. Check API calls include correct tenant headers
6. Logout and login as test-user@tenant-b.com
7. Verify different data shown
```

---

### 2. List View Functionality ✅

- [ ] **Data loads correctly**
  - List displays on page load
  - Data matches database
  - No duplicate entries

- [ ] **Pagination works**
  - Default: 10 records per page
  - Page controls always visible
  - Can change page size (10, 20, 50, 100)
  - Page navigation works (next, prev, specific page)
  - Total count accurate

- [ ] **Loading states**
  - Loading indicator shown while fetching
  - Skeleton loaders displayed
  - No flash of empty state

- [ ] **Empty states**
  - Shows appropriate message when no data
  - Provides action to create first record
  - No errors in console

**Test Steps:**

```
1. Navigate to patient list
2. Verify 10 patients shown by default
3. Click "Next Page" - verify page 2 loads
4. Change page size to 20 - verify 20 patients shown
5. Clear all filters - verify all patients shown
6. Delete all patients - verify empty state shown
```

---

### 3. Search & Filtering ✅

- [ ] **Search works**
  - Search by name finds correct records
  - Search by phone finds correct records
  - Search by email finds correct records
  - Partial matches work
  - Case-insensitive search

- [ ] **Filters work**
  - Status filter (active/inactive)
  - Gender filter
  - Date range filter
  - Multiple filters combine correctly

- [ ] **Filter reset**
  - Clear filters button works
  - Returns to unfiltered state
  - Pagination resets to page 1

**Test Steps:**

```
1. Enter "John" in search box
2. Verify only patients with "John" shown
3. Clear search
4. Select "Active" status filter
5. Verify only active patients shown
6. Add gender filter "Male"
7. Verify only active male patients shown
8. Click "Clear Filters"
9. Verify all patients shown again
```

---

### 4. Create Functionality ✅

- [ ] **Form displays**
  - Create button opens form
  - All fields present
  - Required fields marked
  - Placeholder text helpful

- [ ] **Validation works**
  - Required fields validated
  - Format validation (email, phone, date)
  - Error messages clear and specific
  - Errors shown next to fields

- [ ] **Submission works**
  - Valid data submits successfully
  - Success message shown
  - Redirected to detail view or list
  - New record appears in list

- [ ] **Error handling**
  - Network errors handled gracefully
  - Validation errors displayed
  - Duplicate detection works
  - User can retry after error

**Test Steps:**

```
1. Click "New Patient" button
2. Leave required fields empty
3. Click "Submit"
4. Verify validation errors shown
5. Fill all required fields with valid data
6. Click "Submit"
7. Verify success message
8. Verify patient appears in list
9. Try to create duplicate (same email)
10. Verify duplicate error shown
```

---

### 5. Update Functionality ✅

- [ ] **Edit form loads**
  - Click edit button
  - Form pre-filled with current data
  - All fields editable

- [ ] **Validation works**
  - Same validation as create
  - Cannot save invalid data
  - Error messages clear

- [ ] **Update saves**
  - Changes saved successfully
  - Success message shown
  - Updated data reflected in list
  - Optimistic UI updates work

- [ ] **Concurrent updates**
  - Handles concurrent edits gracefully
  - Shows conflict warning if needed
  - Allows user to resolve conflicts

**Test Steps:**

```
1. Click edit on a patient
2. Change phone number
3. Click "Save"
4. Verify success message
5. Verify phone number updated in list
6. Open same patient in two tabs
7. Edit in both tabs
8. Save in first tab
9. Try to save in second tab
10. Verify conflict handling
```

---

### 6. Delete Functionality ✅

- [ ] **Delete confirmation**
  - Delete button shows confirmation dialog
  - Dialog explains consequences
  - Can cancel deletion

- [ ] **Delete works**
  - Confirmation deletes record
  - Success message shown
  - Record removed from list
  - Cannot access deleted record

- [ ] **Cascade handling**
  - Related records handled correctly
  - Warns if deletion blocked
  - Explains why deletion blocked

**Test Steps:**

```
1. Click delete on a patient
2. Verify confirmation dialog shown
3. Click "Cancel"
4. Verify patient still in list
5. Click delete again
6. Click "Confirm"
7. Verify success message
8. Verify patient removed from list
9. Try to delete patient with appointments
10. Verify warning about related records
```

---

### 7. Detail View ✅

- [ ] **Detail loads**
  - Click on record opens detail view
  - All data displayed correctly
  - Related data loaded

- [ ] **Navigation works**
  - Back button returns to list
  - Edit button opens edit form
  - Delete button works

- [ ] **Related data**
  - Related records displayed
  - Can navigate to related records
  - Counts accurate

**Test Steps:**

```
1. Click on a patient in list
2. Verify detail view loads
3. Verify all patient data shown
4. Verify appointments list shown
5. Click on an appointment
6. Verify appointment detail loads
7. Click back to patient
8. Verify returns to patient detail
```

---

### 8. Dental-Specific Features ✅

- [ ] **Tooth chart displays**
  - All 32 teeth shown
  - Tooth numbers correct (1-32)
  - Can select teeth
  - Conditions displayed correctly

- [ ] **Procedure codes work**
  - Can select ADA procedure codes
  - Codes validated
  - Descriptions shown

- [ ] **Operatory assignment**
  - Can select operatory
  - Availability checked
  - Conflicts detected

- [ ] **Treatment plans**
  - Can create treatment plan
  - Procedures added correctly
  - Cost calculated accurately
  - Insurance coverage estimated

**Test Steps:**

```
1. Open patient detail
2. Click on tooth chart
3. Select tooth #8
4. Add condition "Caries"
5. Verify tooth marked on chart
6. Create appointment
7. Select procedure code D0120
8. Verify procedure description shown
9. Select operatory
10. Verify availability checked
```

---

### 9. Performance ✅

- [ ] **Page load time**
  - Initial load < 2 seconds
  - Subsequent loads < 1 second
  - No unnecessary re-renders

- [ ] **API response time**
  - List API < 200ms
  - Detail API < 100ms
  - Create/Update API < 300ms

- [ ] **UI responsiveness**
  - No lag when typing
  - Smooth scrolling
  - No janky animations

- [ ] **Memory usage**
  - No memory leaks
  - Reasonable memory consumption
  - No performance degradation over time

**Test Steps:**

```
1. Open Network tab
2. Load patient list
3. Check API response time
4. Navigate between pages
5. Check for unnecessary API calls
6. Open Performance tab
7. Record interaction
8. Check for performance issues
```

---

### 10. Error Handling ✅

- [ ] **Network errors**
  - Offline mode handled
  - Timeout errors shown
  - Retry mechanism works

- [ ] **Validation errors**
  - Clear error messages
  - Errors shown next to fields
  - Can correct and resubmit

- [ ] **Server errors**
  - 500 errors handled gracefully
  - User-friendly error message
  - Error logged for debugging

- [ ] **Not found errors**
  - 404 errors handled
  - Redirected appropriately
  - Helpful message shown

**Test Steps:**

```
1. Disconnect network
2. Try to load patient list
3. Verify offline message shown
4. Reconnect network
5. Verify data loads
6. Submit invalid data
7. Verify validation errors shown
8. Simulate 500 error (dev tools)
9. Verify error message shown
10. Try to access non-existent patient
11. Verify 404 handling
```

---

## Browser Compatibility

- [ ] **Chrome** (latest)
- [ ] **Firefox** (latest)
- [ ] **Safari** (latest)
- [ ] **Edge** (latest)

**Test in each browser:**

- Basic functionality works
- Styling correct
- No console errors

---

## Mobile Responsiveness

- [ ] **Mobile view** (< 640px)
  - Layout adapts correctly
  - Touch targets large enough
  - No horizontal scroll
  - Forms usable

- [ ] **Tablet view** (640px - 1024px)
  - Layout optimized
  - All features accessible
  - Good use of space

**Test Steps:**

```
1. Open Chrome DevTools
2. Toggle device toolbar
3. Test on iPhone 12 Pro
4. Test on iPad Pro
5. Test on Galaxy S21
6. Verify responsive behavior
```

---

## Accessibility

- [ ] **Keyboard navigation**
  - Can tab through all interactive elements
  - Focus indicators visible
  - Enter/Space activate buttons
  - Escape closes dialogs

- [ ] **Screen reader**
  - ARIA labels present
  - Semantic HTML used
  - Error messages announced
  - Success messages announced

- [ ] **Color contrast**
  - Text readable
  - Meets WCAG 2.1 AA
  - No color-only indicators

**Test Steps:**

```
1. Navigate using only keyboard
2. Verify all actions possible
3. Enable screen reader
4. Navigate through page
5. Verify all content announced
6. Check color contrast (DevTools)
```

---

## Common Issues to Check

### Issue 1: Tenant Data Leakage

```
Test: Login as tenant A, check network requests
Expected: All API calls filter by tenant A ID
Issue: If tenant B data visible, isolation broken
```

### Issue 2: Pagination Not Working

```
Test: Change page size, navigate pages
Expected: Correct number of records shown
Issue: If wrong count or missing records, pagination broken
```

### Issue 3: Stale Data After Update

```
Test: Update record, check list view
Expected: Updated data shown immediately
Issue: If old data shown, cache not invalidated
```

### Issue 4: Memory Leaks

```
Test: Navigate between pages multiple times
Expected: Memory usage stable
Issue: If memory grows continuously, leak present
```

---

## Test Results Template

```markdown
## Functional Test Results

**Feature:** [Feature Name]
**Tester:** [Your Name]
**Date:** [Date]
**Environment:** Development

### Test Summary

- Total Tests: [Number]
- Passed: [Number]
- Failed: [Number]
- Blocked: [Number]

### Passed Tests ✅

1. [Test name]
2. [Test name]
   ...

### Failed Tests ❌

1. [Test name]
   - Expected: [Expected behavior]
   - Actual: [Actual behavior]
   - Steps to reproduce:
     1. [Step]
     2. [Step]
   - Screenshot: [Link]
   - Priority: Critical / High / Medium / Low

### Blocked Tests ⏸️

1. [Test name]
   - Reason: [Why blocked]
   - Dependency: [What's needed]

### Performance Issues

- [Issue description]
- [Metrics]

### Browser Issues

- Chrome: [Issues]
- Firefox: [Issues]
- Safari: [Issues]

### Mobile Issues

- [Issue description]

### Accessibility Issues

- [Issue description]

### Approval:

- [ ] Approved - proceed to UX validation
- [ ] Approved with minor fixes
- [ ] Needs fixes - retest required
```

---

## Next Steps

**If All Tests Pass:**

1. Document test results
2. Proceed to UX Validation Checkpoint
3. AI addresses any minor issues

**If Tests Fail:**

1. Document failures clearly
2. AI fixes issues
3. Re-run automated tests
4. Repeat functional testing

---

## Tips for Effective Testing

1. **Test systematically**
   - Follow checklist in order
   - Don't skip steps
   - Document everything

2. **Think like a user**
   - Try unexpected actions
   - Test edge cases
   - Break things intentionally

3. **Check the details**
   - Error messages helpful?
   - Loading states smooth?
   - Success feedback clear?

4. **Test isolation**
   - Verify tenant separation
   - Check data privacy
   - Confirm security

5. **Performance matters**
   - Check response times
   - Monitor memory usage
   - Test on slow connections

---

## Resources

- Dental Workflows: `.kiro/steering/dental-workflows.md`
- UI Patterns: `.kiro/steering/dental-ui-patterns.md`
- API Standards: `.kiro/steering/api-standards.md`

---

**Remember:** This checkpoint ensures feature works correctly. Test thoroughly!
