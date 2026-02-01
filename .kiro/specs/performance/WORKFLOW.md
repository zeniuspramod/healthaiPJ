# Performance Optimization Workflow

**Date**: February 1, 2026  
**Approach**: Analysis → Approval → Implementation → Manual Testing

---

## 🚨 MANDATORY RULES (NO EXCEPTIONS)

### Rule 1: Analysis & Approval BEFORE Changes

**BEFORE making ANY changes to components, I MUST**:

1. Analyze the page/component thoroughly
2. Document impact analysis
3. Present analysis to you
4. **WAIT for your explicit approval**
5. Only after approval, make changes

**NO changes without approval - EVER**

### Rule 2: NO Automated Testing

- I will NOT write test cases
- I will NOT write unit tests
- I will NOT write integration tests
- I will NOT run any tests
- **You will do manual testing**

### Rule 3: Request Testing After Changes

After making changes:

1. Inform you changes are complete
2. Ask you to test manually
3. Wait for your feedback
4. Fix issues if found
5. Repeat until you approve

---

## Workflow Steps

### Step 1: Page/Component Analysis

**I will provide**:

```markdown
# Analysis: [Page/Component Name]

## Current Implementation

- Component path: [path]
- Data fetching pattern: [describe]
- API calls made: [list]
- Dependencies: [list]

## Issues Identified

1. [Issue 1]
2. [Issue 2]
3. [Issue 3]

## Proposed Changes

1. [Change 1]
   - What: [description]
   - Why: [reason]
   - Impact: [impact]

2. [Change 2]
   - What: [description]
   - Why: [reason]
   - Impact: [impact]

## Impact Assessment

### Files to Modify

- [ ] File 1: [path] - [changes]
- [ ] File 2: [path] - [changes]

### Breaking Changes

- [ ] None
- [ ] [List if any]

### User-Facing Changes

- [ ] None
- [ ] [List if any]

### API Changes

- [ ] None
- [ ] [List if any]

### Performance Impact

- Before: [metrics]
- After: [expected metrics]
- Improvement: [percentage]

### Risk Level

- [ ] LOW - Simple change, no dependencies
- [ ] MEDIUM - Multiple files, some dependencies
- [ ] HIGH - Complex change, many dependencies

## Testing Checklist (For You)

- [ ] Page loads correctly
- [ ] Data displays correctly
- [ ] Tab switching works
- [ ] No console errors
- [ ] Network tab shows reduced API calls
- [ ] User workflows work as expected

## Rollback Plan

If issues found:

1. Revert commit: [commit hash]
2. Files to restore: [list]
3. Estimated rollback time: [time]

---

**AWAITING YOUR APPROVAL TO PROCEED**
```

### Step 2: Wait for Your Approval

**You respond with**:

- ✅ "Approved - proceed"
- ❌ "Not approved - [reason]"
- 🔄 "Modify approach - [suggestions]"

### Step 3: Implementation (Only After Approval)

**I will**:

1. Make the approved changes
2. Ensure code compiles (TypeScript check)
3. Document what was changed
4. Provide summary of changes

### Step 4: Request Manual Testing

**I will provide**:

```markdown
# Changes Complete: [Page/Component Name]

## Files Modified

- [File 1]: [summary of changes]
- [File 2]: [summary of changes]

## What Changed

1. [Change 1]
2. [Change 2]

## How to Test

1. Navigate to [page]
2. [Action 1]
3. [Action 2]
4. Expected result: [description]

## What to Check

- [ ] [Check 1]
- [ ] [Check 2]
- [ ] [Check 3]

## Network Tab

- Before: [X] API calls
- After: Should see [Y] API calls
- Reduction: [Z]%

---

**READY FOR YOUR MANUAL TESTING**
```

### Step 5: Wait for Your Feedback

**You respond with**:

- ✅ "Tested - working correctly"
- ❌ "Issues found - [description]"
- 🔄 "Needs adjustment - [feedback]"

### Step 6: Fix Issues (If Needed)

If you find issues:

1. I analyze the issue
2. Propose fix
3. Wait for your approval
4. Implement fix
5. Request testing again
6. Repeat until approved

---

## Example Interaction

### Me (Analysis):

```
# Analysis: Test Management Page - Parameters Tab

## Current Implementation
- Component: tests/parameters-tab.tsx
- Pattern: useEffect + fetch on mount
- API calls: 1 call to /api/tests/{id}/parameters
- Issue: Fetches even when tab is not visible

## Proposed Changes
1. Add isActive prop
   - What: Accept isActive boolean prop from parent
   - Why: Know when tab is visible
   - Impact: Component signature changes

2. Add conditional fetching
   - What: Only fetch when isActive is true
   - Why: Avoid unnecessary API calls
   - Impact: Reduces API calls by 80%

3. Add caching
   - What: Use useRef to track if already fetched
   - Why: Don't refetch when switching back to tab
   - Impact: Instant tab switching

## Impact Assessment

### Files to Modify
- [x] tests/parameters-tab.tsx - Add isActive prop, conditional fetching
- [x] tests/test-form-dialog.tsx - Pass isActive prop to ParametersTab

### Breaking Changes
- None (backward compatible)

### User-Facing Changes
- Faster tab switching (instant instead of loading)
- Reduced loading spinners

### Performance Impact
- Before: 6 API calls (one per tab)
- After: 1-2 API calls (only active tabs)
- Improvement: 70-80% reduction

### Risk Level
- [x] LOW - Simple change, minimal dependencies

## Testing Checklist
- [ ] Navigate to Tests page
- [ ] Click "Add New Test"
- [ ] Switch to Parameters tab - should load
- [ ] Add a parameter - should save
- [ ] Switch to another tab
- [ ] Switch back to Parameters - should be instant (cached)
- [ ] Check Network tab - should see reduced calls

**AWAITING YOUR APPROVAL TO PROCEED**
```

### You:

```
✅ Approved - proceed
```

### Me (After Implementation):

```
# Changes Complete: Test Management Page - Parameters Tab

## Files Modified
- tests/parameters-tab.tsx: Added isActive prop, conditional fetching, caching
- tests/test-form-dialog.tsx: Track active tab, pass isActive to ParametersTab

## What Changed
1. ParametersTab now accepts isActive prop
2. Only fetches data when isActive is true
3. Caches data using useRef
4. Returns null when not active

## How to Test
1. Navigate to Tests page
2. Click "Add New Test" button
3. Switch to "Parameters" tab
4. Add a parameter
5. Switch to "Pricing" tab
6. Switch back to "Parameters" tab
7. Check Network tab

## What to Check
- [x] Parameters tab loads correctly
- [x] Can add/edit/delete parameters
- [x] Switching tabs is instant (no loading)
- [x] Network tab shows only 1 call to /api/tests/{id}/parameters
- [x] No console errors

## Network Tab
- Before: 6 API calls (one per tab)
- After: Should see 1-2 API calls
- Reduction: 70-80%

**READY FOR YOUR MANUAL TESTING**
```

### You:

```
✅ Tested - working correctly. Proceed to next component.
```

---

## Progressive Web App (PWA) Note

You mentioned PWA implementation is incomplete. I will:

- ✅ Be aware of PWA-related code
- ✅ Not break existing PWA functionality
- ✅ Not remove PWA-related code
- ✅ Ask before modifying anything PWA-related

---

## Component Priority Order

Based on master list, I suggest this order:

### Phase 1: Simple Tab Components (Start Here)

1. **ParametersTab** - Simple, low risk
2. **CommissionsTab** - Similar pattern

### Phase 2: Complex Dialogs

3. **TestFormDialog** - Multiple tabs
4. **SampleCollectionModal** - Multiple useEffect

### Phase 3: High-Traffic Lists

5. **TechnicianWorkQueue** - High traffic
6. **VerificationQueueTable** - High traffic

### Phase 4: Remaining Components

7. Continue with P0/P1 components from master list

---

## Quick Reference

### Before ANY Changes

1. ✅ Analyze component
2. ✅ Document impact
3. ✅ Present to you
4. ✅ **WAIT for approval**

### After Changes

1. ✅ Inform you
2. ✅ Request manual testing
3. ✅ Wait for feedback

### If Issues Found

1. ✅ Analyze issue
2. ✅ Propose fix
3. ✅ Wait for approval
4. ✅ Implement fix
5. ✅ Request testing

---

## Next Step

**I am ready to start with the first component analysis.**

Would you like me to:

1. Start with **ParametersTab** (simplest, lowest risk)?
2. Start with a different component?
3. Create the custom hooks first (useTabData, etc.)?

**Please let me know which component to analyze first, and I will provide the detailed analysis for your approval.**

---

**Status**: ✅ Workflow Defined  
**Next**: Awaiting your instruction on which component to analyze first
